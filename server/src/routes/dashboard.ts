import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, localDate } from "../utils";

const router = Router();

router.use(requireRole("admin", "cajero", "mesero"));

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localDate(date);
}

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [totalsRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(total), 0) AS total,
              COUNT(*) AS ventas,
              COALESCE(AVG(total), 0) AS ticket,
              COALESCE(SUM(propina), 0) AS propinas
         FROM ventas
        WHERE finalizado = 1 AND estado = 1 AND DATE(fecha) = CURDATE()`
    );

    const [yesterdayRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(total), 0) AS total, COUNT(*) AS ventas
         FROM ventas
        WHERE finalizado = 1 AND estado = 1
          AND DATE(fecha) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`
    );

    const [productRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(dv.cantidad), 0) AS productos
         FROM detalle_venta dv
         JOIN ventas v ON v.idVenta = dv.idVenta
        WHERE v.finalizado = 1 AND v.estado = 1 AND DATE(v.fecha) = CURDATE()`
    );

    const [tableRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total, COALESCE(SUM(ocupado = 1), 0) AS ocupadas
         FROM mesas WHERE estado = 1`
    );

    const [weekRows] = await pool.query<RowDataPacket[]>(
      `SELECT DATE(fecha) AS fecha, COALESCE(SUM(total), 0) AS total, COUNT(*) AS ventas
         FROM ventas
        WHERE finalizado = 1 AND estado = 1
          AND fecha >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        GROUP BY DATE(fecha)
        ORDER BY fecha ASC`
    );

    const weekMap = new Map(weekRows.map((row) => [String(row.fecha), row]));
    const salesWeek = [];
    for (let i = 6; i >= 0; i--) {
      const date = daysAgo(i);
      const row = weekMap.get(date);
      salesWeek.push({
        fecha: date,
        total: row ? Number(row.total) : 0,
        ventas: row ? Number(row.ventas) : 0,
      });
    }

    const [paymentRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(tipo, 'sin definir') AS tipo, COALESCE(SUM(total), 0) AS total, COUNT(*) AS ventas
         FROM ventas
        WHERE finalizado = 1 AND estado = 1
          AND fecha >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        GROUP BY tipo
        ORDER BY total DESC`
    );

    const [topRows] = await pool.query<RowDataPacket[]>(
      `SELECT a.idArticulo, a.nombre, c.nombre AS categoria,
              COALESCE(SUM(dv.cantidad), 0) AS cantidad,
              COALESCE(SUM(dv.cantidad * dv.precioVenta), 0) AS total
         FROM detalle_venta dv
         JOIN ventas v ON v.idVenta = dv.idVenta
         JOIN articulo a ON a.idArticulo = dv.idArticulo
         LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
        WHERE v.finalizado = 1 AND v.estado = 1
          AND v.fecha >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY a.idArticulo, a.nombre, c.nombre
        ORDER BY cantidad DESC
        LIMIT 6`
    );

    const [recentRows] = await pool.query<RowDataPacket[]>(
      `SELECT v.idVenta, v.fecha, v.total, v.tipo,
              COALESCE(c.razonSocial, 'Consumidor final') AS cliente,
              m.nombre AS mesa,
              CONCAT(t.nombre, ' ', t.apellidos) AS trabajador
         FROM ventas v
         LEFT JOIN clientes c ON c.idCliente = v.idCliente
         LEFT JOIN mesas m ON m.idMesa = v.idMesa
         LEFT JOIN trabajadores t ON t.idTrabajador = v.idTrabajador
        WHERE v.finalizado = 1 AND v.estado = 1
        ORDER BY v.fecha DESC
        LIMIT 7`
    );

    const [cashRows] = await pool.query<RowDataPacket[]>(
      `SELECT cc.idCajaChica, cc.fechaApertura, cc.montoApertura, cc.status, ca.nombre AS caja
         FROM caja_chica cc
         JOIN cajas ca ON ca.idCaja = cc.idCaja
        WHERE cc.status = 1
        ORDER BY cc.fechaApertura DESC
        LIMIT 1`
    );

    const today = totalsRows[0] || {};
    const yesterday = yesterdayRows[0] || {};

    res.json({
      kpis: {
        ventasHoy: Number(today.total || 0),
        ventasAyer: Number(yesterday.total || 0),
        ticketsHoy: Number(today.ventas || 0),
        ticketPromedio: Number(today.ticket || 0),
        propinasHoy: Number(today.propinas || 0),
        productosHoy: Number(productRows[0]?.productos || 0),
        mesasTotal: Number(tableRows[0]?.total || 0),
        mesasOcupadas: Number(tableRows[0]?.ocupadas || 0),
      },
      ventasSemana: salesWeek,
      metodosPago: paymentRows.map((row) => ({
        tipo: String(row.tipo),
        total: Number(row.total),
        ventas: Number(row.ventas),
      })),
      topProductos: topRows.map((row) => ({
        idArticulo: Number(row.idArticulo),
        nombre: String(row.nombre),
        categoria: String(row.categoria || ""),
        cantidad: Number(row.cantidad),
        total: Number(row.total),
      })),
      ventasRecientes: recentRows,
      caja: cashRows[0] || null,
    });
  })
);

export default router;

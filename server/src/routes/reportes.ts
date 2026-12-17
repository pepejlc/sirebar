import { Router } from "express";
import { RowDataPacket } from "mysql2/promise";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, parseRange, toNumber } from "../utils";

const router = Router();

router.use(requireRole("admin"));

function eachDate(desde: string, hasta: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${desde}T12:00:00`);
  const end = new Date(`${hasta}T12:00:00`);
  while (cursor <= end && dates.length < 366) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, "0");
    const d = String(cursor.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { desde, hasta, start, end } = parseRange(req.query, 30);
    const params = [start, end];

    const [summaryRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(total), 0) AS total,
              COUNT(*) AS tickets,
              COALESCE(AVG(total), 0) AS ticketPromedio,
              COALESCE(SUM(propina), 0) AS propinas,
              COALESCE(SUM(montoDescuento), 0) AS descuentos,
              COALESCE(SUM(CASE WHEN tipo = 'credito' THEN total ELSE 0 END), 0) AS credito
         FROM ventas
        WHERE finalizado = 1 AND estado = 1 AND fecha BETWEEN ? AND ?`,
      params
    );

    const [productRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(dv.cantidad), 0) AS productos
         FROM detalle_venta dv
         JOIN ventas v ON v.idVenta = dv.idVenta
        WHERE v.finalizado = 1 AND v.estado = 1 AND v.fecha BETWEEN ? AND ?`,
      params
    );

    const [dailyRows] = await pool.query<RowDataPacket[]>(
      `SELECT DATE(fecha) AS fecha, COALESCE(SUM(total), 0) AS total, COUNT(*) AS tickets
         FROM ventas
        WHERE finalizado = 1 AND estado = 1 AND fecha BETWEEN ? AND ?
        GROUP BY DATE(fecha)
        ORDER BY fecha ASC`,
      params
    );

    const dailyMap = new Map(dailyRows.map((row) => [String(row.fecha), row]));
    const porDia = eachDate(desde, hasta).map((fecha) => {
      const row = dailyMap.get(fecha);
      return {
        fecha,
        total: toNumber(row?.total),
        tickets: toNumber(row?.tickets),
      };
    });

    const [porMetodo] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(tipo, 'sin definir') AS tipo,
              COALESCE(SUM(total), 0) AS total, COUNT(*) AS tickets
         FROM ventas
        WHERE finalizado = 1 AND estado = 1 AND fecha BETWEEN ? AND ?
        GROUP BY tipo
        ORDER BY total DESC`,
      params
    );

    const [topProductos] = await pool.query<RowDataPacket[]>(
      `SELECT a.idArticulo, a.nombre, c.nombre AS categoria,
              COALESCE(SUM(dv.cantidad), 0) AS cantidad,
              COALESCE(SUM(dv.cantidad * dv.precioVenta), 0) AS total
         FROM detalle_venta dv
         JOIN ventas v ON v.idVenta = dv.idVenta
         JOIN articulo a ON a.idArticulo = dv.idArticulo
         LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
        WHERE v.finalizado = 1 AND v.estado = 1 AND v.fecha BETWEEN ? AND ?
        GROUP BY a.idArticulo, a.nombre, c.nombre
        ORDER BY cantidad DESC
        LIMIT 10`,
      params
    );

    const [porCategoria] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(c.nombre, 'Sin categoría') AS categoria,
              COALESCE(SUM(dv.cantidad), 0) AS cantidad,
              COALESCE(SUM(dv.cantidad * dv.precioVenta), 0) AS total
         FROM detalle_venta dv
         JOIN ventas v ON v.idVenta = dv.idVenta
         JOIN articulo a ON a.idArticulo = dv.idArticulo
         LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
        WHERE v.finalizado = 1 AND v.estado = 1 AND v.fecha BETWEEN ? AND ?
        GROUP BY c.nombre
        ORDER BY total DESC`,
      params
    );

    const [porTrabajador] = await pool.query<RowDataPacket[]>(
      `SELECT t.idTrabajador, CONCAT(t.nombre, ' ', t.apellidos) AS trabajador,
              COUNT(*) AS tickets, COALESCE(SUM(v.total), 0) AS total
         FROM ventas v
         JOIN trabajadores t ON t.idTrabajador = v.idTrabajador
        WHERE v.finalizado = 1 AND v.estado = 1 AND v.fecha BETWEEN ? AND ?
        GROUP BY t.idTrabajador, trabajador
        ORDER BY total DESC`,
      params
    );

    const [porHora] = await pool.query<RowDataPacket[]>(
      `SELECT HOUR(fecha) AS hora, COUNT(*) AS tickets, COALESCE(SUM(total), 0) AS total
         FROM ventas
        WHERE finalizado = 1 AND estado = 1 AND fecha BETWEEN ? AND ?
        GROUP BY HOUR(fecha)
        ORDER BY hora ASC`,
      params
    );

    const [gastosRows] = await pool.query<RowDataPacket[]>(
      "SELECT COALESCE(SUM(monto), 0) AS total FROM gastos WHERE fecha BETWEEN ? AND ?",
      params
    );
    const [ingresosRows] = await pool.query<RowDataPacket[]>(
      "SELECT COALESCE(SUM(monto), 0) AS total FROM ingresos WHERE fecha BETWEEN ? AND ?",
      params
    );

    const summary = summaryRows[0] || {};

    res.json({
      rango: { desde, hasta },
      resumen: {
        total: toNumber(summary.total),
        tickets: toNumber(summary.tickets),
        ticketPromedio: toNumber(summary.ticketPromedio),
        propinas: toNumber(summary.propinas),
        descuentos: toNumber(summary.descuentos),
        credito: toNumber(summary.credito),
        productos: toNumber(productRows[0]?.productos),
        gastos: toNumber(gastosRows[0]?.total),
        ingresos: toNumber(ingresosRows[0]?.total),
      },
      porDia,
      porMetodo: porMetodo.map((row) => ({
        tipo: String(row.tipo),
        total: toNumber(row.total),
        tickets: toNumber(row.tickets),
      })),
      topProductos: topProductos.map((row) => ({
        ...row,
        cantidad: toNumber(row.cantidad),
        total: toNumber(row.total),
      })),
      porCategoria: porCategoria.map((row) => ({
        categoria: String(row.categoria),
        cantidad: toNumber(row.cantidad),
        total: toNumber(row.total),
      })),
      porTrabajador: porTrabajador.map((row) => ({
        ...row,
        tickets: toNumber(row.tickets),
        total: toNumber(row.total),
      })),
      porHora: porHora.map((row) => ({
        hora: toNumber(row.hora),
        tickets: toNumber(row.tickets),
        total: toNumber(row.total),
      })),
    });
  })
);

export default router;

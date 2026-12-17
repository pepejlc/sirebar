import { Router } from "express";
import { RowDataPacket } from "mysql2";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler } from "../utils";

const router = Router();

router.use(requireRole("admin", "cajero", "mesero"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT s.idSala, s.nombre AS sala, s.estado AS salaEstado,
              m.idMesa, m.nombre AS mesa, m.estado, m.ocupado, m.x, m.y,
              v.idVenta, v.fecha AS apertura, v.subtotal, v.total,
              (SELECT COUNT(*) FROM detalle_venta dv WHERE dv.idVenta = v.idVenta) AS items,
              (SELECT COUNT(*) FROM pedidos p
                WHERE p.idVenta = v.idVenta AND p.estado IN ('pendiente','preparando','listo')) AS comandas,
              CONCAT(t.nombre, ' ', t.apellidos) AS mesero
         FROM salas s
         LEFT JOIN mesas m ON m.idSala = s.idSala
         LEFT JOIN ventas v ON v.idMesa = m.idMesa AND v.finalizado = 0 AND v.estado = 1
         LEFT JOIN trabajadores t ON t.idTrabajador = v.idTrabajador
        WHERE s.estado = 1
        ORDER BY s.idSala ASC, m.idMesa ASC`
    );

    const salasMap = new Map<number, { idSala: number; nombre: string; mesas: unknown[] }>();
    for (const row of rows) {
      const idSala = Number(row.idSala);
      if (!salasMap.has(idSala)) {
        salasMap.set(idSala, { idSala, nombre: String(row.sala), mesas: [] });
      }
      if (row.idMesa === null) continue;
      salasMap.get(idSala)!.mesas.push({
        idMesa: Number(row.idMesa),
        nombre: String(row.mesa),
        estado: Number(row.estado),
        ocupado: Number(row.ocupado) === 1,
        x: Number(row.x || 0),
        y: Number(row.y || 0),
        idVenta: row.idVenta === null ? null : Number(row.idVenta),
        apertura: row.apertura || null,
        subtotal: Number(row.subtotal || 0),
        total: Number(row.total || 0),
        items: Number(row.items || 0),
        comandas: Number(row.comandas || 0),
        mesero: row.mesero || null,
      });
    }

    res.json({ salas: Array.from(salasMap.values()) });
  })
);

export default router;

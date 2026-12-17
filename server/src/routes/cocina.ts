import { Router } from "express";
import { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, toInt } from "../utils";

const router = Router();

router.use(requireRole("admin", "cocina"));

const estadoSchema = z.object({
  estado: z.enum(["pendiente", "preparando", "listo", "entregado"]),
});

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [pedidos] = await pool.query<RowDataPacket[]>(
      `SELECT p.idPedido, p.idVenta, p.fecha, p.estado, p.numero, p.observacion,
              m.nombre AS mesa,
              CONCAT(t.nombre, ' ', t.apellidos) AS mesero,
              TIMESTAMPDIFF(MINUTE, p.fecha, NOW()) AS minutos
         FROM pedidos p
         JOIN ventas v ON v.idVenta = p.idVenta
         LEFT JOIN mesas m ON m.idMesa = v.idMesa
         LEFT JOIN trabajadores t ON t.idTrabajador = v.idTrabajador
        WHERE p.estado IN ('pendiente','preparando','listo')
          AND p.fecha >= DATE_SUB(NOW(), INTERVAL 12 HOUR)
        ORDER BY FIELD(p.estado, 'pendiente', 'preparando', 'listo'), p.fecha ASC`
    );

    if (!pedidos.length) {
      res.json({ pedidos: [] });
      return;
    }

    const ids = pedidos.map((p) => Number(p.idPedido));
    const [detalles] = await pool.query<RowDataPacket[]>(
      `SELECT dp.idPedido, dp.cantidad, dp.precioVenta, dp.idArticulo,
              a.nombre, a.lugarPreparacion, c.nombre AS categoria
         FROM detalle_pedido dp
         JOIN articulo a ON a.idArticulo = dp.idArticulo
         LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
        WHERE dp.idPedido IN (?)
        ORDER BY dp.id ASC`,
      [ids]
    );

    const porPedido = new Map<number, RowDataPacket[]>();
    for (const detalle of detalles) {
      const key = Number(detalle.idPedido);
      if (!porPedido.has(key)) porPedido.set(key, []);
      porPedido.get(key)!.push(detalle);
    }

    res.json({
      pedidos: pedidos.map((pedido) => ({
        ...pedido,
        minutos: Number(pedido.minutos || 0),
        items: (porPedido.get(Number(pedido.idPedido)) || []).map((item) => ({
          ...item,
          cantidad: Number(item.cantidad),
        })),
      })),
    });
  })
);

router.patch(
  "/:id/estado",
  asyncHandler(async (req, res) => {
    const idPedido = toInt(req.params.id);
    const { estado } = estadoSchema.parse(req.body);

    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT idPedido FROM pedidos WHERE idPedido = ?",
      [idPedido]
    );
    if (!rows[0]) throw new HttpError(404, "La comanda no existe");

    await pool.query("UPDATE pedidos SET estado = ? WHERE idPedido = ?", [estado, idPedido]);
    res.json({ idPedido, estado });
  })
);

export default router;

import { AuthUser, requireRole } from "../middleware/auth";
import { Router } from "express";
import { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool, withTransaction } from "../db";
import { asyncHandler, HttpError, localDate, pagination, parseRange, toInt, toNumber } from "../utils";
import { itemSchema, itemUpdateSchema, paymentSchema } from "../validation";

const router = Router();

router.use(requireRole("admin", "cajero", "mesero"));

async function assertDisponibilidad(
  conn: PoolConnection,
  idArticulo: number,
  cantidadSolicitada: number,
  fecha: string,
  excludeDetalleId?: number
) {
  // Bloquea la fila de disponibilidad del día (si existe) para evitar sobreventa concurrente.
  const [limitRows] = await conn.query<RowDataPacket[]>(
    "SELECT cantidad FROM articulo_disponibilidad WHERE idArticulo = ? AND fecha = ? FOR UPDATE",
    [idArticulo, fecha]
  );
  if (!limitRows[0]) return; // sin límite configurado

  const limite = Number(limitRows[0].cantidad);
  const params: unknown[] = [idArticulo, fecha];
  let excludeSql = "";
  if (excludeDetalleId) {
    excludeSql = " AND dv.id <> ?";
    params.push(excludeDetalleId);
  }
  const [soldRows] = await conn.query<RowDataPacket[]>(
    `SELECT COALESCE(SUM(dv.cantidad), 0) AS vendido
       FROM detalle_venta dv
       JOIN ventas v ON v.idVenta = dv.idVenta
      WHERE dv.idArticulo = ? AND DATE(v.fecha) = ? AND v.estado <> 0${excludeSql}`,
    params
  );
  const vendidoOtros = toNumber(soldRows[0]?.vendido);
  const restante = Math.max(0, limite - vendidoOtros);
  if (cantidadSolicitada > restante) {
    const [nameRows] = await conn.query<RowDataPacket[]>(
      "SELECT nombre FROM articulo WHERE idArticulo = ? LIMIT 1",
      [idArticulo]
    );
    const nombre = nameRows[0]?.nombre ? String(nameRows[0].nombre) : "Este producto";
    throw new HttpError(
      409,
      `${nombre}: solo quedan ${restante} disponible(s) para hoy (límite ${limite}, ya vendidos ${vendidoOtros}).`
    );
  }
}

async function ensureOpenSale(conn: PoolConnection, idVenta: number) {
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT idVenta, idMesa, subtotal, total, estado, finalizado FROM ventas WHERE idVenta = ? FOR UPDATE",
    [idVenta]
  );
  const sale = rows[0];
  if (!sale) throw new HttpError(404, "La venta no existe");
  if (Number(sale.finalizado) === 1 || Number(sale.estado) !== 1) {
    throw new HttpError(409, "La venta ya está cerrada");
  }
  return sale;
}

async function recalcSale(conn: PoolConnection, idVenta: number) {
  const [totals] = await conn.query<RowDataPacket[]>(
    "SELECT COALESCE(SUM(cantidad * precioVenta), 0) AS subtotal FROM detalle_venta WHERE idVenta = ?",
    [idVenta]
  );
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT montoDescuento, propina FROM ventas WHERE idVenta = ?",
    [idVenta]
  );
  const subtotal = Number(totals[0]?.subtotal || 0);
  const descuento = Number(rows[0]?.montoDescuento || 0);
  const propina = Number(rows[0]?.propina || 0);
  const total = Math.max(0, subtotal - descuento + propina);
  await conn.query("UPDATE ventas SET subtotal = ?, total = ? WHERE idVenta = ?", [
    subtotal,
    total,
    idVenta,
  ]);
  return { subtotal, descuento, propina, total };
}

async function saleDetail(idVenta: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT v.idVenta, v.fecha, v.estado, v.idTrabajador, v.tieneDescuento, v.montoDescuento,
            v.idCliente, v.montoEfectivo, v.tipo, v.finalizado, v.idMesa, v.propina,
            v.subtotal, v.total, v.observacion, v.fechaEntrega,
            m.nombre AS mesa, s.nombre AS sala,
            COALESCE(c.razonSocial, 'Consumidor final') AS cliente, c.nit AS clienteNit,
            CONCAT(t.nombre, ' ', t.apellidos) AS mesero,
            (SELECT COUNT(*) FROM pedidos p
              WHERE p.idVenta = v.idVenta AND p.estado IN ('pendiente','preparando','listo')) AS comandas
       FROM ventas v
       LEFT JOIN mesas m ON m.idMesa = v.idMesa
       LEFT JOIN salas s ON s.idSala = m.idSala
       LEFT JOIN clientes c ON c.idCliente = v.idCliente
       LEFT JOIN trabajadores t ON t.idTrabajador = v.idTrabajador
      WHERE v.idVenta = ?`,
    [idVenta]
  );
  const sale = rows[0];
  if (!sale) throw new HttpError(404, "La venta no existe");

  const [items] = await pool.query<RowDataPacket[]>(
    `SELECT dv.id, dv.idArticulo, dv.cantidad, dv.precioVenta, dv.enviado, dv.nota, dv.registro,
            a.nombre, a.lugarPreparacion, c.nombre AS categoria
       FROM detalle_venta dv
       JOIN articulo a ON a.idArticulo = dv.idArticulo
       LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
      WHERE dv.idVenta = ?
      ORDER BY dv.enviado ASC, dv.id ASC`,
    [idVenta]
  );

  return {
    ...sale,
    finalizado: Number(sale.finalizado) === 1,
    tieneDescuento: Number(sale.tieneDescuento) === 1,
    subtotal: toNumber(sale.subtotal),
    total: toNumber(sale.total),
    propina: toNumber(sale.propina),
    montoDescuento: toNumber(sale.montoDescuento),
    montoEfectivo: toNumber(sale.montoEfectivo),
    comandas: toNumber(sale.comandas),
    items: items.map((item) => ({
      ...item,
      cantidad: toNumber(item.cantidad),
      precioVenta: toNumber(item.precioVenta),
      enviado: Number(item.enviado) === 1,
      importe: toNumber(item.cantidad) * toNumber(item.precioVenta),
    })),
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { start, end } = parseRange(req.query, 30);
    const { page, limit, offset } = pagination(req.query);
    const estado = String(req.query.estado || "todas");

    const where: string[] = ["v.fecha BETWEEN ? AND ?"];
    const params: unknown[] = [start, end];

    if (estado === "abiertas") where.push("v.finalizado = 0 AND v.estado = 1");
    if (estado === "cerradas") where.push("v.finalizado = 1 AND v.estado = 1");
    if (estado === "anuladas") where.push("v.estado = 0");
    if (req.query.idMesa) {
      where.push("v.idMesa = ?");
      params.push(toInt(req.query.idMesa));
    }

    const whereSql = `WHERE ${where.join(" AND ")}`;

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM ventas v ${whereSql}`,
      params
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT v.idVenta, v.fecha, v.estado, v.finalizado, v.subtotal, v.total, v.tipo,
              v.propina, v.idMesa, m.nombre AS mesa,
              COALESCE(c.razonSocial, 'Consumidor final') AS cliente,
              CONCAT(t.nombre, ' ', t.apellidos) AS mesero,
              (SELECT COUNT(*) FROM detalle_venta dv WHERE dv.idVenta = v.idVenta) AS items
         FROM ventas v
         LEFT JOIN mesas m ON m.idMesa = v.idMesa
         LEFT JOIN clientes c ON c.idCliente = v.idCliente
         LEFT JOIN trabajadores t ON t.idTrabajador = v.idTrabajador
         ${whereSql}
        ORDER BY v.fecha DESC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      items: rows.map((row) => ({
        ...row,
        finalizado: Number(row.finalizado) === 1,
        subtotal: toNumber(row.subtotal),
        total: toNumber(row.total),
        propina: toNumber(row.propina),
        items: toNumber(row.items),
      })),
      total: toNumber(countRows[0]?.total),
      page,
      limit,
    });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json(await saleDetail(toInt(req.params.id)));
  })
);

/**
 * Abre una venta para una mesa (o mostrador si no se indica mesa).
 * Si la mesa ya tiene una venta abierta, devuelve esa misma.
 */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const user = req.user as AuthUser;
    const idMesa = req.body?.idMesa ? toInt(req.body.idMesa) : null;
    const observacion =
      typeof req.body?.observacion === "string" ? req.body.observacion.slice(0, 255) : null;

    const result = await withTransaction(async (conn) => {
      if (idMesa) {
        const [existing] = await conn.query<RowDataPacket[]>(
          "SELECT idVenta FROM ventas WHERE idMesa = ? AND finalizado = 0 AND estado = 1 LIMIT 1",
          [idMesa]
        );
        if (existing[0]) {
          return { idVenta: Number(existing[0].idVenta), existing: true };
        }
        const [table] = await conn.query<RowDataPacket[]>(
          "SELECT idMesa FROM mesas WHERE idMesa = ? AND estado = 1",
          [idMesa]
        );
        if (!table[0]) throw new HttpError(404, "La mesa no existe o está inactiva");
      }

      const [insert] = await conn.query<ResultSetHeader>(
        `INSERT INTO ventas
           (fecha, estado, idTrabajador, tieneDescuento, montoDescuento, idCliente,
            montoEfectivo, tipo, finalizado, idMesa, propina, subtotal, total,
            observacion, fechaEntrega)
         VALUES (NOW(), 1, ?, 0, 0, NULL, 0, NULL, 0, ?, 0, 0, 0, ?, NOW())`,
        [user.idTrabajador, idMesa, observacion]
      );

      if (idMesa) {
        await conn.query("UPDATE mesas SET ocupado = 1 WHERE idMesa = ?", [idMesa]);
      }

      return { idVenta: insert.insertId, existing: false };
    });

    res.status(201).json(result);
  })
);

router.post(
  "/:id/items",
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);
    const data = itemSchema.parse(req.body);

    await withTransaction(async (conn) => {
      const sale = await ensureOpenSale(conn, idVenta);
      const [articles] = await conn.query<RowDataPacket[]>(
        "SELECT idArticulo, precio, estado, nombre FROM articulo WHERE idArticulo = ?",
        [data.idArticulo]
      );
      const article = articles[0];
      if (!article || Number(article.estado) !== 1) {
        throw new HttpError(404, "El producto no existe o no está disponible");
      }

      // Control de disponibilidad por día de la venta.
      const [inSale] = await conn.query<RowDataPacket[]>(
        "SELECT COALESCE(SUM(cantidad),0) AS qty FROM detalle_venta WHERE idVenta = ? AND idArticulo = ?",
        [idVenta, data.idArticulo]
      );
      const qtyEnVenta = toNumber(inSale[0]?.qty);
      const fechaVenta = String((sale as any).fecha || "").slice(0, 10) || localDate();
      const [limitRows] = await conn.query<RowDataPacket[]>(
        "SELECT cantidad FROM articulo_disponibilidad WHERE idArticulo = ? AND fecha = ? FOR UPDATE",
        [data.idArticulo, fechaVenta]
      );
      if (limitRows[0]) {
        const limite = Number(limitRows[0].cantidad);
        const [soldRows] = await conn.query<RowDataPacket[]>(
          `SELECT COALESCE(SUM(dv.cantidad), 0) AS vendido
             FROM detalle_venta dv
             JOIN ventas v ON v.idVenta = dv.idVenta
            WHERE dv.idArticulo = ? AND DATE(v.fecha) = ? AND v.estado <> 0 AND dv.idVenta <> ?`,
          [data.idArticulo, fechaVenta, idVenta]
        );
        const vendidoOtros = toNumber(soldRows[0]?.vendido);
        const restante = Math.max(0, limite - vendidoOtros - qtyEnVenta);
        if (data.cantidad > restante) {
          const nombre = article.nombre ? String(article.nombre) : "Este producto";
          throw new HttpError(409, `${nombre}: solo quedan ${restante} disponible(s) para hoy (límite ${limite}).`);
        }
      }

      await conn.query(
        "INSERT INTO detalle_venta (idVenta, cantidad, precioVenta, idArticulo, registro, enviado, nota) VALUES (?, ?, ?, ?, NOW(), 0, ?)",
        [idVenta, data.cantidad, toNumber(article.precio), data.idArticulo, data.nota || null]
      );
      await recalcSale(conn, idVenta);
    });

    res.status(201).json(await saleDetail(idVenta));
  })
);

router.patch(
  "/:id/items/:itemId",
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);
    const itemId = toInt(req.params.itemId);
    const data = itemUpdateSchema.parse(req.body);

    await withTransaction(async (conn) => {
      const sale = await ensureOpenSale(conn, idVenta);
      const [items] = await conn.query<RowDataPacket[]>(
        "SELECT id, enviado, idArticulo, cantidad FROM detalle_venta WHERE id = ? AND idVenta = ? FOR UPDATE",
        [itemId, idVenta]
      );
      if (!items[0]) throw new HttpError(404, "El producto no pertenece a esta venta");
      if (Number(items[0].enviado) === 1) {
        throw new HttpError(409, "El producto ya fue enviado a cocina");
      }

      const fechaVenta = String((sale as any).fecha || "").slice(0, 10) || localDate();
      const idArticulo = Number(items[0].idArticulo);
      const [limitRows] = await conn.query<RowDataPacket[]>(
        "SELECT cantidad FROM articulo_disponibilidad WHERE idArticulo = ? AND fecha = ? FOR UPDATE",
        [idArticulo, fechaVenta]
      );
      if (limitRows[0]) {
        const limite = Number(limitRows[0].cantidad);
        const [inSale] = await conn.query<RowDataPacket[]>(
          "SELECT COALESCE(SUM(cantidad),0) AS qty FROM detalle_venta WHERE idVenta = ? AND idArticulo = ? AND id <> ?",
          [idVenta, idArticulo, itemId]
        );
        const otrosEnVenta = toNumber(inSale[0]?.qty);
        const [soldRows] = await conn.query<RowDataPacket[]>(
          `SELECT COALESCE(SUM(dv.cantidad), 0) AS vendido
             FROM detalle_venta dv
             JOIN ventas v ON v.idVenta = dv.idVenta
            WHERE dv.idArticulo = ? AND DATE(v.fecha) = ? AND v.estado <> 0 AND dv.idVenta <> ?`,
          [idArticulo, fechaVenta, idVenta]
        );
        const vendidoOtros = toNumber(soldRows[0]?.vendido);
        const restante = Math.max(0, limite - vendidoOtros - otrosEnVenta);
        if (data.cantidad > restante) {
          const [nameRows] = await conn.query<RowDataPacket[]>("SELECT nombre FROM articulo WHERE idArticulo = ? LIMIT 1", [idArticulo]);
          const nombre = nameRows[0]?.nombre ? String(nameRows[0].nombre) : "Este producto";
          throw new HttpError(409, `${nombre}: solo quedan ${restante} disponible(s) para hoy (límite ${limite}).`);
        }
      }

      await conn.query("UPDATE detalle_venta SET cantidad = ? WHERE id = ?", [
        data.cantidad,
        itemId,
      ]);
      await recalcSale(conn, idVenta);
    });

    res.json(await saleDetail(idVenta));
  })
);

router.delete(
  "/:id/items/:itemId",
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);
    const itemId = toInt(req.params.itemId);

    await withTransaction(async (conn) => {
      await ensureOpenSale(conn, idVenta);
      const [items] = await conn.query<RowDataPacket[]>(
        "SELECT id, enviado FROM detalle_venta WHERE id = ? AND idVenta = ? FOR UPDATE",
        [itemId, idVenta]
      );
      if (!items[0]) throw new HttpError(404, "El producto no pertenece a esta venta");
      if (Number(items[0].enviado) === 1) {
        throw new HttpError(409, "El producto ya fue enviado a cocina y no se puede eliminar");
      }
      await conn.query("DELETE FROM detalle_venta WHERE id = ?", [itemId]);
      await recalcSale(conn, idVenta);
    });

    res.json(await saleDetail(idVenta));
  })
);

/** Aplica descuento, propina, cliente u observación a una venta abierta. */
router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);
    const descuento = Math.max(0, toNumber(req.body?.montoDescuento, 0));
    const propina = Math.max(0, toNumber(req.body?.propina, 0));
    const idCliente = req.body?.idCliente ? toInt(req.body.idCliente) : null;
    const observacion =
      typeof req.body?.observacion === "string" ? req.body.observacion.slice(0, 255) : null;

    await withTransaction(async (conn) => {
      await ensureOpenSale(conn, idVenta);
      await conn.query(
        `UPDATE ventas
            SET montoDescuento = ?, tieneDescuento = ?, propina = ?,
                idCliente = COALESCE(?, idCliente),
                observacion = COALESCE(?, observacion)
          WHERE idVenta = ?`,
        [descuento, descuento > 0 ? 1 : 0, propina, idCliente, observacion, idVenta]
      );
      await recalcSale(conn, idVenta);
    });

    res.json(await saleDetail(idVenta));
  })
);

/** Envía a cocina los productos nuevos de la venta. */
router.post(
  "/:id/comanda",
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);

    const result = await withTransaction(async (conn) => {
      const sale = await ensureOpenSale(conn, idVenta);
      const [items] = await conn.query<RowDataPacket[]>(
        `SELECT dv.id, dv.cantidad, dv.precioVenta, dv.idArticulo, a.nombre
           FROM detalle_venta dv
           JOIN articulo a ON a.idArticulo = dv.idArticulo
          WHERE dv.idVenta = ? AND dv.enviado = 0`,
        [idVenta]
      );
      if (!items.length) {
        throw new HttpError(400, "No hay productos nuevos para enviar a cocina");
      }

      const [maxRows] = await conn.query<RowDataPacket[]>(
        "SELECT COALESCE(MAX(numero), 0) AS numero FROM pedidos"
      );
      const numero = Number(maxRows[0]?.numero || 0) + 1;
      const detalle = sale.idMesa ? `Mesa ${sale.idMesa}` : "Mostrador";

      const [pedido] = await conn.query<ResultSetHeader>(
        "INSERT INTO pedidos (idVenta, fecha, estado, numero, observacion) VALUES (?, NOW(), 'pendiente', ?, ?)",
        [idVenta, numero, detalle]
      );

      for (const item of items) {
        await conn.query(
          "INSERT INTO detalle_pedido (idPedido, cantidad, precioVenta, idArticulo, registro) VALUES (?, ?, ?, ?, NOW())",
          [pedido.insertId, item.cantidad, item.precioVenta, item.idArticulo]
        );
      }

      await conn.query("UPDATE detalle_venta SET enviado = 1 WHERE idVenta = ? AND enviado = 0", [
        idVenta,
      ]);

      return { idPedido: pedido.insertId, numero, items: items.length };
    });

    res.status(201).json(result);
  })
);

/** Cobra la venta y libera la mesa. */
router.post(
  "/:id/pagar",
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);
    const data = paymentSchema.parse(req.body);

    const result = await withTransaction(async (conn) => {
      const sale = await ensureOpenSale(conn, idVenta);

      const [countRows] = await conn.query<RowDataPacket[]>(
        "SELECT COUNT(*) AS items FROM detalle_venta WHERE idVenta = ?",
        [idVenta]
      );
      if (Number(countRows[0]?.items || 0) === 0) {
        throw new HttpError(400, "Agrega al menos un producto antes de cobrar");
      }
      if (data.tipo === "credito" && !data.idCliente) {
        throw new HttpError(400, "Selecciona un cliente para registrar la venta a crédito");
      }

      const [totals] = await conn.query<RowDataPacket[]>(
        "SELECT COALESCE(SUM(cantidad * precioVenta), 0) AS subtotal FROM detalle_venta WHERE idVenta = ?",
        [idVenta]
      );
      const subtotal = Number(totals[0]?.subtotal || 0);
      const total = Math.max(0, subtotal - data.descuento + data.propina);
      const efectivo = data.tipo === "efectivo" ? data.montoEfectivo : 0;

      if (data.tipo === "efectivo" && efectivo > 0 && efectivo + 0.01 < total) {
        throw new HttpError(400, "El monto recibido es menor al total a pagar");
      }

      await conn.query(
        `UPDATE ventas
            SET subtotal = ?, total = ?, montoDescuento = ?, tieneDescuento = ?,
                propina = ?, tipo = ?, montoEfectivo = ?,
                idCliente = COALESCE(?, idCliente),
                observacion = COALESCE(?, observacion),
                finalizado = 1, estado = 1, fechaEntrega = NOW()
          WHERE idVenta = ?`,
        [
          subtotal,
          total,
          data.descuento,
          data.descuento > 0 ? 1 : 0,
          data.propina,
          data.tipo,
          efectivo,
          data.idCliente || null,
          data.observacion || null,
          idVenta,
        ]
      );

      if (sale.idMesa) {
        await conn.query("UPDATE mesas SET ocupado = 0 WHERE idMesa = ?", [sale.idMesa]);
      }

      await conn.query("UPDATE pedidos SET estado = 'entregado' WHERE idVenta = ? AND estado <> 'entregado'", [
        idVenta,
      ]);

      if (data.tipo === "credito") {
        await conn.query(
          `INSERT INTO venta_credito (idVenta, idTrabajador, abono, fecha, tipoPago, observacion, estado)
           VALUES (?, ?, 0, CURDATE(), 'credito', 'Venta a crédito registrada desde la web', 'c')`,
          [idVenta, req.user?.idTrabajador || null]
        );
      }

      return {
        idVenta,
        subtotal,
        total,
        efectivo,
        cambio: data.tipo === "efectivo" && efectivo > 0 ? Math.max(0, efectivo - total) : 0,
        tipo: data.tipo,
      };
    });

    res.json(result);
  })
);

/** Anula una venta abierta o cerrada (solo administrador). */
router.post(
  "/:id/anular",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const idVenta = toInt(req.params.id);

    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        "SELECT idVenta, idMesa, estado FROM ventas WHERE idVenta = ? FOR UPDATE",
        [idVenta]
      );
      const sale = rows[0];
      if (!sale) throw new HttpError(404, "La venta no existe");
      if (Number(sale.estado) === 0) throw new HttpError(409, "La venta ya está anulada");

      await conn.query("UPDATE ventas SET estado = 0, finalizado = 1 WHERE idVenta = ?", [idVenta]);
      if (sale.idMesa) {
        await conn.query("UPDATE mesas SET ocupado = 0 WHERE idMesa = ?", [sale.idMesa]);
      }
      await conn.query("UPDATE pedidos SET estado = 'entregado' WHERE idVenta = ?", [idVenta]);

      return { idVenta, anulada: true };
    });

    res.json(result);
  })
);

export default router;

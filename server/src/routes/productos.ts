import { Router } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, localDate, pagination, toInt, toNumber } from "../utils";
import { categorySchema, disponibilidadSchema, productSchema, productUpdateSchema } from "../validation";

const router = Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function resolveDate(value: unknown): string {
  return typeof value === "string" && DATE_RE.test(value) ? value : localDate();
}

async function disponibilidadMap(fecha: string) {
  const [limitRows] = await pool.query<RowDataPacket[]>(
    "SELECT idArticulo, cantidad FROM articulo_disponibilidad WHERE fecha = ?",
    [fecha]
  );
  const [soldRows] = await pool.query<RowDataPacket[]>(
    `SELECT dv.idArticulo, COALESCE(SUM(dv.cantidad), 0) AS vendido
       FROM detalle_venta dv
       JOIN ventas v ON v.idVenta = dv.idVenta
      WHERE DATE(v.fecha) = ? AND v.estado <> 0
      GROUP BY dv.idArticulo`,
    [fecha]
  );
  const limits = new Map<number, number>();
  for (const row of limitRows) limits.set(Number(row.idArticulo), Number(row.cantidad));
  const sold = new Map<number, number>();
  for (const row of soldRows) sold.set(Number(row.idArticulo), toNumber(row.vendido));
  return { limits, sold };
}

function disponibilidadInfo(
  idArticulo: number,
  maps: { limits: Map<number, number>; sold: Map<number, number> }
) {
  const vendido = maps.sold.get(idArticulo) || 0;
  const limite = maps.limits.has(idArticulo) ? (maps.limits.get(idArticulo) as number) : null;
  const restante = limite === null ? null : Math.max(0, limite - vendido);
  return { disponible: limite, vendidoHoy: vendido, restanteHoy: restante };
}

router.get(
  "/categorias",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.idCategoria, c.nombre, c.estado,
              (SELECT COUNT(*) FROM articulo a WHERE a.idCategoria = c.idCategoria) AS productos
         FROM categorias c
        ORDER BY c.idCategoria ASC`
    );
    res.json({ categorias: rows.map((r) => ({ ...r, productos: toNumber(r.productos) })) });
  })
);

router.post(
  "/categorias",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const data = categorySchema.parse(req.body);
    const [insert] = await pool.query<ResultSetHeader>(
      "INSERT INTO categorias (nombre, estado, idTrabajador) VALUES (?, ?, ?)",
      [data.nombre, data.estado, req.user?.idTrabajador || 1]
    );
    res.status(201).json({ idCategoria: insert.insertId });
  })
);

router.patch(
  "/categorias/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const data = categorySchema.partial().parse(req.body);
    const [rows] = await pool.query<RowDataPacket[]>("SELECT idCategoria FROM categorias WHERE idCategoria = ?", [id]);
    if (!rows[0]) throw new HttpError(404, "La categoría no existe");
    await pool.query("UPDATE categorias SET nombre = COALESCE(?, nombre), estado = COALESCE(?, estado) WHERE idCategoria = ?", [
      data.nombre ?? null,
      data.estado ?? null,
      id,
    ]);
    res.json({ idCategoria: id });
  })
);

/** Menú activo agrupado por categoría, usado por el punto de venta. */
/** Disponibilidad diaria por producto (para configuración). */
router.get(
  "/disponibilidad",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const fecha = resolveDate(req.query.fecha);
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.idArticulo, a.nombre, a.precio, a.estado, a.idCategoria,
              c.nombre AS categoria, d.cantidad AS disponible
         FROM articulo a
         LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
         LEFT JOIN articulo_disponibilidad d ON d.idArticulo = a.idArticulo AND d.fecha = ?
        WHERE a.estado = 1
        ORDER BY c.nombre ASC, a.nombre ASC`,
      [fecha]
    );
    const maps = await disponibilidadMap(fecha);
    res.json({
      fecha,
      items: rows.map((row) => {
        const idArticulo = Number(row.idArticulo);
        const info = disponibilidadInfo(idArticulo, maps);
        return {
          idArticulo,
          nombre: String(row.nombre),
          categoria: row.categoria || "Sin categoría",
          precio: toNumber(row.precio),
          disponible: info.disponible,
          vendidoHoy: info.vendidoHoy,
          restanteHoy: info.restanteHoy,
        };
      }),
    });
  })
);

/** Define o quita la disponibilidad diaria de un producto (admin). */
router.put(
  "/:id/disponibilidad",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const data = disponibilidadSchema.parse(req.body);
    const fecha = data.fecha && DATE_RE.test(data.fecha) ? data.fecha : localDate();

    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT idArticulo, nombre FROM articulo WHERE idArticulo = ?",
      [id]
    );
    if (!rows[0]) throw new HttpError(404, "El producto no existe");

    if (data.cantidad === undefined || data.cantidad === null) {
      await pool.query("DELETE FROM articulo_disponibilidad WHERE idArticulo = ? AND fecha = ?", [id, fecha]);
    } else {
      const maps = await disponibilidadMap(fecha);
      const vendido = maps.sold.get(id) || 0;
      if (data.cantidad < vendido) {
        throw new HttpError(
          409,
          `No puedes fijar ${data.cantidad} porque ya se vendieron ${vendido} hoy. Usa un valor mayor o igual a ${vendido}.`
        );
      }
      await pool.query(
        `INSERT INTO articulo_disponibilidad (idArticulo, fecha, cantidad)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE cantidad = VALUES(cantidad), actualizado_en = CURRENT_TIMESTAMP`,
        [id, fecha, data.cantidad]
      );
    }

    const maps = await disponibilidadMap(fecha);
    res.json({ idArticulo: id, fecha, ...disponibilidadInfo(id, maps) });
  })
);

/** Menú activo agrupado por categoría, usado por el punto de venta. */
router.get(
  "/menu",
  asyncHandler(async (req, res) => {
    const fecha = resolveDate(req.query.fecha);
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.idArticulo, a.nombre, a.precio, a.idCategoria, c.nombre AS categoria,
              a.lugarPreparacion, a.carne, a.opciones
         FROM articulo a
         JOIN categorias c ON c.idCategoria = a.idCategoria
        WHERE a.estado = 1 AND c.estado = 1
        ORDER BY c.idCategoria ASC, a.nombre ASC`
    );
    const maps = await disponibilidadMap(fecha);

    const map = new Map<number, { idCategoria: number; nombre: string; productos: unknown[] }>();
    for (const row of rows) {
      const id = Number(row.idCategoria);
      if (!map.has(id)) {
        map.set(id, { idCategoria: id, nombre: String(row.categoria), productos: [] });
      }
      const idArticulo = Number(row.idArticulo);
      const info = disponibilidadInfo(idArticulo, maps);
      map.get(id)!.productos.push({
        idArticulo,
        nombre: String(row.nombre),
        precio: toNumber(row.precio),
        lugarPreparacion: row.lugarPreparacion,
        carne: Number(row.carne) === 1,
        disponible: info.disponible,
        vendidoHoy: info.vendidoHoy,
        restanteHoy: info.restanteHoy,
      });
    }

    res.json({ fecha, categorias: Array.from(map.values()) });
  })
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = pagination(req.query);
    const where: string[] = ["1 = 1"];
    const params: unknown[] = [];
    const fecha = resolveDate(req.query.fecha);

    if (req.query.search) {
      where.push("a.nombre LIKE ?");
      params.push(`%${String(req.query.search).trim()}%`);
    }
    if (req.query.idCategoria) {
      where.push("a.idCategoria = ?");
      params.push(toInt(req.query.idCategoria));
    }
    if (req.query.estado === "activos") where.push("a.estado = 1");
    if (req.query.estado === "inactivos") where.push("a.estado = 0");

    const whereSql = `WHERE ${where.join(" AND ")}`;

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM articulo a ${whereSql}`,
      params
    );
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.idArticulo, a.nombre, a.precio, a.estado, a.idCategoria,
              a.lugarPreparacion, a.insumo, a.carne, a.opciones, a.limiteOpciones,
              a.terminoCarne, c.nombre AS categoria
         FROM articulo a
         LEFT JOIN categorias c ON c.idCategoria = a.idCategoria
         ${whereSql}
        ORDER BY a.nombre ASC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const maps = await disponibilidadMap(fecha);

    res.json({
      items: rows.map((row) => {
        const idArticulo = Number(row.idArticulo);
        const info = disponibilidadInfo(idArticulo, maps);
        return {
          ...row,
          idArticulo,
          precio: toNumber(row.precio),
          disponible: info.disponible,
          vendidoHoy: info.vendidoHoy,
          restanteHoy: info.restanteHoy,
        };
      }),
      total: toNumber(countRows[0]?.total),
      page,
      limit,
      fecha,
    });
  })
);

router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const data = productSchema.parse(req.body);
    const [insert] = await pool.query<ResultSetHeader>(
      `INSERT INTO articulo
         (nombre, estado, precio, lugarPreparacion, insumo, carne, opciones,
          limiteOpciones, idCategoria, terminoCarne)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.nombre,
        data.estado,
        data.precio,
        data.lugarPreparacion || "Cocina",
        data.insumo,
        data.carne,
        data.opciones,
        data.limiteOpciones,
        data.idCategoria,
        data.terminoCarne || "medio",
      ]
    );
    res.status(201).json({ idArticulo: insert.insertId });
  })
);

router.patch(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const data = productUpdateSchema.parse(req.body);
    const [rows] = await pool.query<RowDataPacket[]>("SELECT idArticulo FROM articulo WHERE idArticulo = ?", [id]);
    if (!rows[0]) throw new HttpError(404, "El producto no existe");

    await pool.query(
      `UPDATE articulo SET
         nombre = COALESCE(?, nombre),
         precio = COALESCE(?, precio),
         idCategoria = COALESCE(?, idCategoria),
         estado = COALESCE(?, estado),
         lugarPreparacion = COALESCE(?, lugarPreparacion),
         insumo = COALESCE(?, insumo),
         carne = COALESCE(?, carne),
         opciones = COALESCE(?, opciones),
         limiteOpciones = COALESCE(?, limiteOpciones),
         terminoCarne = COALESCE(?, terminoCarne)
       WHERE idArticulo = ?`,
      [
        data.nombre ?? null,
        data.precio ?? null,
        data.idCategoria ?? null,
        data.estado ?? null,
        data.lugarPreparacion ?? null,
        data.insumo ?? null,
        data.carne ?? null,
        data.opciones ?? null,
        data.limiteOpciones ?? null,
        data.terminoCarne ?? null,
        id,
      ]
    );
    res.json({ idArticulo: id });
  })
);

/** Baja lógica: el producto deja de mostrarse en el menú. */
router.delete(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    await pool.query("UPDATE articulo SET estado = 0 WHERE idArticulo = ?", [id]);
    res.json({ idArticulo: id, estado: 0 });
  })
);

export default router;

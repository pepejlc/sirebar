import { Router } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, toInt, toNumber } from "../utils";
import { clientSchema } from "../validation";

const router = Router();

router.use(requireRole("admin", "cajero", "mesero"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || "").trim();
    const limit = Math.min(50, Math.max(1, toInt(req.query.limit, 20)));

    const where: string[] = ["1 = 1"];
    const params: unknown[] = [];
    if (search) {
      where.push("(razonSocial LIKE ? OR nit LIKE ? OR celular LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT idCliente, razonSocial, nit, actividad, contacto, telefono, email,
              celular, direccion, ciudad, registro
         FROM clientes
        WHERE ${where.join(" AND ")}
        ORDER BY razonSocial ASC
        LIMIT ?`,
      [...params, limit]
    );

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM clientes WHERE ${where.join(" AND ")}`,
      params
    );

    res.json({ items: rows, total: toNumber(countRows[0]?.total) });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = clientSchema.parse(req.body);
    const nit = data.nit && data.nit !== "0" ? data.nit : `SN${Date.now()}`;

    const [insert] = await pool.query<ResultSetHeader>(
      `INSERT INTO clientes
         (razonSocial, nit, actividad, contacto, telefono, email, celular,
          idTrabajador, direccion, ciudad)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.razonSocial,
        nit,
        data.actividad || null,
        data.contacto || null,
        data.telefono || null,
        data.email || null,
        data.celular || null,
        req.user?.idTrabajador || 1,
        data.direccion || null,
        data.ciudad || null,
      ]
    );

    res.status(201).json({ idCliente: insert.insertId, nit });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const data = clientSchema.partial().parse(req.body);
    const [rows] = await pool.query<RowDataPacket[]>("SELECT idCliente FROM clientes WHERE idCliente = ?", [id]);
    if (!rows[0]) throw new HttpError(404, "El cliente no existe");

    await pool.query(
      `UPDATE clientes SET
         razonSocial = COALESCE(?, razonSocial),
         nit = COALESCE(?, nit),
         actividad = COALESCE(?, actividad),
         contacto = COALESCE(?, contacto),
         telefono = COALESCE(?, telefono),
         email = COALESCE(?, email),
         celular = COALESCE(?, celular),
         direccion = COALESCE(?, direccion),
         ciudad = COALESCE(?, ciudad)
       WHERE idCliente = ?`,
      [
        data.razonSocial ?? null,
        data.nit ?? null,
        data.actividad ?? null,
        data.contacto ?? null,
        data.telefono ?? null,
        data.email ?? null,
        data.celular ?? null,
        data.direccion ?? null,
        data.ciudad ?? null,
        id,
      ]
    );

    res.json({ idCliente: id });
  })
);

export default router;

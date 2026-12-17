import { Router } from "express";
import bcrypt from "bcryptjs";
import { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool, withTransaction } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, toInt } from "../utils";
import { userCreateSchema, userUpdateSchema } from "../validation";

const router = Router();

router.use(requireRole("admin"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.idTrabajador, t.nombre, t.apellidos, t.ci, t.celular, t.email,
              t.direccion, t.registro,
              ca.username, ca.rol, ca.estado, ca.ultimo_acceso
         FROM trabajadores t
         LEFT JOIN cuenta_acceso ca ON ca.idTrabajador = t.idTrabajador
        ORDER BY t.nombre ASC`
    );
    res.json({
      items: rows.map((row) => ({
        ...row,
        estado: row.estado === null ? null : Number(row.estado),
      })),
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = userCreateSchema.parse(req.body);
    const hash = await bcrypt.hash(data.password, 10);

    const result = await withTransaction(async (conn) => {
      const [worker] = await conn.query<ResultSetHeader>(
        `INSERT INTO trabajadores
           (nombre, apellidos, ci, celular, email, direccion)
         VALUES (?, ?, ?, ?, ?, 'S/N')`,
        [data.nombre, data.apellidos, data.ci || null, data.celular || null, data.email || null]
      );

      await conn.query(
        `INSERT INTO cuenta_acceso (idTrabajador, username, password, rol, estado)
         VALUES (?, ?, ?, ?, ?)`,
        [worker.insertId, data.username, hash, data.rol, data.estado]
      );

      return { idTrabajador: worker.insertId };
    });

    res.status(201).json(result);
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const data = userUpdateSchema.parse(req.body);

    const [accounts] = await pool.query<RowDataPacket[]>(
      "SELECT idTrabajador FROM cuenta_acceso WHERE idTrabajador = ?",
      [id]
    );
    if (!accounts[0]) throw new HttpError(404, "El usuario no existe");

    const hash = data.password ? await bcrypt.hash(data.password, 10) : null;

    await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE trabajadores SET
           nombre = COALESCE(?, nombre),
           apellidos = COALESCE(?, apellidos),
           ci = COALESCE(?, ci),
           celular = COALESCE(?, celular),
           email = COALESCE(?, email)
         WHERE idTrabajador = ?`,
        [data.nombre ?? null, data.apellidos ?? null, data.ci ?? null, data.celular ?? null, data.email ?? null, id]
      );

      await conn.query(
        `UPDATE cuenta_acceso SET
           username = COALESCE(?, username),
           password = COALESCE(?, password),
           rol = COALESCE(?, rol),
           estado = COALESCE(?, estado)
         WHERE idTrabajador = ?`,
        [data.username ?? null, hash, data.rol ?? null, data.estado ?? null, id]
      );
    });

    res.json({ idTrabajador: id });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    if (id === req.user?.idTrabajador) {
      throw new HttpError(400, "No puedes desactivar tu propio usuario");
    }
    await pool.query("UPDATE cuenta_acceso SET estado = 0 WHERE idTrabajador = ?", [id]);
    res.json({ idTrabajador: id, estado: 0 });
  })
);

export default router;

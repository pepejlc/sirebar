import { Router } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, localDate, toInt, parseDate, toNumber } from "../utils";
import { reservationSchema, reservationUpdateSchema } from "../validation";

const router = Router();

router.use(requireRole("admin", "cajero", "mesero"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const today = localDate();
    const future = new Date();
    future.setDate(future.getDate() + 21);

    const desde = parseDate(req.query.desde, today);
    const hasta = parseDate(req.query.hasta, localDate(future));
    const estado = String(req.query.estado || "activas");

    const where: string[] = ["r.due BETWEEN ? AND ?"];
    const params: unknown[] = [desde, hasta];

    if (estado === "activas") where.push("r.estado = 1");
    if (estado === "canceladas") where.push("r.estado = 0");
    if (estado === "finalizadas") where.push("r.estado = 2");

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.idReserva, r.idMesa, r.estado, r.idVenta, r.due, r.hora,
              r.numPersonas, r.grupo, r.hotel, r.guia, r.celular, r.registro,
              m.nombre AS mesa, s.nombre AS sala,
              CONCAT(t.nombre, ' ', t.apellidos) AS responsable
         FROM reservas r
         LEFT JOIN mesas m ON m.idMesa = r.idMesa
         LEFT JOIN salas s ON s.idSala = m.idSala
         LEFT JOIN trabajadores t ON t.idTrabajador = r.idTrabajador
        WHERE ${where.join(" AND ")}
        ORDER BY r.due ASC, r.hora ASC`,
      params
    );

    res.json({
      items: rows.map((row) => ({ ...row, numPersonas: toNumber(row.numPersonas) })),
      desde,
      hasta,
    });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = reservationSchema.parse(req.body);

    const [table] = await pool.query<RowDataPacket[]>(
      "SELECT idMesa FROM mesas WHERE idMesa = ? AND estado = 1",
      [data.idMesa]
    );
    if (!table[0]) throw new HttpError(404, "La mesa seleccionada no existe o está inactiva");

    const [insert] = await pool.query<ResultSetHeader>(
      `INSERT INTO reservas
         (idMesa, estado, idVenta, due, hora, numPersonas, grupo, hotel, guia,
          celular, registro, idTrabajador)
       VALUES (?, 1, 0, ?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
      [
        data.idMesa,
        data.due,
        data.hora,
        data.numPersonas,
        data.grupo || null,
        data.hotel || null,
        data.guia || null,
        data.celular || null,
        req.user?.idTrabajador || 1,
      ]
    );

    res.status(201).json({ idReserva: insert.insertId });
  })
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const data = reservationUpdateSchema.parse(req.body);

    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT idReserva FROM reservas WHERE idReserva = ?",
      [id]
    );
    if (!rows[0]) throw new HttpError(404, "La reserva no existe");

    await pool.query(
      `UPDATE reservas SET
         estado = COALESCE(?, estado),
         due = COALESCE(?, due),
         hora = COALESCE(?, hora),
         numPersonas = COALESCE(?, numPersonas),
         grupo = COALESCE(?, grupo),
         hotel = COALESCE(?, hotel),
         guia = COALESCE(?, guia),
         celular = COALESCE(?, celular),
         idMesa = COALESCE(?, idMesa)
       WHERE idReserva = ?`,
      [
        data.estado ?? null,
        data.due ?? null,
        data.hora ?? null,
        data.numPersonas ?? null,
        data.grupo ?? null,
        data.hotel ?? null,
        data.guia ?? null,
        data.celular ?? null,
        data.idMesa ?? null,
        id,
      ]
    );

    res.json({ idReserva: id });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = toInt(req.params.id);
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT idReserva FROM reservas WHERE idReserva = ?",
      [id]
    );
    if (!rows[0]) throw new HttpError(404, "La reserva no existe");
    await pool.query("DELETE FROM reservas WHERE idReserva = ?", [id]);
    res.json({ idReserva: id, eliminada: true });
  })
);

export default router;

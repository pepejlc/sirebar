import { Router } from "express";
import { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { pool } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, toNumber } from "../utils";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT idEmpresa, razonSocial, nit, propietario, direccion, telefonos,
              actvidad, facturar, nroDigitos, tipoCambio, emailGerente, mostrarServicios
         FROM empresa
        ORDER BY idEmpresa ASC
        LIMIT 1`
    );
    if (!rows[0]) throw new HttpError(404, "No hay datos de la empresa configurados");
    res.json({
      empresa: {
        ...rows[0],
        facturar: Number(rows[0].facturar) === 1,
        tipoCambio: toNumber(rows[0].tipoCambio),
      },
    });
  })
);

const empresaSchema = z.object({
  razonSocial: z.string().trim().min(2).max(255).optional(),
  nit: z.string().trim().max(45).optional(),
  propietario: z.string().max(255).optional().nullable(),
  direccion: z.string().max(255).optional().nullable(),
  telefonos: z.string().max(255).optional().nullable(),
  actvidad: z.string().max(2000).optional().nullable(),
  emailGerente: z.string().max(255).optional().nullable(),
});

router.put(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const data = empresaSchema.parse(req.body);
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT idEmpresa FROM empresa ORDER BY idEmpresa ASC LIMIT 1"
    );
    if (!rows[0]) throw new HttpError(404, "No hay datos de la empresa configurados");

    await pool.query(
      `UPDATE empresa SET
         razonSocial = COALESCE(?, razonSocial),
         nit = COALESCE(?, nit),
         propietario = COALESCE(?, propietario),
         direccion = COALESCE(?, direccion),
         telefonos = COALESCE(?, telefonos),
         actvidad = COALESCE(?, actvidad),
         emailGerente = COALESCE(?, emailGerente)
       WHERE idEmpresa = ?`,
      [
        data.razonSocial ?? null,
        data.nit ?? null,
        data.propietario ?? null,
        data.direccion ?? null,
        data.telefonos ?? null,
        data.actvidad ?? null,
        data.emailGerente ?? null,
        rows[0].idEmpresa,
      ]
    );

    res.json({ ok: true });
  })
);

export default router;

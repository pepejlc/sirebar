import { Router } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool, withTransaction } from "../db";
import { requireRole } from "../middleware/auth";
import { asyncHandler, HttpError, toNumber } from "../utils";
import { cashCloseSchema, cashOpenSchema, movementSchema } from "../validation";

const router = Router();

router.use(requireRole("admin", "cajero"));

async function currentSession() {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT cc.idCajaChica, cc.fechaApertura, cc.fechaCierre, cc.declarado,
            cc.observacion, cc.montoApertura, cc.montoSistema, cc.status,
            ca.idCaja, ca.nombre AS caja,
            CONCAT(t.nombre, ' ', t.apellidos) AS responsable
       FROM caja_chica cc
       JOIN cajas ca ON ca.idCaja = cc.idCaja
       JOIN trabajadores t ON t.idTrabajador = cc.idTrabajador
      WHERE cc.status = 1
      ORDER BY cc.fechaApertura DESC
      LIMIT 1`
  );
  return rows[0] || null;
}

async function sessionSummary(session: RowDataPacket) {
  const inicio = String(session.fechaApertura);

  const [ventasRows] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(SUM(total), 0) AS total, COUNT(*) AS tickets
       FROM ventas
      WHERE finalizado = 1 AND estado = 1 AND tipo = 'efectivo' AND fecha >= ?`,
    [inicio]
  );

  const [ingresosRows] = await pool.query<RowDataPacket[]>(
    "SELECT COALESCE(SUM(monto), 0) AS total FROM ingresos WHERE fecha >= ?",
    [inicio]
  );

  const [gastosRows] = await pool.query<RowDataPacket[]>(
    "SELECT COALESCE(SUM(monto), 0) AS total FROM gastos WHERE fecha >= ?",
    [inicio]
  );

  const [movimientos] = await pool.query<RowDataPacket[]>(
    `SELECT 'ingreso' AS clase, i.idIngreso AS id, i.monto, i.fecha, i.descripcion, NULL AS tipo
       FROM ingresos i WHERE i.fecha >= ?
     UNION ALL
     SELECT 'gasto' AS clase, g.idGasto AS id, g.monto, g.fecha, g.descripcion, g.tipo
       FROM gastos g WHERE g.fecha >= ?
     ORDER BY fecha DESC`,
    [inicio, inicio]
  );

  const montoApertura = toNumber(session.montoApertura);
  const ventasEfectivo = toNumber(ventasRows[0]?.total);
  const ingresos = toNumber(ingresosRows[0]?.total);
  const gastos = toNumber(gastosRows[0]?.total);
  const esperado = montoApertura + ventasEfectivo + ingresos - gastos;

  return {
    montoApertura,
    ventasEfectivo,
    ticketsEfectivo: toNumber(ventasRows[0]?.tickets),
    ingresos,
    gastos,
    esperado,
    movimientos: movimientos.map((m) => ({ ...m, monto: toNumber(m.monto) })),
  };
}

router.get(
  "/actual",
  asyncHandler(async (_req, res) => {
    const session = await currentSession();
    if (!session) {
      res.json({ abierta: false });
      return;
    }
    res.json({
      abierta: true,
      caja: {
        ...session,
        montoApertura: toNumber(session.montoApertura),
        montoSistema: toNumber(session.montoSistema),
      },
      resumen: await sessionSummary(session),
    });
  })
);

router.post(
  "/abrir",
  asyncHandler(async (req, res) => {
    const data = cashOpenSchema.parse(req.body);
    const existing = await currentSession();
    if (existing) throw new HttpError(409, "Ya existe una caja abierta");

    const [cajas] = await pool.query<RowDataPacket[]>(
      "SELECT idCaja FROM cajas WHERE estado = 1 ORDER BY idCaja ASC LIMIT 1"
    );
    let idCaja = cajas[0] ? Number(cajas[0].idCaja) : 0;

    if (!idCaja) {
      const [created] = await pool.query<ResultSetHeader>(
        "INSERT INTO cajas (nombre, idTrabajador, estado) VALUES ('Caja Principal', ?, 1)",
        [req.user?.idTrabajador || 1]
      );
      idCaja = created.insertId;
    }

    const [insert] = await pool.query<ResultSetHeader>(
      `INSERT INTO caja_chica
         (fechaApertura, montoApertura, idCaja, idTrabajador, montoSistema, status)
       VALUES (NOW(), ?, ?, ?, ?, 1)`,
      [data.montoApertura, idCaja, req.user?.idTrabajador || 1, data.montoApertura]
    );

    res.status(201).json({ idCajaChica: insert.insertId, idCaja });
  })
);

router.post(
  "/cerrar",
  asyncHandler(async (req, res) => {
    const data = cashCloseSchema.parse(req.body);

    const result = await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        "SELECT * FROM caja_chica WHERE status = 1 ORDER BY fechaApertura DESC LIMIT 1 FOR UPDATE"
      );
      const session = rows[0];
      if (!session) throw new HttpError(409, "No hay una caja abierta");

      const [ventasRows] = await conn.query<RowDataPacket[]>(
        `SELECT COALESCE(SUM(total), 0) AS total
           FROM ventas
          WHERE finalizado = 1 AND estado = 1 AND tipo = 'efectivo' AND fecha >= ?`,
        [session.fechaApertura]
      );
      const [ingresosRows] = await conn.query<RowDataPacket[]>(
        "SELECT COALESCE(SUM(monto), 0) AS total FROM ingresos WHERE fecha >= ?",
        [session.fechaApertura]
      );
      const [gastosRows] = await conn.query<RowDataPacket[]>(
        "SELECT COALESCE(SUM(monto), 0) AS total FROM gastos WHERE fecha >= ?",
        [session.fechaApertura]
      );

      const esperado =
        toNumber(session.montoApertura) +
        toNumber(ventasRows[0]?.total) +
        toNumber(ingresosRows[0]?.total) -
        toNumber(gastosRows[0]?.total);

      await conn.query(
        `UPDATE caja_chica
            SET status = 0, fechaCierre = NOW(), declarado = ?, montoSistema = ?, observacion = ?
          WHERE idCajaChica = ?`,
        [data.declarado, esperado, data.observacion || null, session.idCajaChica]
      );

      return {
        idCajaChica: Number(session.idCajaChica),
        esperado,
        declarado: data.declarado,
        diferencia: data.declarado - esperado,
      };
    });

    res.json(result);
  })
);

router.post(
  "/ingresos",
  asyncHandler(async (req, res) => {
    const data = movementSchema.parse(req.body);
    const session = await currentSession();
    if (!session) throw new HttpError(409, "Abre la caja antes de registrar movimientos");

    const [insert] = await pool.query<ResultSetHeader>(
      "INSERT INTO ingresos (monto, fecha, descripcion, idTrabajador, idCaja) VALUES (?, NOW(), ?, ?, ?)",
      [data.monto, data.descripcion, req.user?.idTrabajador || 1, session.idCaja]
    );
    res.status(201).json({ idIngreso: insert.insertId });
  })
);

router.post(
  "/gastos",
  asyncHandler(async (req, res) => {
    const data = movementSchema.parse(req.body);
    const session = await currentSession();
    if (!session) throw new HttpError(409, "Abre la caja antes de registrar movimientos");

    const [insert] = await pool.query<ResultSetHeader>(
      "INSERT INTO gastos (idTrabajador, idCaja, monto, fecha, tipo, descripcion) VALUES (?, ?, ?, NOW(), ?, ?)",
      [req.user?.idTrabajador || 1, session.idCaja, data.monto, data.tipo || "General", data.descripcion]
    );
    res.status(201).json({ idGasto: insert.insertId });
  })
);

/** Historial de cierres de caja. */
router.get(
  "/historial",
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT cc.idCajaChica, cc.fechaApertura, cc.fechaCierre, cc.montoApertura,
              cc.montoSistema, cc.declarado, cc.status, ca.nombre AS caja,
              CONCAT(t.nombre, ' ', t.apellidos) AS responsable,
              (cc.declarado - cc.montoSistema) AS diferencia
         FROM caja_chica cc
         JOIN cajas ca ON ca.idCaja = cc.idCaja
         JOIN trabajadores t ON t.idTrabajador = cc.idTrabajador
        ORDER BY cc.fechaApertura DESC
        LIMIT 30`
    );
    res.json({
      items: rows.map((row) => ({
        ...row,
        montoApertura: toNumber(row.montoApertura),
        montoSistema: toNumber(row.montoSistema),
        declarado: toNumber(row.declarado),
        diferencia: toNumber(row.diferencia),
      })),
    });
  })
);

export default router;

import { Router } from "express";
import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2";
import { pool } from "../db";
import { auth, signToken, AuthUser } from "../middleware/auth";
import { asyncHandler, HttpError } from "../utils";
import { loginSchema } from "../validation";

const router = Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = loginSchema.parse(req.body);

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ca.idTrabajador, ca.username, ca.password, ca.rol, ca.estado,
              t.nombre, t.apellidos
         FROM cuenta_acceso ca
         JOIN trabajadores t ON t.idTrabajador = ca.idTrabajador
        WHERE ca.username = ?
        LIMIT 1`,
      [username]
    );

    const account = rows[0];
    if (!account || Number(account.estado) !== 1) {
      throw new HttpError(401, "Usuario o contraseña incorrectos");
    }

    const valid = await bcrypt.compare(password, String(account.password || ""));
    if (!valid) {
      throw new HttpError(401, "Usuario o contraseña incorrectos");
    }

    const user: AuthUser = {
      idTrabajador: Number(account.idTrabajador),
      username: String(account.username),
      rol: account.rol,
      nombre: `${account.nombre} ${account.apellidos}`.trim(),
    };

    await pool.query("UPDATE cuenta_acceso SET ultimo_acceso = NOW() WHERE idTrabajador = ?", [
      user.idTrabajador,
    ]);

    res.json({ token: signToken(user), user });
  })
);

router.get(
  "/me",
  auth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

export default router;

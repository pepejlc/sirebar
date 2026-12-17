import { NextFunction, Request, Response } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../config";
import { HttpError } from "../utils";

export type Role = "admin" | "cajero" | "mesero" | "cocina";

export interface AuthUser {
  idTrabajador: number;
  username: string;
  rol: Role;
  nombre: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"],
  });
}

export function auth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    next(new HttpError(401, "No autenticado"));
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as AuthUser;
    req.user = payload;
    next();
  } catch {
    next(new HttpError(401, "Sesión expirada o inválida"));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new HttpError(401, "No autenticado"));
      return;
    }
    if (!roles.includes(req.user.rol)) {
      next(new HttpError(403, "No tienes permisos para esta acción"));
      return;
    }
    next();
  };
}

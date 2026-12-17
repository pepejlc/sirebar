import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../utils";

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Datos inválidos",
      errors: error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message, details: error.details });
    return;
  }

  const dbError = error as { code?: string; sqlMessage?: string };
  if (dbError?.code === "ER_DUP_ENTRY") {
    res.status(409).json({ message: "Ya existe un registro con esos datos" });
    return;
  }
  if (dbError?.code === "ER_ROW_IS_REFERENCED_2") {
    res.status(409).json({ message: "No se puede eliminar: el registro tiene movimientos asociados" });
    return;
  }

  console.error("[api]", error);
  res.status(500).json({ message: "Error interno del servidor" });
}

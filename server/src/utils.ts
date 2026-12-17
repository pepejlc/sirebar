import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function dateTimeLocal(date = new Date()): string {
  return `${localDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseDate(value: unknown, fallback: string): string {
  if (typeof value === "string" && DATE_RE.test(value)) return value;
  return fallback;
}

export function parseRange(query: Record<string, unknown>, defaultDays = 30) {
  const today = localDate();
  const start = new Date();
  start.setDate(start.getDate() - (defaultDays - 1));
  const desde = parseDate(query.desde, localDate(start));
  const hasta = parseDate(query.hasta, today);
  if (desde > hasta) throw new HttpError(400, "El rango de fechas es inválido");
  return { desde, hasta, start: `${desde} 00:00:00`, end: `${hasta} 23:59:59` };
}

export function toInt(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

export function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function pagination(query: Record<string, unknown>) {
  const page = Math.max(1, toInt(query.page, 1));
  const limit = Math.min(100, Math.max(1, toInt(query.limit, 20)));
  return { page, limit, offset: (page - 1) * limit };
}

import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Ingresa tu usuario").max(45),
  password: z.string().min(1, "Ingresa tu contraseña").max(200),
});

export const idParam = z.coerce.number().int().positive();

export const paymentSchema = z.object({
  tipo: z.enum(["efectivo", "tarjeta", "qr", "credito"]),
  montoEfectivo: z.coerce.number().min(0).default(0),
  propina: z.coerce.number().min(0).default(0),
  descuento: z.coerce.number().min(0).default(0),
  idCliente: z.coerce.number().int().positive().nullable().optional(),
  observacion: z.string().max(255).optional().nullable(),
});

export const itemSchema = z.object({
  idArticulo: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive().max(999),
  nota: z.string().max(255).optional().nullable(),
});

export const itemUpdateSchema = z.object({
  cantidad: z.coerce.number().positive().max(999),
});

export const productSchema = z.object({
  nombre: z.string().trim().min(2).max(255),
  precio: z.coerce.number().min(0).max(9999999),
  idCategoria: z.coerce.number().int().positive(),
  estado: z.coerce.number().int().min(0).max(1).default(1),
  lugarPreparacion: z.string().max(45).optional().nullable(),
  insumo: z.coerce.number().int().min(0).max(1).default(0),
  carne: z.coerce.number().int().min(0).max(1).default(0),
  opciones: z.coerce.number().int().min(0).max(1).default(0),
  limiteOpciones: z.coerce.number().int().min(0).default(0),
  terminoCarne: z.string().max(100).optional().nullable(),
});

export const productUpdateSchema = productSchema.partial();

export const categorySchema = z.object({
  nombre: z.string().trim().min(2).max(255),
  estado: z.coerce.number().int().min(0).max(1).default(1),
});

export const clientSchema = z.object({
  razonSocial: z.string().trim().min(2).max(255),
  nit: z.string().trim().max(15).default("0"),
  actividad: z.string().max(255).optional().nullable(),
  contacto: z.string().max(255).optional().nullable(),
  telefono: z.string().max(255).optional().nullable(),
  email: z.string().max(255).optional().nullable(),
  celular: z.string().max(255).optional().nullable(),
  direccion: z.string().max(45).optional().nullable(),
  ciudad: z.string().max(45).optional().nullable(),
});

export const cashOpenSchema = z.object({
  montoApertura: z.coerce.number().min(0).default(0),
});

export const cashCloseSchema = z.object({
  declarado: z.coerce.number().min(0),
  observacion: z.string().max(2000).optional().nullable(),
});

export const movementSchema = z.object({
  monto: z.coerce.number().positive(),
  descripcion: z.string().trim().min(2).max(255),
  tipo: z.string().max(45).optional().default("General"),
});

export const userCreateSchema = z.object({
  nombre: z.string().trim().min(2).max(45),
  apellidos: z.string().trim().min(2).max(60),
  ci: z.string().max(20).optional().nullable(),
  celular: z.string().max(45).optional().nullable(),
  email: z.string().max(45).optional().nullable(),
  username: z.string().trim().min(3).max(45),
  password: z.string().min(6).max(100),
  rol: z.enum(["admin", "cajero", "mesero", "cocina"]),
  estado: z.coerce.number().int().min(0).max(1).default(1),
});

export const userUpdateSchema = z.object({
  nombre: z.string().trim().min(2).max(45).optional(),
  apellidos: z.string().trim().min(2).max(60).optional(),
  ci: z.string().max(20).optional().nullable(),
  celular: z.string().max(45).optional().nullable(),
  email: z.string().max(45).optional().nullable(),
  username: z.string().trim().min(3).max(45).optional(),
  password: z.string().min(6).max(100).optional(),
  rol: z.enum(["admin", "cajero", "mesero", "cocina"]).optional(),
  estado: z.coerce.number().int().min(0).max(1).optional(),
});

export const reservationSchema = z.object({
  idMesa: z.coerce.number().int().positive(),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  hora: z.string().min(3).max(20),
  numPersonas: z.coerce.number().int().min(1).max(99),
  grupo: z.string().max(255).optional().nullable(),
  hotel: z.string().max(255).optional().nullable(),
  guia: z.string().max(255).optional().nullable(),
  celular: z.string().max(255).optional().nullable(),
});

export const reservationUpdateSchema = z.object({
  estado: z.coerce.number().int().min(0).max(2).optional(),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hora: z.string().min(3).max(20).optional(),
  numPersonas: z.coerce.number().int().min(1).max(99).optional(),
  grupo: z.string().max(255).optional().nullable(),
  hotel: z.string().max(255).optional().nullable(),
  guia: z.string().max(255).optional().nullable(),
  celular: z.string().max(255).optional().nullable(),
  idMesa: z.coerce.number().int().positive().optional(),
});

export const disponibilidadSchema = z.object({
  // null/undefined => sin límite (elimina la restricción del día)
  cantidad: z.union([z.coerce.number().int().min(0).max(99999), z.null()]).optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida").optional(),
});

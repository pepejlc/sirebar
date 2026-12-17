export type Role = "admin" | "cajero" | "mesero" | "cocina";

export interface User {
  idTrabajador: number;
  username: string;
  rol: Role;
  nombre: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Mesa {
  idMesa: number;
  nombre: string;
  estado: number;
  ocupado: boolean;
  x: number;
  y: number;
  idVenta: number | null;
  apertura: string | null;
  subtotal: number;
  total: number;
  items: number;
  comandas: number;
  mesero: string | null;
}

export interface Sala {
  idSala: number;
  nombre: string;
  mesas: Mesa[];
}

export interface Categoria {
  idCategoria: number;
  nombre: string;
  estado: number;
  productos: number;
}

export interface MenuProducto {
  idArticulo: number;
  nombre: string;
  precio: number;
  lugarPreparacion: string | null;
  carne: boolean;
  /** Límite configurado para el día (null = sin límite) */
  disponible: number | null;
  /** Cantidad ya vendida hoy */
  vendidoHoy: number;
  /** Cantidad que aún se puede vender hoy (null = sin límite) */
  restanteHoy: number | null;
}

export interface MenuCategoria {
  idCategoria: number;
  nombre: string;
  productos: MenuProducto[];
}

export interface VentaItem {
  id: number;
  idArticulo: number;
  nombre: string;
  categoria: string | null;
  lugarPreparacion: string | null;
  cantidad: number;
  precioVenta: number;
  importe: number;
  enviado: boolean;
  nota: string | null;
}

export interface Venta {
  idVenta: number;
  fecha: string;
  estado: number;
  finalizado: boolean;
  idMesa: number | null;
  mesa: string | null;
  sala: string | null;
  cliente: string;
  clienteNit: string | null;
  mesero: string | null;
  idCliente: number | null;
  tipo: string | null;
  subtotal: number;
  total: number;
  propina: number;
  montoDescuento: number;
  montoEfectivo: number;
  observacion: string | null;
  comandas: number;
  items: VentaItem[];
}

export interface VentaResumen {
  idVenta: number;
  fecha: string;
  estado: number;
  finalizado: boolean;
  subtotal: number;
  total: number;
  tipo: string | null;
  propina: number;
  idMesa: number | null;
  mesa: string | null;
  cliente: string;
  mesero: string | null;
  items: number;
}

export interface PedidoItem {
  id: number;
  idArticulo: number;
  cantidad: number;
  precioVenta: number;
  nombre: string;
  lugarPreparacion: string | null;
  categoria: string | null;
}

export interface Pedido {
  idPedido: number;
  idVenta: number;
  fecha: string;
  estado: "pendiente" | "preparando" | "listo" | "entregado";
  numero: number;
  observacion: string | null;
  mesa: string | null;
  mesero: string | null;
  minutos: number;
  items: PedidoItem[];
}

export interface Cliente {
  idCliente: number;
  razonSocial: string;
  nit: string;
  actividad: string | null;
  contacto: string | null;
  telefono: string | null;
  email: string | null;
  celular: string | null;
  direccion: string | null;
  ciudad: string | null;
  registro?: string;
}

export interface Producto {
  idArticulo: number;
  nombre: string;
  precio: number;
  estado: number;
  idCategoria: number;
  categoria: string | null;
  lugarPreparacion: string | null;
  insumo: number;
  carne: number;
  opciones: number;
  limiteOpciones: number;
  terminoCarne: string | null;
  disponible: number | null;
  vendidoHoy: number;
  restanteHoy: number | null;
}

export interface Reserva {
  idReserva: number;
  idMesa: number;
  estado: number;
  idVenta: number;
  due: string;
  hora: string;
  numPersonas: number;
  grupo: string | null;
  hotel: string | null;
  guia: string | null;
  celular: string | null;
  registro: string;
  mesa: string | null;
  sala: string | null;
  responsable: string | null;
}

export interface CajaResumen {
  montoApertura: number;
  ventasEfectivo: number;
  ticketsEfectivo: number;
  ingresos: number;
  gastos: number;
  esperado: number;
  movimientos: MovimientoCaja[];
}

export interface MovimientoCaja {
  clase: "ingreso" | "gasto";
  id: number;
  monto: number;
  fecha: string;
  descripcion: string;
  tipo: string | null;
}

export interface CajaActual {
  abierta: boolean;
  caja?: {
    idCajaChica: number;
    fechaApertura: string;
    montoApertura: number;
    montoSistema: number;
    caja: string;
    responsable: string;
  };
  resumen?: CajaResumen;
}

export interface DashboardData {
  kpis: {
    ventasHoy: number;
    ventasAyer: number;
    ticketsHoy: number;
    ticketPromedio: number;
    propinasHoy: number;
    productosHoy: number;
    mesasTotal: number;
    mesasOcupadas: number;
  };
  ventasSemana: { fecha: string; total: number; ventas: number }[];
  metodosPago: { tipo: string; total: number; ventas: number }[];
  topProductos: {
    idArticulo: number;
    nombre: string;
    categoria: string;
    cantidad: number;
    total: number;
  }[];
  ventasRecientes: {
    idVenta: number;
    fecha: string;
    total: number;
    tipo: string | null;
    cliente: string;
    mesa: string | null;
    trabajador: string;
  }[];
  caja: {
    idCajaChica: number;
    fechaApertura: string;
    montoApertura: number;
    status: number;
    caja: string;
  } | null;
}

export interface ReportesData {
  rango: { desde: string; hasta: string };
  resumen: {
    total: number;
    tickets: number;
    ticketPromedio: number;
    propinas: number;
    descuentos: number;
    credito: number;
    productos: number;
    gastos: number;
    ingresos: number;
  };
  porDia: { fecha: string; total: number; tickets: number }[];
  porMetodo: { tipo: string; total: number; tickets: number }[];
  topProductos: {
    idArticulo: number;
    nombre: string;
    categoria: string;
    cantidad: number;
    total: number;
  }[];
  porCategoria: { categoria: string; cantidad: number; total: number }[];
  porTrabajador: { idTrabajador: number; trabajador: string; tickets: number; total: number }[];
  porHora: { hora: number; tickets: number; total: number }[];
}

export interface UsuarioAdmin {
  idTrabajador: number;
  nombre: string;
  apellidos: string;
  ci: string | null;
  celular: string | null;
  email: string | null;
  direccion: string | null;
  registro: string;
  username: string | null;
  rol: Role | null;
  estado: number | null;
  ultimo_acceso: string | null;
}

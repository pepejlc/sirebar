export function money(value: number | null | undefined): string {
  const number = Number(value || 0);
  return `Bs ${number.toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function number(value: number | null | undefined): string {
  return Number(value || 0).toLocaleString("es-BO");
}

function parse(value: string): Date {
  return new Date(value.replace(" ", "T"));
}

export function dateTime(value?: string | null): string {
  if (!value) return "—";
  const date = parse(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-BO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeOnly(value?: string | null): string {
  if (!value) return "—";
  const date = parse(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
}

export function dateShort(value?: string | null): string {
  if (!value) return "—";
  const date = parse(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-BO", { day: "2-digit", month: "short" });
}

export function dateLong(value?: string | null): string {
  if (!value) return "—";
  const date = parse(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysAgoISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const PAYMENT_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  qr: "QR",
  credito: "Crédito",
};

export function paymentLabel(value?: string | null): string {
  if (!value) return "Sin definir";
  return PAYMENT_LABELS[value] || value;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrador",
  cajero: "Cajero",
  mesero: "Mesero",
  cocina: "Cocina",
};

export function roleLabel(value?: string | null): string {
  if (!value) return "Sin acceso";
  return ROLE_LABELS[value] || value;
}

export function homePath(role?: string | null): string {
  return role === "cocina" ? "/cocina" : "/panel";
}

export function elapsed(minutes: number): string {
  if (minutes < 1) return "recién";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} h ${rest} min`;
}

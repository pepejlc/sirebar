import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { dateLong, roleLabel } from "../lib/format";
import { useToast } from "../toast";
import { Icon } from "./Icon";
import type { Role } from "../types";

interface NavItem {
  to: string;
  label: string;
  icon: string;
  roles: Role[];
}

const NAV: NavItem[] = [
  {
    to: "/panel",
    label: "Panel",
    icon: "panel",
    roles: ["admin", "cajero", "mesero"],
  },
  {
    to: "/salon",
    label: "Salón y mesas",
    icon: "tables",
    roles: ["admin", "cajero", "mesero"],
  },
  {
    to: "/cocina",
    label: "Cocina",
    icon: "kitchen",
    roles: ["admin", "cocina"],
  },
  { to: "/caja", label: "Caja", icon: "cash", roles: ["admin", "cajero"] },
  {
    to: "/reservas",
    label: "Reservas",
    icon: "calendar",
    roles: ["admin", "cajero", "mesero"],
  },
  { to: "/productos", label: "Productos", icon: "box", roles: ["admin"] },
  {
    to: "/clientes",
    label: "Clientes",
    icon: "clients",
    roles: ["admin", "cajero", "mesero"],
  },
  { to: "/reportes", label: "Reportes", icon: "chart", roles: ["admin"] },
  { to: "/usuarios", label: "Usuarios", icon: "users", roles: ["admin"] },
];

export function Layout() {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.classList.toggle("nav-open", open);
    return () => document.body.classList.remove("nav-open");
  }, [open]);

  const role = user?.rol;
  const items = NAV.filter((item) => !role || item.roles.includes(role));
  const current = NAV.find((item) => location.pathname.startsWith(item.to));
  const title = location.pathname.startsWith("/venta/")
    ? "Punto de venta"
    : current?.label || "Panel";
  const canSell = role === "admin" || role === "cajero" || role === "mesero";

  const initials = user
    ? user.nombre
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "?";

  async function newSale() {
    setCreating(true);
    try {
      const result = await api<{ idVenta: number }>("/ventas", {
        method: "POST",
        body: {},
      });
      navigate(`/venta/${result.idVenta}`);
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "No se pudo abrir la venta",
        "error",
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar${open ? " is-open" : ""}`}>
        <div className="sidebar__brand">
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-mark__s">S</span>
            <span className="brand-mark__dot" />
          </span>
          <span className="brand-text">
            <strong>Sirebar1</strong>
            <small>Gestión de restaurante</small>
          </span>
          <button
            className="icon-btn sidebar__close"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Navegación principal">
          <p className="sidebar__label">Operación</p>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `nav-item${isActive ? " is-active" : ""}`
              }
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="avatar">{initials}</div>
          <div className="sidebar__user">
            <strong>{user?.nombre}</strong>
            <span>{roleLabel(user?.rol)}</span>
          </div>
          <button
            className="icon-btn icon-btn--ghost"
            onClick={logout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      {open && (
        <button
          className="sidebar-overlay"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
        />
      )}

      <div className="app-main">
        <header className="topbar">
          <button
            className="icon-btn topbar__menu"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
          >
            <Icon name="menu" />
          </button>
          <div className="topbar__titles">
            <span className="eyebrow">
              {dateLong(new Date().toISOString())}
            </span>
            <h1>{title}</h1>
          </div>
          <div className="topbar__actions">
            {canSell && (
              <button
                className="btn btn--primary"
                onClick={newSale}
                disabled={creating}
              >
                <Icon name="plus" size={17} />
                {creating ? "Abriendo…" : "Nueva venta"}
              </button>
            )}
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

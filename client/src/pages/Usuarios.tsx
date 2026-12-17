import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { dateTime, number, roleLabel } from "../lib/format";
import type { Role, UsuarioAdmin } from "../types";

const ROLES: Role[] = ["admin", "cajero", "mesero", "cocina"];

export default function Usuarios() {
  const { user } = useAuth();
  const [items, setItems] = useState<UsuarioAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UsuarioAdmin | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const { notify } = useToast();

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const data = await api<{ items: UsuarioAdmin[] }>("/usuarios");
      setItems(data.items);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Error al cargar usuarios");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function disable(usuario: UsuarioAdmin) {
    if (!window.confirm(`¿Desactivar el acceso de ${usuario.nombre} ${usuario.apellidos}?`)) return;
    setBusyId(usuario.idTrabajador);
    try {
      await api(`/usuarios/${usuario.idTrabajador}`, { method: "DELETE" });
      await load(true);
      notify("Acceso desactivado");
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo desactivar el usuario", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function activate(usuario: UsuarioAdmin) {
    setBusyId(usuario.idTrabajador);
    try {
      await api(`/usuarios/${usuario.idTrabajador}`, { method: "PATCH", body: { estado: 1 } });
      await load(true);
      notify("Acceso reactivado");
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo activar el usuario", "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="toolbar__group">
          <span className="pill pill--soft">{number(items.length)} colaboradores</span>
          <span className="toolbar__muted">Los permisos se aplican al iniciar sesión.</span>
        </div>
        <button
          className="btn btn--primary btn--sm"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Icon name="plus" size={16} /> Nuevo usuario
        </button>
      </section>

      <section className="card">
        <header className="card__header">
          <div>
            <h2>Equipo y accesos</h2>
            <p>Administra roles y credenciales del personal</p>
          </div>
        </header>

        {loading ? (
          <Loading label="Cargando usuarios…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => load()} />
        ) : items.length === 0 ? (
          <Empty icon="users" title="Sin usuarios" text="Crea el primer usuario para operar el sistema." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Colaborador</th>
                  <th>Contacto</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Último acceso</th>
                  <th className="ta-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((usuario) => {
                  const disabled = usuario.estado === 0;
                  return (
                    <tr key={usuario.idTrabajador} className={disabled ? "is-muted" : ""}>
                      <td>
                        <strong>
                          {usuario.nombre} {usuario.apellidos}
                        </strong>
                        <span className="cell-sub">@{usuario.username || "sin cuenta"}</span>
                      </td>
                      <td>
                        <span>{usuario.celular || "—"}</span>
                        {usuario.email && <span className="cell-sub">{usuario.email}</span>}
                      </td>
                      <td>
                        <span className={`pill pill--role pill--role-${usuario.rol || "none"}`}>
                          {roleLabel(usuario.rol)}
                        </span>
                      </td>
                      <td>
                        <span className={`pill ${disabled ? "pill--muted" : "pill--ok"}`}>
                          {disabled ? "Inactivo" : "Activo"}
                        </span>
                      </td>
                      <td>{usuario.ultimo_acceso ? dateTime(usuario.ultimo_acceso) : "Nunca"}</td>
                      <td className="ta-right">
                        <div className="row-actions">
                          <button
                            className="icon-btn"
                            onClick={() => {
                              setEditing(usuario);
                              setFormOpen(true);
                            }}
                            aria-label={`Editar ${usuario.nombre}`}
                          >
                            <Icon name="edit" size={16} />
                          </button>
                          {disabled ? (
                            <button
                              className="icon-btn"
                              onClick={() => activate(usuario)}
                              disabled={busyId === usuario.idTrabajador}
                              aria-label="Reactivar usuario"
                            >
                              <Icon name="check" size={16} />
                            </button>
                          ) : (
                            <button
                              className="icon-btn icon-btn--danger"
                              onClick={() => disable(usuario)}
                              disabled={busyId === usuario.idTrabajador || usuario.idTrabajador === user?.idTrabajador}
                              aria-label="Desactivar usuario"
                            >
                              <Icon name="lock" size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <UsuarioModal
          usuario={editing}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await load(true);
          }}
        />
      )}
    </div>
  );
}

function UsuarioModal({
  usuario,
  onClose,
  onSaved,
}: {
  usuario: UsuarioAdmin | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState({
    nombre: usuario?.nombre || "",
    apellidos: usuario?.apellidos || "",
    ci: usuario?.ci || "",
    celular: usuario?.celular || "",
    email: usuario?.email || "",
    username: usuario?.username || "",
    password: "",
    rol: usuario?.rol || ("mesero" as Role),
    estado: usuario?.estado ?? 1,
  });
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!usuario && form.password.length < 6) {
      notify("La contraseña debe tener al menos 6 caracteres", "error");
      return;
    }
    if (usuario && form.password && form.password.length < 6) {
      notify("La nueva contraseña debe tener al menos 6 caracteres", "error");
      return;
    }
    setSaving(true);
    try {
      if (usuario) {
        const body: Record<string, unknown> = {
          nombre: form.nombre,
          apellidos: form.apellidos,
          ci: form.ci || null,
          celular: form.celular || null,
          email: form.email || null,
          username: form.username,
          rol: form.rol,
          estado: form.estado,
        };
        if (form.password) body.password = form.password;
        await api(`/usuarios/${usuario.idTrabajador}`, { method: "PATCH", body });
        notify("Usuario actualizado");
      } else {
        await api("/usuarios", {
          method: "POST",
          body: {
            nombre: form.nombre,
            apellidos: form.apellidos,
            ci: form.ci || null,
            celular: form.celular || null,
            email: form.email || null,
            username: form.username,
            password: form.password,
            rol: form.rol,
            estado: form.estado,
          },
        });
        notify("Usuario creado");
      }
      onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo guardar el usuario", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={usuario ? "Editar usuario" : "Nuevo usuario"}
      subtitle="Datos del colaborador y nivel de acceso"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button className="btn btn--primary" type="submit" form="usuario-form" disabled={saving}>
            {saving ? "Guardando…" : usuario ? "Guardar cambios" : "Crear usuario"}
          </button>
        </>
      }
    >
      <form className="form-grid" id="usuario-form" onSubmit={submit}>
        <label className="field">
          <span>Nombre</span>
          <input value={form.nombre} onChange={(event) => set("nombre", event.target.value)} required maxLength={45} />
        </label>
        <label className="field">
          <span>Apellidos</span>
          <input value={form.apellidos} onChange={(event) => set("apellidos", event.target.value)} required maxLength={60} />
        </label>
        <label className="field">
          <span>CI</span>
          <input value={form.ci} onChange={(event) => set("ci", event.target.value)} maxLength={20} />
        </label>
        <label className="field">
          <span>Celular</span>
          <input value={form.celular} onChange={(event) => set("celular", event.target.value)} maxLength={45} />
        </label>
        <label className="field field--full">
          <span>Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(event) => set("email", event.target.value)}
            maxLength={45}
          />
        </label>
        <label className="field">
          <span>Usuario</span>
          <input
            value={form.username}
            onChange={(event) => set("username", event.target.value)}
            required
            minLength={3}
            maxLength={45}
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span>{usuario ? "Nueva contraseña (opcional)" : "Contraseña"}</span>
          <input
            type="password"
            value={form.password}
            onChange={(event) => set("password", event.target.value)}
            required={!usuario}
            minLength={6}
            autoComplete="new-password"
          />
        </label>
        <label className="field">
          <span>Rol</span>
          <select value={form.rol} onChange={(event) => set("rol", event.target.value as Role)}>
            {ROLES.map((role) => (
              <option value={role} key={role}>
                {roleLabel(role)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Estado</span>
          <select value={form.estado} onChange={(event) => set("estado", Number(event.target.value))}>
            <option value={1}>Activo</option>
            <option value={0}>Inactivo</option>
          </select>
        </label>
      </form>
    </Modal>
  );
}

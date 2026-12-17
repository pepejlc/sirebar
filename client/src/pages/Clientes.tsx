import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { dateShort, number } from "../lib/format";
import type { Cliente } from "../types";

export default function Clientes() {
  const [items, setItems] = useState<Cliente[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Cliente | null>(null);
  const { notify } = useToast();

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const params = new URLSearchParams({ limit: "50" });
      if (search.trim()) params.set("search", search.trim());
      const data = await api<{ items: Cliente[]; total: number }>(`/clientes?${params.toString()}`);
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Error al cargar clientes");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre, NIT o celular…"
            aria-label="Buscar cliente"
          />
        </div>
        <button
          className="btn btn--primary btn--sm"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Icon name="plus" size={16} /> Nuevo cliente
        </button>
      </section>

      <section className="card">
        <header className="card__header">
          <div>
            <h2>Directorio de clientes</h2>
            <p>{number(total)} clientes registrados</p>
          </div>
        </header>

        {loading ? (
          <Loading label="Cargando clientes…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => load()} />
        ) : items.length === 0 ? (
          <Empty
            icon="clients"
            title={search ? "Sin coincidencias" : "Sin clientes"}
            text={search ? "Prueba con otro nombre, NIT o celular." : "Registra el primer cliente para agilizar la facturación."}
            action={
              !search && (
                <button className="btn btn--primary btn--sm" onClick={() => setFormOpen(true)}>
                  <Icon name="plus" size={15} /> Nuevo cliente
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>NIT</th>
                  <th>Contacto</th>
                  <th>Ciudad</th>
                  <th>Registro</th>
                  <th className="ta-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((client) => (
                  <tr key={client.idCliente}>
                    <td>
                      <strong>{client.razonSocial}</strong>
                      {client.actividad && <span className="cell-sub">{client.actividad}</span>}
                    </td>
                    <td className="mono">{client.nit}</td>
                    <td>
                      <span>{client.celular || client.telefono || "—"}</span>
                      {client.email && <span className="cell-sub">{client.email}</span>}
                    </td>
                    <td>{client.ciudad || "—"}</td>
                    <td>{client.registro ? dateShort(client.registro) : "—"}</td>
                    <td className="ta-right">
                      <button
                        className="icon-btn"
                        onClick={() => {
                          setEditing(client);
                          setFormOpen(true);
                        }}
                        aria-label={`Editar ${client.razonSocial}`}
                      >
                        <Icon name="edit" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <ClienteModal
          cliente={editing}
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

function ClienteModal({
  cliente,
  onClose,
  onSaved,
}: {
  cliente: Cliente | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState({
    razonSocial: cliente?.razonSocial || "",
    nit: cliente?.nit || "",
    actividad: cliente?.actividad || "",
    contacto: cliente?.contacto || "",
    telefono: cliente?.telefono || "",
    email: cliente?.email || "",
    celular: cliente?.celular || "",
    direccion: cliente?.direccion || "",
    ciudad: cliente?.ciudad || "Santa Cruz",
  });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...form,
        nit: form.nit.trim() || undefined,
        actividad: form.actividad || null,
        contacto: form.contacto || null,
        telefono: form.telefono || null,
        email: form.email || null,
        celular: form.celular || null,
        direccion: form.direccion || null,
        ciudad: form.ciudad || null,
      };
      if (cliente) {
        await api(`/clientes/${cliente.idCliente}`, { method: "PATCH", body });
        notify("Cliente actualizado");
      } else {
        await api("/clientes", { method: "POST", body });
        notify("Cliente creado");
      }
      onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo guardar el cliente", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={cliente ? "Editar cliente" : "Nuevo cliente"}
      subtitle="Datos para facturación y contacto"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button className="btn btn--primary" type="submit" form="cliente-form" disabled={saving}>
            {saving ? "Guardando…" : cliente ? "Guardar cambios" : "Crear cliente"}
          </button>
        </>
      }
    >
      <form className="form-grid" id="cliente-form" onSubmit={submit}>
        <label className="field field--full">
          <span>Razón social / nombre</span>
          <input value={form.razonSocial} onChange={(event) => set("razonSocial", event.target.value)} required maxLength={255} />
        </label>
        <label className="field">
          <span>NIT / CI</span>
          <input value={form.nit} onChange={(event) => set("nit", event.target.value)} maxLength={15} placeholder="Opcional" />
        </label>
        <label className="field">
          <span>Actividad</span>
          <input value={form.actividad} onChange={(event) => set("actividad", event.target.value)} maxLength={255} placeholder="Comercio, particular…" />
        </label>
        <label className="field">
          <span>Persona de contacto</span>
          <input value={form.contacto} onChange={(event) => set("contacto", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Celular</span>
          <input value={form.celular} onChange={(event) => set("celular", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Teléfono</span>
          <input value={form.telefono} onChange={(event) => set("telefono", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={(event) => set("email", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Ciudad</span>
          <input value={form.ciudad} onChange={(event) => set("ciudad", event.target.value)} maxLength={45} />
        </label>
        <label className="field">
          <span>Dirección</span>
          <input value={form.direccion} onChange={(event) => set("direccion", event.target.value)} maxLength={45} />
        </label>
      </form>
    </Modal>
  );
}

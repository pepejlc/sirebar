import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { dateShort, number, todayISO } from "../lib/format";
import type { Mesa, Reserva, Sala } from "../types";

const ESTADOS: Record<number, { label: string; tone: string }> = {
  0: { label: "Cancelada", tone: "pill--muted" },
  1: { label: "Confirmada", tone: "pill--ok" },
  2: { label: "Finalizada", tone: "pill--soft" },
};

export default function Reservas() {
  const [items, setItems] = useState<Reserva[]>([]);
  const [mesas, setMesas] = useState<(Mesa & { sala: string })[]>([]);
  const [desde, setDesde] = useState(todayISO());
  const [hasta, setHasta] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 21);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  const [estado, setEstado] = useState("activas");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reserva | null>(null);
  const { notify } = useToast();

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const params = new URLSearchParams({ desde, hasta, estado });
      const data = await api<{ items: Reserva[] }>(`/reservas?${params.toString()}`);
      setItems(data.items);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Error al cargar reservas");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [desde, hasta, estado]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const data = await api<{ salas: Sala[] }>("/salas");
        setMesas(
          data.salas.flatMap((sala) =>
            sala.mesas.map((mesa) => ({ ...mesa, sala: sala.nombre }))
          )
        );
      } catch {
        setMesas([]);
      }
    })();
  }, []);

  async function cancelar(reserva: Reserva) {
    if (!window.confirm(`¿Cancelar la reserva de ${reserva.grupo || reserva.mesa || "esta mesa"}?`)) return;
    try {
      await api(`/reservas/${reserva.idReserva}`, { method: "PATCH", body: { estado: 0 } });
      notify("Reserva cancelada");
      await load(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo cancelar la reserva", "error");
    }
  }

  async function reactivar(reserva: Reserva) {
    try {
      await api(`/reservas/${reserva.idReserva}`, { method: "PATCH", body: { estado: 1 } });
      notify("Reserva reactivada");
      await load(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo reactivar la reserva", "error");
    }
  }

  async function eliminar(reserva: Reserva) {
    if (!window.confirm("¿Eliminar esta reserva definitivamente?")) return;
    try {
      await api(`/reservas/${reserva.idReserva}`, { method: "DELETE" });
      notify("Reserva eliminada");
      await load(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo eliminar la reserva", "error");
    }
  }

  const activas = items.filter((item) => item.estado === 1);

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="toolbar__group">
          <label className="field field--inline">
            <span>Desde</span>
            <input type="date" value={desde} onChange={(event) => setDesde(event.target.value)} />
          </label>
          <label className="field field--inline">
            <span>Hasta</span>
            <input type="date" value={hasta} onChange={(event) => setHasta(event.target.value)} />
          </label>
          <select value={estado} onChange={(event) => setEstado(event.target.value)} aria-label="Estado">
            <option value="activas">Activas</option>
            <option value="finalizadas">Finalizadas</option>
            <option value="canceladas">Canceladas</option>
            <option value="todas">Todas</option>
          </select>
        </div>
        <button
          className="btn btn--primary btn--sm"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Icon name="plus" size={16} /> Nueva reserva
        </button>
      </section>

      <section className="card">
        <header className="card__header">
          <div>
            <h2>Reservas del período</h2>
            <p>
              {number(activas.length)} activas de {number(items.length)} en el rango seleccionado
            </p>
          </div>
        </header>

        {loading ? (
          <Loading label="Cargando reservas…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => load()} />
        ) : items.length === 0 ? (
          <Empty
            icon="calendar"
            title="Sin reservas"
            text="No hay reservas para las fechas seleccionadas."
            action={
              <button className="btn btn--primary btn--sm" onClick={() => setFormOpen(true)}>
                <Icon name="plus" size={15} /> Nueva reserva
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Hora</th>
                  <th>Mesa</th>
                  <th>Personas</th>
                  <th>Grupo / contacto</th>
                  <th>Estado</th>
                  <th className="ta-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((reserva) => (
                  <tr key={reserva.idReserva} className={reserva.estado === 0 ? "is-muted" : ""}>
                    <td>
                      <strong>{dateShort(reserva.due)}</strong>
                      {reserva.sala && <span className="cell-sub">{reserva.sala}</span>}
                    </td>
                    <td className="mono">{reserva.hora}</td>
                    <td>{reserva.mesa || "—"}</td>
                    <td>{reserva.numPersonas}</td>
                    <td>
                      <strong>{reserva.grupo || "Sin nombre"}</strong>
                      <span className="cell-sub">
                        {[reserva.celular, reserva.hotel].filter(Boolean).join(" · ") || "—"}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${ESTADOS[reserva.estado]?.tone || "pill--soft"}`}>
                        {ESTADOS[reserva.estado]?.label || "—"}
                      </span>
                    </td>
                    <td className="ta-right">
                      <div className="row-actions">
                        <button
                          className="icon-btn"
                          onClick={() => {
                            setEditing(reserva);
                            setFormOpen(true);
                          }}
                          aria-label="Editar reserva"
                        >
                          <Icon name="edit" size={15} />
                        </button>
                        {reserva.estado === 1 ? (
                          <button className="icon-btn icon-btn--danger" onClick={() => cancelar(reserva)} aria-label="Cancelar reserva">
                            <Icon name="close" size={15} />
                          </button>
                        ) : reserva.estado === 0 ? (
                          <button className="icon-btn" onClick={() => reactivar(reserva)} aria-label="Reactivar reserva">
                            <Icon name="refresh" size={15} />
                          </button>
                        ) : null}
                        <button className="icon-btn icon-btn--danger" onClick={() => eliminar(reserva)} aria-label="Eliminar reserva">
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <ReservaModal
          reserva={editing}
          mesas={mesas}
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

function ReservaModal({
  reserva,
  mesas,
  onClose,
  onSaved,
}: {
  reserva: Reserva | null;
  mesas: (Mesa & { sala: string })[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState({
    idMesa: reserva?.idMesa || mesas[0]?.idMesa || 0,
    due: reserva?.due?.slice(0, 10) || todayISO(),
    hora: reserva?.hora || "20:00",
    numPersonas: reserva?.numPersonas || 2,
    grupo: reserva?.grupo || "",
    hotel: reserva?.hotel || "",
    guia: reserva?.guia || "",
    celular: reserva?.celular || "",
  });
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.idMesa) {
      notify("Selecciona una mesa", "error");
      return;
    }
    setSaving(true);
    try {
      const body = {
        idMesa: Number(form.idMesa),
        due: form.due,
        hora: form.hora,
        numPersonas: Number(form.numPersonas),
        grupo: form.grupo || null,
        hotel: form.hotel || null,
        guia: form.guia || null,
        celular: form.celular || null,
      };
      if (reserva) {
        await api(`/reservas/${reserva.idReserva}`, { method: "PATCH", body });
        notify("Reserva actualizada");
      } else {
        await api("/reservas", { method: "POST", body });
        notify("Reserva creada");
      }
      onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo guardar la reserva", "error");
    } finally {
      setSaving(false);
    }
  }

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <Modal
      title={reserva ? "Editar reserva" : "Nueva reserva"}
      subtitle="Disponibilidad y datos del grupo"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button className="btn btn--primary" type="submit" form="reserva-form" disabled={saving}>
            {saving ? "Guardando…" : reserva ? "Guardar cambios" : "Crear reserva"}
          </button>
        </>
      }
    >
      <form className="form-grid" id="reserva-form" onSubmit={submit}>
        <label className="field">
          <span>Mesa</span>
          <select value={form.idMesa} onChange={(event) => set("idMesa", Number(event.target.value))} required>
            {mesas.map((mesa) => (
              <option key={mesa.idMesa} value={mesa.idMesa}>
                {mesa.nombre} · {mesa.sala}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Personas</span>
          <input
            type="number"
            min={1}
            max={99}
            value={form.numPersonas}
            onChange={(event) => set("numPersonas", Number(event.target.value))}
            required
          />
        </label>
        <label className="field">
          <span>Fecha</span>
          <input type="date" value={form.due} onChange={(event) => set("due", event.target.value)} required />
        </label>
        <label className="field">
          <span>Hora</span>
          <input type="time" value={form.hora} onChange={(event) => set("hora", event.target.value)} required />
        </label>
        <label className="field">
          <span>Grupo / nombre</span>
          <input value={form.grupo} onChange={(event) => set("grupo", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Celular</span>
          <input value={form.celular} onChange={(event) => set("celular", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Hotel (opcional)</span>
          <input value={form.hotel} onChange={(event) => set("hotel", event.target.value)} maxLength={255} />
        </label>
        <label className="field">
          <span>Guía (opcional)</span>
          <input value={form.guia} onChange={(event) => set("guia", event.target.value)} maxLength={255} />
        </label>
      </form>
    </Modal>
  );
}

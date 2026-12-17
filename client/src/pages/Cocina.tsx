import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { elapsed, number, timeOnly } from "../lib/format";
import type { Pedido } from "../types";

const COLUMNS: { estado: Pedido["estado"]; title: string; action: string; next?: Pedido["estado"] }[] = [
  { estado: "pendiente", title: "Por preparar", action: "Empezar", next: "preparando" },
  { estado: "preparando", title: "En preparación", action: "Marcar listo", next: "listo" },
  { estado: "listo", title: "Listos para servir", action: "Entregar", next: "entregado" },
];

export default function Cocina() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date>(new Date());
  const { notify } = useToast();

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const data = await api<{ pedidos: Pedido[] }>("/cocina");
      setPedidos(data.pedidos);
      setUpdatedAt(new Date());
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Error al cargar la cocina");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  const grouped = useMemo(() => {
    const map: Record<string, Pedido[]> = { pendiente: [], preparando: [], listo: [] };
    for (const pedido of pedidos) {
      if (map[pedido.estado]) map[pedido.estado].push(pedido);
    }
    return map;
  }, [pedidos]);

  const totalItems = pedidos.reduce(
    (sum, pedido) => sum + pedido.items.reduce((acc, item) => acc + item.cantidad, 0),
    0
  );

  async function advance(pedido: Pedido, next?: Pedido["estado"]) {
    if (!next) return;
    setBusy(pedido.idPedido);
    try {
      await api(`/cocina/${pedido.idPedido}/estado`, { method: "PATCH", body: { estado: next } });
      await load(true);
      if (next === "entregado") notify(`Comanda #${pedido.numero} entregada`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo actualizar la comanda", "error");
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <Loading label="Conectando con cocina…" />;
  if (error) return <ErrorBox message={error} onRetry={() => load()} />;

  return (
    <div className="stack">
      <section className="toolbar">
        <div className="kitchen-summary">
          <span className="pill pill--warn">
            <Icon name="clock" size={14} /> {pedidos.length} comandas activas
          </span>
          <span className="pill pill--soft">{number(totalItems)} platos pendientes</span>
          <span className="toolbar__muted">Actualizado {timeOnly(updatedAt.toISOString())}</span>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => load()} title="Actualizar comandas">
          <Icon name="refresh" size={15} /> Actualizar
        </button>
      </section>

      {pedidos.length === 0 ? (
        <Empty
          icon="kitchen"
          title="Cocina al día"
          text="No hay comandas pendientes. Los nuevos pedidos aparecerán aquí automáticamente."
        />
      ) : (
        <div className="kanban">
          {COLUMNS.map((column) => (
            <section className="kanban__col" key={column.estado}>
              <header className="kanban__header">
                <h2>{column.title}</h2>
                <span className={`kanban__count kanban__count--${column.estado}`}>
                  {grouped[column.estado].length}
                </span>
              </header>

              <div className="kanban__cards">
                {grouped[column.estado].length === 0 && (
                  <p className="kanban__empty">Sin comandas en esta etapa.</p>
                )}
                {grouped[column.estado].map((pedido) => {
                  const late = pedido.minutos >= 15 && column.estado !== "listo";
                  return (
                    <article className={`comanda${late ? " comanda--late" : ""}`} key={pedido.idPedido}>
                      <header className="comanda__header">
                        <div>
                          <span className="comanda__number">#{String(pedido.numero).padStart(3, "0")}</span>
                          <strong>{pedido.mesa || "Mostrador"}</strong>
                        </div>
                        <span className={`comanda__time${late ? " is-late" : ""}`}>
                          <Icon name="clock" size={13} /> {elapsed(pedido.minutos)}
                        </span>
                      </header>

                      <ul className="comanda__items">
                        {pedido.items.map((item) => (
                          <li key={item.id}>
                            <span className="comanda__qty">{item.cantidad}×</span>
                            <span className="comanda__item">
                              <strong>{item.nombre}</strong>
                              {item.categoria && <small>{item.categoria}</small>}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <footer className="comanda__footer">
                        <span className="comanda__meta">
                          {pedido.mesero || "—"} · {timeOnly(pedido.fecha)}
                        </span>
                        <button
                          className={`btn btn--sm ${column.estado === "listo" ? "btn--primary" : "btn--ghost"}`}
                          onClick={() => advance(pedido, column.next)}
                          disabled={busy === pedido.idPedido}
                        >
                          {busy === pedido.idPedido ? "Guardando…" : column.action}
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

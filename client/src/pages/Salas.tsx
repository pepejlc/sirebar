import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { money, number, timeOnly } from "../lib/format";
import type { Mesa, Sala } from "../types";

export default function Salas() {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [active, setActive] = useState<number | "todas">("todas");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState<number | null>(null);
  const navigate = useNavigate();
  const { notify } = useToast();

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const data = await api<{ salas: Sala[] }>("/salas");
      setSalas(data.salas);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Error al cargar el salón");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 30000);
    return () => window.clearInterval(timer);
  }, [load]);

  const mesas = useMemo(() => salas.flatMap((sala) => sala.mesas), [salas]);
  const occupied = mesas.filter((mesa) => mesa.ocupado);
  const comandas = mesas.reduce((sum, mesa) => sum + mesa.comandas, 0);
  const abierto = occupied.reduce((sum, mesa) => sum + mesa.total, 0);
  const visibles = active === "todas" ? salas : salas.filter((sala) => sala.idSala === active);

  async function openTable(mesa: Mesa) {
    setOpening(mesa.idMesa);
    try {
      const result = await api<{ idVenta: number; existing: boolean }>("/ventas", {
        method: "POST",
        body: { idMesa: mesa.idMesa },
      });
      navigate(`/venta/${result.idVenta}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo abrir la mesa", "error");
    } finally {
      setOpening(null);
    }
  }

  async function openCounter() {
    setOpening(-1);
    try {
      const result = await api<{ idVenta: number }>("/ventas", { method: "POST", body: {} });
      navigate(`/venta/${result.idVenta}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo abrir la venta", "error");
    } finally {
      setOpening(null);
    }
  }

  if (loading) return <Loading label="Cargando el salón…" />;
  if (error) return <ErrorBox message={error} onRetry={() => load()} />;

  return (
    <div className="stack">
      <section className="mini-grid">
        <article className="mini-stat">
          <span>Mesas ocupadas</span>
          <strong>
            {occupied.length}
            <small> / {mesas.length}</small>
          </strong>
        </article>
        <article className="mini-stat">
          <span>Consumo abierto</span>
          <strong>{money(abierto)}</strong>
        </article>
        <article className="mini-stat">
          <span>Comandas activas</span>
          <strong>{number(comandas)}</strong>
        </article>
        <article className="mini-stat mini-stat--action">
          <span>Venta rápida</span>
          <button className="btn btn--primary btn--sm" onClick={openCounter} disabled={opening === -1}>
            <Icon name="plus" size={15} /> Mostrador
          </button>
        </article>
      </section>

      <section className="toolbar">
        <div className="chips" role="tablist" aria-label="Salas">
          <button
            className={`chip${active === "todas" ? " is-active" : ""}`}
            onClick={() => setActive("todas")}
            role="tab"
            aria-selected={active === "todas"}
          >
            Todas
          </button>
          {salas.map((sala) => (
            <button
              key={sala.idSala}
              className={`chip${active === sala.idSala ? " is-active" : ""}`}
              onClick={() => setActive(sala.idSala)}
              role="tab"
              aria-selected={active === sala.idSala}
            >
              {sala.nombre}
            </button>
          ))}
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => load()} title="Actualizar salón">
          <Icon name="refresh" size={15} /> Actualizar
        </button>
      </section>

      {visibles.every((sala) => sala.mesas.length === 0) ? (
        <Empty
          icon="tables"
          title="No hay mesas configuradas"
          text="Agrega salas y mesas en la base de datos para comenzar a operar."
        />
      ) : (
        visibles.map((sala) => (
          <section className="sala" key={sala.idSala}>
            <header className="sala__header">
              <h2>{sala.nombre}</h2>
              <span>
                {sala.mesas.filter((mesa) => mesa.ocupado).length} ocupadas · {sala.mesas.length} mesas
              </span>
            </header>
            <div className="mesas-grid">
              {sala.mesas.map((mesa) => (
                <button
                  key={mesa.idMesa}
                  className={`mesa${mesa.ocupado ? " is-busy" : ""}`}
                  onClick={() => openTable(mesa)}
                  disabled={opening === mesa.idMesa}
                >
                  <div className="mesa__top">
                    <span className="mesa__name">{mesa.nombre}</span>
                    <span className={`mesa__tag${mesa.ocupado ? " mesa__tag--busy" : ""}`}>
                      {mesa.ocupado ? "Ocupada" : "Libre"}
                    </span>
                  </div>

                  {mesa.ocupado ? (
                    <>
                      <div className="mesa__body">
                        <strong className="mesa__total">{money(mesa.total)}</strong>
                        <span className="mesa__meta">
                          {mesa.items} productos · desde {timeOnly(mesa.apertura)}
                        </span>
                        {mesa.mesero && <span className="mesa__waiter">{mesa.mesero}</span>}
                      </div>
                      <div className="mesa__foot">
                        {mesa.comandas > 0 ? (
                          <span className="pill pill--warn">
                            <Icon name="kitchen" size={13} /> {mesa.comandas} comanda
                            {mesa.comandas > 1 ? "s" : ""}
                          </span>
                        ) : (
                          <span className="pill pill--soft">Sin comandas activas</span>
                        )}
                        <span className="mesa__open">
                          Abrir <Icon name="arrow" size={14} />
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mesa__body mesa__body--free">
                        <span className="mesa__cta">Toca para abrir la cuenta</span>
                      </div>
                      <div className="mesa__foot">
                        <span className="pill pill--soft">Disponible</span>
                        <span className="mesa__open">
                          Nueva venta <Icon name="arrow" size={14} />
                        </span>
                      </div>
                    </>
                  )}
                </button>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

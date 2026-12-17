import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { dateTime, money, number, timeOnly } from "../lib/format";
import type { CajaActual } from "../types";

interface HistorialItem {
  idCajaChica: number;
  fechaApertura: string;
  fechaCierre: string | null;
  montoApertura: number;
  montoSistema: number;
  declarado: number;
  status: number;
  caja: string;
  responsable: string;
  diferencia: number;
}

export default function Caja() {
  const [actual, setActual] = useState<CajaActual | null>(null);
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { notify } = useToast();

  const [apertura, setApertura] = useState(300);
  const [movKind, setMovKind] = useState<"ingreso" | "gasto">("ingreso");
  const [movMonto, setMovMonto] = useState("");
  const [movDescripcion, setMovDescripcion] = useState("");
  const [movTipo, setMovTipo] = useState("Insumos");
  const [declarado, setDeclarado] = useState("");
  const [observacion, setObservacion] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [cash, history] = await Promise.all([
        api<CajaActual>("/caja/actual"),
        api<{ items: HistorialItem[] }>("/caja/historial"),
      ]);
      setActual(cash);
      setHistorial(history.items);
      if (cash.abierta && cash.resumen) {
        setDeclarado(String(cash.resumen.esperado.toFixed(2)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar la caja");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const diferencia = useMemo(() => {
    if (!actual?.resumen) return 0;
    return Number(declarado || 0) - actual.resumen.esperado;
  }, [declarado, actual]);

  async function abrirCaja() {
    setSaving(true);
    try {
      await api("/caja/abrir", { method: "POST", body: { montoApertura: Number(apertura || 0) } });
      notify("Caja abierta correctamente");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo abrir la caja", "error");
    } finally {
      setSaving(false);
    }
  }

  async function registrarMovimiento() {
    if (!movMonto || !movDescripcion.trim()) {
      notify("Completa el monto y la descripción", "error");
      return;
    }
    setSaving(true);
    try {
      await api(`/caja/${movKind === "ingreso" ? "ingresos" : "gastos"}`, {
        method: "POST",
        body: {
          monto: Number(movMonto),
          descripcion: movDescripcion.trim(),
          ...(movKind === "gasto" ? { tipo: movTipo } : {}),
        },
      });
      notify(movKind === "ingreso" ? "Ingreso registrado" : "Gasto registrado");
      setMovMonto("");
      setMovDescripcion("");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo registrar el movimiento", "error");
    } finally {
      setSaving(false);
    }
  }

  async function cerrarCaja() {
    if (!actual?.resumen) return;
    if (!window.confirm("¿Cerrar la caja del turno? Verifica el efectivo declarado.")) return;
    setSaving(true);
    try {
      const result = await api<{ esperado: number; declarado: number; diferencia: number }>(
        "/caja/cerrar",
        {
          method: "POST",
          body: {
            declarado: Number(declarado || 0),
            observacion: observacion.trim() || null,
          },
        }
      );
      const tone = Math.abs(result.diferencia) < 0.01 ? "success" : "info";
      notify(
        Math.abs(result.diferencia) < 0.01
          ? "Caja cerrada sin diferencias"
          : `Caja cerrada con diferencia de ${money(result.diferencia)}`,
        tone
      );
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo cerrar la caja", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading label="Cargando caja…" />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  return (
    <div className="stack">
      {actual?.abierta && actual.resumen && actual.caja ? (
        <>
          <section className="cash-header card">
            <div className="cash-header__main">
              <span className="cash-header__icon">
                <Icon name="cash" size={22} />
              </span>
              <div>
                <h2>{actual.caja.caja}</h2>
                <p>
                  Abierta {timeOnly(actual.caja.fechaApertura)} · {actual.caja.responsable}
                </p>
              </div>
            </div>
            <div className="cash-header__total">
              <span>Efectivo esperado en caja</span>
              <strong>{money(actual.resumen.esperado)}</strong>
            </div>
          </section>

          <section className="mini-grid mini-grid--4">
            <article className="mini-stat">
              <span>Monto de apertura</span>
              <strong>{money(actual.resumen.montoApertura)}</strong>
            </article>
            <article className="mini-stat">
              <span>Ventas en efectivo</span>
              <strong>{money(actual.resumen.ventasEfectivo)}</strong>
              <small>{number(actual.resumen.ticketsEfectivo)} tickets</small>
            </article>
            <article className="mini-stat">
              <span>Ingresos extra</span>
              <strong className="is-positive">+ {money(actual.resumen.ingresos)}</strong>
            </article>
            <article className="mini-stat">
              <span>Gastos</span>
              <strong className="is-negative">− {money(actual.resumen.gastos)}</strong>
            </article>
          </section>

          <section className="grid-2 grid-2--wide">
            <article className="card">
              <header className="card__header">
                <div>
                  <h2>Movimientos del turno</h2>
                  <p>Ingresos y gastos desde la apertura</p>
                </div>
                <span className="pill pill--soft">{actual.resumen.movimientos.length} movimientos</span>
              </header>
              {actual.resumen.movimientos.length === 0 ? (
                <Empty icon="wallet" title="Sin movimientos" text="Registra ingresos o gastos del turno." />
              ) : (
                <div className="table-wrap">
                  <table className="table table--compact">
                    <thead>
                      <tr>
                        <th>Hora</th>
                        <th>Detalle</th>
                        <th>Tipo</th>
                        <th className="ta-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {actual.resumen.movimientos.map((mov) => (
                        <tr key={`${mov.clase}-${mov.id}`}>
                          <td className="mono">{timeOnly(mov.fecha)}</td>
                          <td>{mov.descripcion}</td>
                          <td>
                            <span className={`pill ${mov.clase === "ingreso" ? "pill--ok" : "pill--soft"}`}>
                              {mov.clase === "ingreso" ? "Ingreso" : mov.tipo || "Gasto"}
                            </span>
                          </td>
                          <td className={`ta-right mono ${mov.clase === "ingreso" ? "is-positive" : "is-negative"}`}>
                            {mov.clase === "ingreso" ? "+" : "−"} {money(mov.monto)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <div className="stack">
              <article className="card">
                <header className="card__header">
                  <div>
                    <h2>Registrar movimiento</h2>
                    <p>Ingreso de efectivo o gasto del turno</p>
                  </div>
                </header>

                <div className="segmented" role="tablist" aria-label="Tipo de movimiento">
                  <button
                    className={movKind === "ingreso" ? "is-active" : ""}
                    onClick={() => setMovKind("ingreso")}
                    role="tab"
                    aria-selected={movKind === "ingreso"}
                  >
                    Ingreso
                  </button>
                  <button
                    className={movKind === "gasto" ? "is-active" : ""}
                    onClick={() => setMovKind("gasto")}
                    role="tab"
                    aria-selected={movKind === "gasto"}
                  >
                    Gasto
                  </button>
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>Monto (Bs)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={movMonto}
                      onChange={(event) => setMovMonto(event.target.value)}
                      placeholder="0.00"
                    />
                  </label>
                  {movKind === "gasto" && (
                    <label className="field">
                      <span>Categoría</span>
                      <select value={movTipo} onChange={(event) => setMovTipo(event.target.value)}>
                        <option>Insumos</option>
                        <option>Limpieza</option>
                        <option>Mantenimiento</option>
                        <option>Personal</option>
                        <option>Servicios</option>
                        <option>Otros</option>
                      </select>
                    </label>
                  )}
                  <label className="field field--full">
                    <span>Descripción</span>
                    <input
                      value={movDescripcion}
                      onChange={(event) => setMovDescripcion(event.target.value)}
                      placeholder={movKind === "ingreso" ? "Fondo adicional, cobro pendiente…" : "Compra de hielo, insumos…"}
                      maxLength={255}
                    />
                  </label>
                </div>
                <button className="btn btn--primary btn--block" onClick={registrarMovimiento} disabled={saving}>
                  <Icon name="plus" size={16} />
                  {movKind === "ingreso" ? "Registrar ingreso" : "Registrar gasto"}
                </button>
              </article>

              <article className="card card--close">
                <header className="card__header">
                  <div>
                    <h2>Cierre de caja</h2>
                    <p>Declara el efectivo contado al final del turno</p>
                  </div>
                  <span className={`delta ${Math.abs(diferencia) < 0.01 ? "delta--up" : "delta--down"}`}>
                    {diferencia >= 0 ? "+" : ""}
                    {money(diferencia)}
                  </span>
                </header>
                <div className="form-grid">
                  <label className="field">
                    <span>Efectivo declarado (Bs)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={declarado}
                      onChange={(event) => setDeclarado(event.target.value)}
                    />
                  </label>
                  <div className="close-summary">
                    <div>
                      <span>Esperado</span>
                      <strong>{money(actual.resumen.esperado)}</strong>
                    </div>
                    <div>
                      <span>Diferencia</span>
                      <strong className={diferencia < 0 ? "is-negative" : "is-positive"}>{money(diferencia)}</strong>
                    </div>
                  </div>
                  <label className="field field--full">
                    <span>Observación (opcional)</span>
                    <textarea
                      rows={2}
                      value={observacion}
                      onChange={(event) => setObservacion(event.target.value)}
                      placeholder="Novedades del turno, faltantes, etc."
                    />
                  </label>
                </div>
                <button className="btn btn--danger btn--block" onClick={cerrarCaja} disabled={saving}>
                  <Icon name="lock" size={16} /> Cerrar caja del turno
                </button>
              </article>
            </div>
          </section>
        </>
      ) : (
        <section className="cash-open">
          <div className="cash-open__panel">
            <span className="cash-open__icon">
              <Icon name="cash" size={26} />
            </span>
            <p className="eyebrow">Caja cerrada</p>
            <h2>Abre la caja para iniciar el turno</h2>
            <p>Indica el efectivo inicial con el que comienza la caja. Podrás registrar ingresos y gastos durante el día.</p>
            <label className="field">
              <span>Monto de apertura (Bs)</span>
              <input
                type="number"
                min={0}
                step="0.5"
                value={apertura}
                onChange={(event) => setApertura(Number(event.target.value))}
              />
            </label>
            <button className="btn btn--primary btn--lg btn--block" onClick={abrirCaja} disabled={saving}>
              <Icon name="check" size={17} /> Abrir caja
            </button>
          </div>
        </section>
      )}

      <section className="card">
        <header className="card__header">
          <div>
            <h2>Historial de cajas</h2>
            <p>Últimos 30 cierres registrados</p>
          </div>
        </header>
        {historial.length === 0 ? (
          <Empty icon="cash" title="Sin historial" text="Los cierres de caja aparecerán aquí." />
        ) : (
          <div className="table-wrap">
            <table className="table table--compact">
              <thead>
                <tr>
                  <th>Apertura</th>
                  <th>Responsable</th>
                  <th>Cierre</th>
                  <th className="ta-right">Apertura</th>
                  <th className="ta-right">Sistema</th>
                  <th className="ta-right">Declarado</th>
                  <th className="ta-right">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((item) => (
                  <tr key={item.idCajaChica}>
                    <td>{dateTime(item.fechaApertura)}</td>
                    <td>{item.responsable}</td>
                    <td>{item.fechaCierre ? dateTime(item.fechaCierre) : <span className="pill pill--live">Abierta</span>}</td>
                    <td className="ta-right mono">{money(item.montoApertura)}</td>
                    <td className="ta-right mono">{money(item.montoSistema)}</td>
                    <td className="ta-right mono">{money(item.declarado)}</td>
                    <td className={`ta-right mono ${Math.abs(item.diferencia) < 0.01 ? "" : item.diferencia > 0 ? "is-positive" : "is-negative"}`}>
                      {money(item.diferencia)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

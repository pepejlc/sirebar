import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Empty, ErrorBox, Loading } from "../components/States";
import { dateShort, daysAgoISO, money, number, paymentLabel, todayISO } from "../lib/format";
import type { ReportesData } from "../types";

const PRESETS = [
  { label: "Hoy", days: 0 },
  { label: "7 días", days: 6 },
  { label: "30 días", days: 29 },
];

export default function Reportes() {
  const [desde, setDesde] = useState(daysAgoISO(6));
  const [hasta, setHasta] = useState(todayISO());
  const [data, setData] = useState<ReportesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ desde, hasta });
      setData(await api<ReportesData>(`/reportes?${params.toString()}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar reportes");
    } finally {
      setLoading(false);
    }
  }, [desde, hasta]);

  useEffect(() => {
    void load();
  }, [load]);

  function preset(days: number) {
    setDesde(daysAgoISO(days));
    setHasta(todayISO());
  }

  const resumen = data?.resumen;
  const maxDia = Math.max(...(data?.porDia.map((day) => day.total) || [1]), 1);
  const metodosTotal = data?.porMetodo.reduce((sum, method) => sum + method.total, 0) || 0;
  const maxHora = Math.max(...(data?.porHora.map((hour) => hour.total) || [1]), 1);
  const maxCategoria = Math.max(...(data?.porCategoria.map((cat) => cat.total) || [1]), 1);

  return (
    <div className="stack">
      <section className="toolbar report-toolbar">
        <div className="toolbar__group">
          {PRESETS.map((item) => (
            <button
              key={item.label}
              className={`chip${desde === daysAgoISO(item.days) && hasta === todayISO() ? " is-active" : ""}`}
              onClick={() => preset(item.days)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="toolbar__group">
          <label className="field field--inline">
            <span>Desde</span>
            <input type="date" value={desde} max={hasta} onChange={(event) => setDesde(event.target.value)} />
          </label>
          <label className="field field--inline">
            <span>Hasta</span>
            <input type="date" value={hasta} min={desde} onChange={(event) => setHasta(event.target.value)} />
          </label>
          <button className="btn btn--ghost btn--sm" onClick={() => window.print()}>
            <Icon name="print" size={15} /> Imprimir
          </button>
        </div>
      </section>

      {loading && !data ? (
        <Loading label="Calculando reportes…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : !data || !resumen ? null : (
        <>
          <section className="kpi-grid">
            <article className="kpi kpi--feature">
              <div className="kpi__top">
                <span className="kpi__label">Ventas del período</span>
                <span className="kpi__icon">
                  <Icon name="wallet" size={19} />
                </span>
              </div>
              <strong className="kpi__value">{money(resumen.total)}</strong>
              <div className="kpi__bottom">
                <span className="kpi__caption">{number(resumen.tickets)} tickets cerrados</span>
              </div>
            </article>
            <article className="kpi">
              <div className="kpi__top">
                <span className="kpi__label">Ticket promedio</span>
                <span className="kpi__icon">
                  <Icon name="card" size={19} />
                </span>
              </div>
              <strong className="kpi__value">{money(resumen.ticketPromedio)}</strong>
              <div className="kpi__bottom">
                <span className="kpi__caption">{number(resumen.productos)} productos vendidos</span>
              </div>
            </article>
            <article className="kpi">
              <div className="kpi__top">
                <span className="kpi__label">Propinas</span>
                <span className="kpi__icon">
                  <Icon name="receipt" size={19} />
                </span>
              </div>
              <strong className="kpi__value">{money(resumen.propinas)}</strong>
              <div className="kpi__bottom">
                <span className="kpi__caption">Descuentos: {money(resumen.descuentos)}</span>
              </div>
            </article>
            <article className="kpi">
              <div className="kpi__top">
                <span className="kpi__label">Balance operativo</span>
                <span className="kpi__icon">
                  <Icon name="chart" size={19} />
                </span>
              </div>
              <strong className="kpi__value">{money(resumen.total - resumen.gastos)}</strong>
              <div className="kpi__bottom">
                <span className="kpi__caption">
                  Gastos {money(resumen.gastos)} · Ingresos {money(resumen.ingresos)}
                </span>
              </div>
            </article>
          </section>

          <section className="card">
            <header className="card__header">
              <div>
                <h2>Evolución diaria</h2>
                <p>
                  {dateShort(desde)} — {dateShort(hasta)} · {number(data.porDia.length)} días
                </p>
              </div>
              <span className="pill pill--soft">Máximo: {money(maxDia)}</span>
            </header>
            <div className="bar-chart" role="img" aria-label="Ventas por día">
              {data.porDia.map((day, index) => (
                <div className="bar-chart__col" key={day.fecha} title={`${dateShort(day.fecha)} · ${money(day.total)}`}>
                  <div className="bar-chart__track">
                    <div
                      className="bar-chart__bar"
                      style={{ height: `${Math.max(2, (day.total / maxDia) * 100)}%` }}
                    />
                  </div>
                  {(index === 0 || index === data.porDia.length - 1 || index % Math.ceil(data.porDia.length / 8) === 0) && (
                    <span className="bar-chart__label">{dateShort(day.fecha)}</span>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="grid-2">
            <article className="card">
              <header className="card__header">
                <div>
                  <h2>Métodos de pago</h2>
                  <p>Distribución del período</p>
                </div>
              </header>
              {data.porMetodo.length === 0 ? (
                <Empty icon="card" title="Sin pagos registrados" />
              ) : (
                <ul className="meter-list">
                  {data.porMetodo.map((method) => {
                    const share = metodosTotal > 0 ? (method.total / metodosTotal) * 100 : 0;
                    return (
                      <li key={method.tipo}>
                        <div className="meter-list__row">
                          <span className={`pay-dot pay-dot--${method.tipo}`} />
                          <strong>{paymentLabel(method.tipo)}</strong>
                          <span className="meter-list__value">{money(method.total)}</span>
                        </div>
                        <div className="meter">
                          <span style={{ width: `${share}%` }} />
                        </div>
                        <span className="meter-list__meta">
                          {number(method.tickets)} tickets · {share.toFixed(1)}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>

            <article className="card">
              <header className="card__header">
                <div>
                  <h2>Ventas por categoría</h2>
                  <p>Participación en el total</p>
                </div>
              </header>
              {data.porCategoria.length === 0 ? (
                <Empty icon="box" title="Sin ventas en el período" />
              ) : (
                <ul className="meter-list">
                  {data.porCategoria.map((cat) => (
                    <li key={cat.categoria}>
                      <div className="meter-list__row">
                        <strong>{cat.categoria}</strong>
                        <span className="meter-list__value">{money(cat.total)}</span>
                      </div>
                      <div className="meter meter--brand">
                        <span style={{ width: `${(cat.total / maxCategoria) * 100}%` }} />
                      </div>
                      <span className="meter-list__meta">{number(cat.cantidad)} unidades</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </section>

          <section className="grid-2">
            <article className="card">
              <header className="card__header">
                <div>
                  <h2>Top productos</h2>
                  <p>Los más vendidos del período</p>
                </div>
              </header>
              {data.topProductos.length === 0 ? (
                <Empty icon="box" title="Sin productos vendidos" />
              ) : (
                <div className="table-wrap">
                  <table className="table table--compact">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Producto</th>
                        <th className="ta-right">Cantidad</th>
                        <th className="ta-right">Venta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topProductos.map((product, index) => (
                        <tr key={product.idArticulo}>
                          <td className="mono">{String(index + 1).padStart(2, "0")}</td>
                          <td>
                            <strong>{product.nombre}</strong>
                            <span className="cell-sub">{product.categoria}</span>
                          </td>
                          <td className="ta-right mono">{number(product.cantidad)}</td>
                          <td className="ta-right mono">{money(product.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="card">
              <header className="card__header">
                <div>
                  <h2>Rendimiento del equipo</h2>
                  <p>Ventas cerradas por colaborador</p>
                </div>
              </header>
              {data.porTrabajador.length === 0 ? (
                <Empty icon="users" title="Sin ventas registradas" />
              ) : (
                <ul className="ranking ranking--workers">
                  {data.porTrabajador.map((worker, index) => (
                    <li key={worker.idTrabajador}>
                      <span className="ranking__pos">{String(index + 1).padStart(2, "0")}</span>
                      <div className="ranking__info">
                        <strong>{worker.trabajador}</strong>
                        <small>{number(worker.tickets)} tickets</small>
                      </div>
                      <span className="ranking__total">{money(worker.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </section>

          <section className="card">
            <header className="card__header">
              <div>
                <h2>Ventas por hora</h2>
                <p>Identifica tus horas de mayor demanda</p>
              </div>
            </header>
            {data.porHora.length === 0 ? (
              <Empty icon="clock" title="Sin datos por hora" />
            ) : (
              <div className="bar-chart bar-chart--hours" role="img" aria-label="Ventas por hora">
                {data.porHora.map((hour) => (
                  <div className="bar-chart__col" key={hour.hora} title={`${hour.hora}:00 · ${money(hour.total)}`}>
                    <div className="bar-chart__track">
                      <div
                        className="bar-chart__bar"
                        style={{ height: `${Math.max(2, (hour.total / maxHora) * 100)}%` }}
                      />
                    </div>
                    <span className="bar-chart__label">{String(hour.hora).padStart(2, "0")}h</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

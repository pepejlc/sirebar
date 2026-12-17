import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Empty, ErrorBox, Loading } from "../components/States";
import { dateShort, money, number, paymentLabel, timeOnly } from "../lib/format";
import type { DashboardData } from "../types";

const WEEKDAY = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setData(await api<DashboardData>("/dashboard"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar el panel");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error && !data) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Loading label="Preparando el panel…" />;

  const { kpis } = data;
  const delta =
    kpis.ventasAyer > 0 ? ((kpis.ventasHoy - kpis.ventasAyer) / kpis.ventasAyer) * 100 : null;
  const maxWeek = Math.max(...data.ventasSemana.map((day) => day.total), 1);
  const weekTotal = data.ventasSemana.reduce((sum, day) => sum + day.total, 0);
  const metodosTotal = data.metodosPago.reduce((sum, method) => sum + method.total, 0);

  return (
    <div className="stack">
      <section className="kpi-grid">
        <article className="kpi kpi--feature">
          <div className="kpi__top">
            <span className="kpi__label">Ventas de hoy</span>
            <span className="kpi__icon">
              <Icon name="wallet" size={19} />
            </span>
          </div>
          <strong className="kpi__value">{money(kpis.ventasHoy)}</strong>
          <div className="kpi__bottom">
            <span className="kpi__caption">Ayer: {money(kpis.ventasAyer)}</span>
            {delta !== null && (
              <span className={`delta${delta >= 0 ? " delta--up" : " delta--down"}`}>
                {delta >= 0 ? "↑" : "↓"} {Math.abs(delta).toFixed(1)}%
              </span>
            )}
          </div>
        </article>

        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__label">Tickets hoy</span>
            <span className="kpi__icon">
              <Icon name="receipt" size={19} />
            </span>
          </div>
          <strong className="kpi__value">{number(kpis.ticketsHoy)}</strong>
          <div className="kpi__bottom">
            <span className="kpi__caption">{number(kpis.productosHoy)} productos vendidos</span>
          </div>
        </article>

        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__label">Ticket promedio</span>
            <span className="kpi__icon">
              <Icon name="card" size={19} />
            </span>
          </div>
          <strong className="kpi__value">{money(kpis.ticketPromedio)}</strong>
          <div className="kpi__bottom">
            <span className="kpi__caption">Propinas hoy: {money(kpis.propinasHoy)}</span>
          </div>
        </article>

        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__label">Mesas ocupadas</span>
            <span className="kpi__icon">
              <Icon name="tables" size={19} />
            </span>
          </div>
          <strong className="kpi__value">
            {kpis.mesasOcupadas}
            <small> / {kpis.mesasTotal}</small>
          </strong>
          <div className="kpi__bottom">
            <span className="kpi__caption">
              {kpis.mesasTotal > 0
                ? `${Math.round((kpis.mesasOcupadas / kpis.mesasTotal) * 100)}% de ocupación`
                : "Sin mesas registradas"}
            </span>
          </div>
        </article>
      </section>

      <section className="grid-2">
        <article className="card">
          <header className="card__header">
            <div>
              <h2>Ventas de la semana</h2>
              <p>Últimos siete días · {money(weekTotal)} facturados</p>
            </div>
            <Link className="btn btn--ghost btn--sm" to="/reportes">
              Ver reportes <Icon name="arrow" size={15} />
            </Link>
          </header>
          <div className="chart">
            {data.ventasSemana.map((day) => {
              const date = new Date(`${day.fecha}T12:00:00`);
              const height = Math.max(3, (day.total / maxWeek) * 100);
              return (
                <div className="chart__col" key={day.fecha} title={`${dateShort(day.fecha)} · ${money(day.total)}`}>
                  <span className="chart__value">{day.total > 0 ? money(day.total).replace("Bs ", "") : "—"}</span>
                  <div className="chart__track">
                    <div
                      className={`chart__bar${day.fecha === new Date().toISOString().slice(0, 10) ? " is-today" : ""}`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="chart__label">{WEEKDAY[date.getDay()]}</span>
                  <span className="chart__sub">{number(day.ventas)}</span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="card">
          <header className="card__header">
            <div>
              <h2>Métodos de pago</h2>
              <p>Últimos siete días</p>
            </div>
          </header>
          {data.metodosPago.length === 0 ? (
            <Empty icon="card" title="Sin pagos registrados" text="Las ventas de la semana aparecerán aquí." />
          ) : (
            <ul className="meter-list">
              {data.metodosPago.map((method) => {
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
                      {number(method.ventas)} tickets · {share.toFixed(1)}%
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      <section className="grid-2">
        <article className="card">
          <header className="card__header">
            <div>
              <h2>Productos más vendidos</h2>
              <p>Últimos 30 días por unidades</p>
            </div>
          </header>
          {data.topProductos.length === 0 ? (
            <Empty icon="box" title="Aún no hay ventas" text="Cuando registres ventas verás el ranking aquí." />
          ) : (
            <ol className="ranking">
              {data.topProductos.map((product, index) => (
                <li key={product.idArticulo}>
                  <span className="ranking__pos">{String(index + 1).padStart(2, "0")}</span>
                  <div className="ranking__info">
                    <strong>{product.nombre}</strong>
                    <small>{product.categoria}</small>
                  </div>
                  <span className="ranking__qty">{number(product.cantidad)} u.</span>
                  <span className="ranking__total">{money(product.total)}</span>
                </li>
              ))}
            </ol>
          )}
        </article>

        <article className="card">
          <header className="card__header">
            <div>
              <h2>Últimas ventas</h2>
              <p>Movimientos recientes del salón</p>
            </div>
            <Link className="btn btn--ghost btn--sm" to="/salon">
              Ir al salón <Icon name="arrow" size={15} />
            </Link>
          </header>
          {data.ventasRecientes.length === 0 ? (
            <Empty icon="receipt" title="Sin ventas recientes" />
          ) : (
            <div className="table-wrap">
              <table className="table table--compact">
                <thead>
                  <tr>
                    <th>Hora</th>
                    <th>Mesa / cliente</th>
                    <th>Pago</th>
                    <th className="ta-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ventasRecientes.map((sale) => (
                    <tr key={sale.idVenta}>
                      <td className="mono">{timeOnly(sale.fecha)}</td>
                      <td>
                        <strong>{sale.mesa || "Mostrador"}</strong>
                        <span className="cell-sub">{sale.cliente}</span>
                      </td>
                      <td>
                        <span className="pill pill--soft">{paymentLabel(sale.tipo)}</span>
                      </td>
                      <td className="ta-right mono">{money(sale.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>

      <section className="card card--cash">
        <div className="cash-banner__icon">
          <Icon name="cash" size={22} />
        </div>
        <div className="cash-banner__text">
          <h2>{data.caja ? "Caja abierta" : "Caja cerrada"}</h2>
          <p>
            {data.caja
              ? `${data.caja.caja} · apertura ${timeOnly(data.caja.fechaApertura)} · ${money(
                  data.caja.montoApertura
                )} inicial`
              : "Abre la caja para comenzar a registrar movimientos del turno."}
          </p>
        </div>
        <Link className="btn btn--primary" to="/caja">
          {data.caja ? "Ver caja" : "Abrir caja"} <Icon name="arrow" size={16} />
        </Link>
      </section>
    </div>
  );
}

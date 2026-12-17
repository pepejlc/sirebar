import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { dateTime, money, paymentLabel, timeOnly } from "../lib/format";
import type { Cliente, MenuCategoria, MenuProducto, Venta, VentaItem } from "../types";

type PaymentType = "efectivo" | "tarjeta" | "qr" | "credito";

const PAYMENTS: { value: PaymentType; label: string; icon: string }[] = [
  { value: "efectivo", label: "Efectivo", icon: "wallet" },
  { value: "tarjeta", label: "Tarjeta", icon: "card" },
  { value: "qr", label: "QR", icon: "panel" },
  { value: "credito", label: "Crédito", icon: "receipt" },
];

interface PaymentResult {
  idVenta: number;
  total: number;
  cambio: number;
  tipo: string;
}

export default function Venta() {
  const { id } = useParams();
  const idVenta = Number(id);
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [venta, setVenta] = useState<Venta | null>(null);
  const [menu, setMenu] = useState<MenuCategoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<number | "todas">("todas");
  const [payOpen, setPayOpen] = useState(false);
  const [success, setSuccess] = useState<PaymentResult | null>(null);

  const loadSale = useCallback(async () => {
    const data = await api<Venta>(`/ventas/${idVenta}`);
    setVenta(data);
    return data;
  }, [idVenta]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [sale, menuData] = await Promise.all([
          api<Venta>(`/ventas/${idVenta}`),
          api<{ categorias: MenuCategoria[] }>("/productos/menu"),
        ]);
        if (cancelled) return;
        setVenta(sale);
        setMenu(menuData.categorias);
        const first = menuData.categorias[0]?.idCategoria;
        if (first) setActiveCat(first);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "No se pudo cargar la venta");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idVenta]);

  const productos = useMemo(() => {
    const source = activeCat === "todas" ? menu : menu.filter((cat) => cat.idCategoria === activeCat);
    const term = search.trim().toLowerCase();
    return source.flatMap((cat) =>
      cat.productos
        .filter((product) => !term || product.nombre.toLowerCase().includes(term))
        .map((product) => ({ ...product, categoria: cat.nombre }))
    );
  }, [menu, activeCat, search]);


  const pendientes = venta?.items.filter((item) => !item.enviado).length || 0;
  const enviados = venta?.items.filter((item) => item.enviado).length || 0;
  const totalItems = venta?.items.reduce((sum, item) => sum + item.cantidad, 0) || 0;

  async function refreshMenu() {
    try {
      const m = await api<{ categorias: MenuCategoria[] }>("/productos/menu");
      setMenu(m.categorias);
    } catch {
      /* no bloquear la venta si falla el refresco */
    }
  }

  async function addItem(product: MenuProducto) {
    if (!venta || busy) return;
    // restanteHoy ya es el restante GLOBAL del día (incluye lo de esta cuenta).
    if (product.restanteHoy !== null && product.restanteHoy <= 0) {
      notify(`"${product.nombre}" ya no tiene disponibilidad para hoy.`, "error");
      return;
    }
    setBusy(true);
    try {
      const updated = await api<Venta>(`/ventas/${idVenta}/items`, {
        method: "POST",
        body: { idArticulo: product.idArticulo, cantidad: 1 },
      });
      setVenta(updated);
      void refreshMenu();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo agregar el producto", "error");
      // refrescar menú para actualizar restantes reales
      void refreshMenu();
    } finally {
      setBusy(false);
    }
  }

  async function changeQty(item: VentaItem, delta: number) {
    if (!venta || busy || item.enviado) return;
    const cantidad = item.cantidad + delta;
    if (cantidad < 1) {
      await removeItem(item);
      return;
    }
    setBusy(true);
    try {
      const updated = await api<Venta>(`/ventas/${idVenta}/items/${item.id}`, {
        method: "PATCH",
        body: { cantidad },
      });
      setVenta(updated);
      void refreshMenu();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo actualizar la cantidad", "error");
      void refreshMenu();
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item: VentaItem) {
    if (!venta || busy || item.enviado) return;
    setBusy(true);
    try {
      const updated = await api<Venta>(`/ventas/${idVenta}/items/${item.id}`, {
        method: "DELETE",
      });
      setVenta(updated);
      void refreshMenu();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo quitar el producto", "error");
      void refreshMenu();
    } finally {
      setBusy(false);
    }
  }

  async function enviarComanda() {
    if (!venta || busy || pendientes === 0) return;
    setBusy(true);
    try {
      const result = await api<{ numero: number; items: number }>(`/ventas/${idVenta}/comanda`, {
        method: "POST",
      });
      await loadSale();
      notify(`Comanda #${result.numero} enviada a cocina (${result.items} productos)`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo enviar la comanda", "error");
    } finally {
      setBusy(false);
    }
  }

  async function anular() {
    if (!venta) return;
    if (!window.confirm("¿Anular esta venta? Se liberará la mesa y no se podrá recuperar.")) return;
    try {
      await api(`/ventas/${idVenta}/anular`, { method: "POST" });
      notify("Venta anulada");
      navigate("/salon");
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo anular la venta", "error");
    }
  }

  if (loading) return <Loading label="Abriendo la cuenta…" />;
  if (error || !venta) return <ErrorBox message={error || "Venta no encontrada"} onRetry={() => window.location.reload()} />;

  if (success) {
    return (
      <Modal
        title="Venta cobrada"
        subtitle={`Comprobante interno #${String(success.idVenta).padStart(6, "0")}`}
        onClose={() => navigate("/salon")}
      >
        <div className="success">
          <span className="success__icon">
            <Icon name="check" size={30} />
          </span>
          <p className="success__label">Total cobrado</p>
          <strong className="success__total">{money(success.total)}</strong>
          <div className="success__rows">
            <div>
              <span>Método</span>
              <strong>{paymentLabel(success.tipo)}</strong>
            </div>
            {success.cambio > 0 && (
              <div>
                <span>Cambio</span>
                <strong>{money(success.cambio)}</strong>
              </div>
            )}
          </div>
        </div>
        <button className="btn btn--primary btn--block" onClick={() => navigate("/salon")}>
          Volver al salón <Icon name="arrow" size={16} />
        </button>
      </Modal>
    );
  }

  const paid = venta.finalizado;

  return (
    <div className="pos">
      <section className="pos__menu">
        <div className="pos__header">
          <Link className="btn btn--ghost btn--sm" to="/salon">
            <Icon name="back" size={16} /> Salón
          </Link>
          <div className="pos__title">
            <h2>{venta.mesa || "Venta de mostrador"}</h2>
            <span>
              #{String(venta.idVenta).padStart(6, "0")} · {timeOnly(venta.fecha)}
              {venta.sala ? ` · ${venta.sala}` : ""}
            </span>
          </div>
          <span className={`pill ${paid ? "pill--ok" : "pill--live"}`}>
            {paid ? "Cobrada" : "Cuenta abierta"}
          </span>
        </div>

        <div className="pos__search">
          <span className="pos__search-icon">
            <Icon name="search" size={17} />
          </span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar producto…"
            aria-label="Buscar producto"
          />
          {search && (
            <button className="icon-btn" onClick={() => setSearch("")} aria-label="Limpiar búsqueda">
              <Icon name="close" size={15} />
            </button>
          )}
        </div>

        <div className="chips chips--scroll" role="tablist" aria-label="Categorías">
          {menu.map((cat) => (
            <button
              key={cat.idCategoria}
              className={`chip${activeCat === cat.idCategoria ? " is-active" : ""}`}
              onClick={() => setActiveCat(cat.idCategoria)}
              role="tab"
              aria-selected={activeCat === cat.idCategoria}
            >
              {cat.nombre}
            </button>
          ))}
        </div>

        {productos.length === 0 ? (
          <div className="state state--empty">
            <span className="state__icon">
              <Icon name="search" size={20} />
            </span>
            <h3>Sin resultados</h3>
            <p>Prueba con otro nombre o cambia de categoría.</p>
          </div>
        ) : (
          <div className="products-grid">
            {productos.map((product) => {
              // restanteHoy ya viene calculado por el servidor (ventas del día, incluye esta cuenta)
              const restante = product.restanteHoy;
              const agotado = restante !== null && restante <= 0;
              const bajo = restante !== null && restante > 0 && restante <= 3;
              return (
                <button
                  key={product.idArticulo}
                  className={`product-btn${agotado ? " is-out" : ""}${bajo ? " is-low" : ""}`}
                  onClick={() => addItem(product)}
                  disabled={busy || paid || agotado}
                  title={agotado ? "Sin disponibilidad para hoy" : undefined}
                >
                  <span className="product-btn__cat">{product.categoria}</span>
                  <strong>{product.nombre}</strong>
                  <span className="product-btn__foot">
                    <span>{money(product.precio)}</span>
                    {restante !== null ? (
                      <span className={`stock-pill ${agotado ? "stock-pill--out" : bajo ? "stock-pill--low" : "stock-pill--ok"}`}>
                        {agotado ? "Agotado" : `Quedan ${restante}`}
                      </span>
                    ) : (
                      <span className="product-btn__add">
                        <Icon name="plus" size={15} />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <aside className="pos__ticket" id="ticket">
        <header className="ticket__header">
          <div>
            <h2>Cuenta</h2>
            <span>
              {totalItems} productos · {enviados} en cocina
            </span>
          </div>
          <button
            className="icon-btn"
            onClick={() => loadSale().catch(() => undefined)}
            title="Actualizar cuenta"
            aria-label="Actualizar cuenta"
          >
            <Icon name="refresh" size={16} />
          </button>
        </header>

        {venta.items.length === 0 ? (
          <div className="state state--empty ticket__empty">
            <span className="state__icon">
              <Icon name="receipt" size={20} />
            </span>
            <h3>Cuenta vacía</h3>
            <p>Selecciona productos del menú para comenzar.</p>
          </div>
        ) : (
          <ul className="ticket__lines">
            {venta.items.map((item) => (
              <li className={`ticket-line${item.enviado ? " is-sent" : ""}`} key={item.id}>
                <div className="ticket-line__main">
                  <div className="ticket-line__name">
                    <strong>{item.nombre}</strong>
                    {item.enviado && <span className="pill pill--warn">En cocina</span>}
                  </div>
                  {item.nota && <small>{item.nota}</small>}
                  <span className="ticket-line__unit">{money(item.precioVenta)} c/u</span>
                </div>
                <div className="ticket-line__side">
                  <strong className="ticket-line__importe">{money(item.importe)}</strong>
                  <div className="qty">
                    <button
                      onClick={() => changeQty(item, -1)}
                      disabled={item.enviado || busy || paid}
                      aria-label={`Quitar una unidad de ${item.nombre}`}
                    >
                      −
                    </button>
                    <span>{item.cantidad}</span>
                    <button
                      onClick={() => changeQty(item, 1)}
                      disabled={item.enviado || busy || paid}
                      aria-label={`Agregar una unidad de ${item.nombre}`}
                    >
                      +
                    </button>
                  </div>
                  <button
                    className="icon-btn icon-btn--danger"
                    onClick={() => removeItem(item)}
                    disabled={item.enviado || busy || paid}
                    aria-label={`Quitar ${item.nombre}`}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="ticket__totals">
          <div>
            <span>Subtotal</span>
            <strong>{money(venta.subtotal)}</strong>
          </div>
          {venta.montoDescuento > 0 && (
            <div className="is-discount">
              <span>Descuento</span>
              <strong>− {money(venta.montoDescuento)}</strong>
            </div>
          )}
          {venta.propina > 0 && (
            <div>
              <span>Propina</span>
              <strong>{money(venta.propina)}</strong>
            </div>
          )}
          <div className="ticket__grand">
            <span>Total</span>
            <strong>{money(venta.total)}</strong>
          </div>
        </div>

        <div className="ticket__actions">
          <button
            className="btn btn--ghost"
            onClick={enviarComanda}
            disabled={busy || pendientes === 0 || paid}
          >
            <Icon name="kitchen" size={16} />
            {pendientes > 0 ? `Enviar ${pendientes} a cocina` : "Todo enviado"}
          </button>
          <button
            className="btn btn--primary"
            onClick={() => setPayOpen(true)}
            disabled={paid || venta.items.length === 0}
          >
            <Icon name="cash" size={16} /> Cobrar
          </button>
        </div>

        <div className="ticket__meta">
          <span>Mesero: {venta.mesero || "—"}</span>
          <span>{dateTime(venta.fecha)}</span>
        </div>

        {user?.rol === "admin" && !paid && (
          <button className="ticket__void" onClick={anular}>
            <Icon name="trash" size={14} /> Anular venta
          </button>
        )}
      </aside>

      {payOpen && (
        <PagoModal
          venta={venta}
          onClose={() => setPayOpen(false)}
          onSuccess={(result) => {
            setPayOpen(false);
            setSuccess(result);
          }}
        />
      )}
    </div>
  );
}

function PagoModal({
  venta,
  onClose,
  onSuccess,
}: {
  venta: Venta;
  onClose: () => void;
  onSuccess: (result: PaymentResult) => void;
}) {
  const { notify } = useToast();
  const [tipo, setTipo] = useState<PaymentType>("efectivo");
  const [descuento, setDescuento] = useState(venta.montoDescuento || 0);
  const [propina, setPropina] = useState(venta.propina || 0);
  const [efectivo, setEfectivo] = useState(0);
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [buscar, setBuscar] = useState("");
  const [resultados, setResultados] = useState<Cliente[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [observacion, setObservacion] = useState(venta.observacion || "");
  const [saving, setSaving] = useState(false);

  const subtotal = venta.subtotal;
  const total = Math.max(0, subtotal - Number(descuento || 0) + Number(propina || 0));
  const cambio = tipo === "efectivo" && efectivo > 0 ? Math.max(0, efectivo - total) : 0;

  useEffect(() => {
    const term = buscar.trim();
    if (term.length < 2) {
      setResultados([]);
      return;
    }
    setBuscando(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await api<{ items: Cliente[] }>(`/clientes?search=${encodeURIComponent(term)}&limit=6`);
        setResultados(data.items);
      } catch {
        setResultados([]);
      } finally {
        setBuscando(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [buscar]);

  async function cobrar() {
    if (tipo === "credito" && !cliente) {
      notify("Selecciona un cliente para la venta a crédito", "error");
      return;
    }
    if (tipo === "efectivo" && efectivo > 0 && efectivo < total) {
      notify("El efectivo recibido es menor al total", "error");
      return;
    }
    setSaving(true);
    try {
      const result = await api<PaymentResult>(`/ventas/${venta.idVenta}/pagar`, {
        method: "POST",
        body: {
          tipo,
          montoEfectivo: tipo === "efectivo" ? Number(efectivo || 0) : 0,
          propina: Number(propina || 0),
          descuento: Number(descuento || 0),
          idCliente: cliente?.idCliente || null,
          observacion: observacion || null,
        },
      });
      onSuccess(result);
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo cobrar la venta", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Cobrar cuenta"
      subtitle={`${venta.mesa || "Mostrador"} · #${String(venta.idVenta).padStart(6, "0")}`}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button className="btn btn--primary" onClick={cobrar} disabled={saving}>
            <Icon name="check" size={16} />
            {saving ? "Registrando…" : `Cobrar ${money(total)}`}
          </button>
        </>
      }
    >
      <div className="pay">
        <div className="pay__summary">
          <h3>Resumen de la cuenta</h3>
          <div className="pay__row">
            <span>Productos</span>
            <strong>{venta.items.reduce((sum, item) => sum + item.cantidad, 0)}</strong>
          </div>
          <div className="pay__row">
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <label className="pay__row pay__row--input">
            <span>Descuento</span>
            <span className="input-money">
              Bs
              <input
                type="number"
                min={0}
                step="0.5"
                value={descuento}
                onChange={(event) => setDescuento(Number(event.target.value))}
              />
            </span>
          </label>
          <label className="pay__row pay__row--input">
            <span>Propina</span>
            <span className="input-money">
              Bs
              <input
                type="number"
                min={0}
                step="0.5"
                value={propina}
                onChange={(event) => setPropina(Number(event.target.value))}
              />
            </span>
          </label>
          <div className="pay__total">
            <span>Total a cobrar</span>
            <strong>{money(total)}</strong>
          </div>

          <label className="field">
            <span>Observación (opcional)</span>
            <input
              value={observacion}
              onChange={(event) => setObservacion(event.target.value)}
              placeholder="Ej. cliente frecuente, evento, etc."
              maxLength={255}
            />
          </label>
        </div>

        <div className="pay__side">
          <h3>Método de pago</h3>
          <div className="pay__methods">
            {PAYMENTS.map((method) => (
              <button
                key={method.value}
                className={`pay-method${tipo === method.value ? " is-active" : ""}`}
                onClick={() => setTipo(method.value)}
              >
                <Icon name={method.icon} size={18} />
                {method.label}
              </button>
            ))}
          </div>

          {tipo === "efectivo" && (
            <div className="pay__cash">
              <label className="field">
                <span>Efectivo recibido</span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={efectivo || ""}
                  onChange={(event) => setEfectivo(Number(event.target.value))}
                  placeholder={String(total.toFixed(2))}
                />
              </label>
              <div className="pay__change">
                <span>Cambio</span>
                <strong>{money(cambio)}</strong>
              </div>
            </div>
          )}

          <div className="pay__client">
            <label className="field">
              <span>Cliente {tipo === "credito" ? "(obligatorio)" : "(opcional)"}</span>
              <div className="field__inline">
                <input
                  value={cliente ? cliente.razonSocial : buscar}
                  onChange={(event) => {
                    setCliente(null);
                    setBuscar(event.target.value);
                  }}
                  placeholder="Nombre o NIT…"
                />
                {cliente && (
                  <button className="icon-btn" onClick={() => setCliente(null)} aria-label="Quitar cliente">
                    <Icon name="close" size={15} />
                  </button>
                )}
              </div>
            </label>
            {cliente && (
              <p className="pay__client-selected">
                NIT {cliente.nit} {cliente.celular ? `· ${cliente.celular}` : ""}
              </p>
            )}
            {!cliente && buscar.trim().length >= 2 && (
              <ul className="pay__results">
                {buscando && <li className="pay__result-muted">Buscando…</li>}
                {!buscando && resultados.length === 0 && (
                  <li className="pay__result-muted">Sin coincidencias</li>
                )}
                {resultados.map((item) => (
                  <li key={item.idCliente}>
                    <button
                      onClick={() => {
                        setCliente(item);
                        setResultados([]);
                        setBuscar("");
                      }}
                    >
                      <strong>{item.razonSocial}</strong>
                      <small>
                        NIT {item.nit} {item.celular ? `· ${item.celular}` : ""}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useToast } from "../toast";
import { money, number } from "../lib/format";
import type { Categoria, Producto } from "../types";

export default function Productos() {
  const [items, setItems] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<number | "todas">("todas");
  const [estado, setEstado] = useState<"todos" | "activos" | "inactivos">("todos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Producto | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [dispOpen, setDispOpen] = useState(false);
  const [dispTarget, setDispTarget] = useState<Producto | null>(null);
  const { notify } = useToast();

  const loadCategorias = useCallback(async () => {
    const data = await api<{ categorias: Categoria[] }>("/productos/categorias");
    setCategorias(data.categorias);
  }, []);

  const load = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const params = new URLSearchParams({ limit: "100" });
      if (search.trim()) params.set("search", search.trim());
      if (cat !== "todas") params.set("idCategoria", String(cat));
      if (estado !== "todos") params.set("estado", estado);
      const data = await api<{ items: Producto[]; total: number }>(`/productos?${params.toString()}`);
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : "Error al cargar productos");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, cat, estado]);

  useEffect(() => {
    void loadCategorias().catch(() => undefined);
  }, [loadCategorias]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function toggle(product: Producto) {
    setBusyId(product.idArticulo);
    try {
      await api(`/productos/${product.idArticulo}`, {
        method: "PATCH",
        body: { estado: product.estado === 1 ? 0 : 1 },
      });
      await load(true);
      notify(product.estado === 1 ? "Producto desactivado" : "Producto activado");
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo actualizar", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(product: Producto) {
    if (!window.confirm(`¿Eliminar "${product.nombre}" del menú? Podrás reactivarlo luego.`)) return;
    setBusyId(product.idArticulo);
    try {
      await api(`/productos/${product.idArticulo}`, { method: "DELETE" });
      await load(true);
      notify("Producto retirado del menú");
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo eliminar", "error");
    } finally {
      setBusyId(null);
    }
  }


  function openDisponibilidad(product: Producto) {
    setDispTarget(product);
    setDispOpen(true);
  }
  return (
    <div className="stack">
      <section className="toolbar">
        <div className="toolbar__group">
          <div className="search">
            <Icon name="search" size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar producto…"
              aria-label="Buscar producto"
            />
          </div>
          <select value={cat} onChange={(event) => setCat(event.target.value === "todas" ? "todas" : Number(event.target.value))}>
            <option value="todas">Todas las categorías</option>
            {categorias.map((category) => (
              <option value={category.idCategoria} key={category.idCategoria}>
                {category.nombre}
              </option>
            ))}
          </select>
          <select value={estado} onChange={(event) => setEstado(event.target.value as typeof estado)}>
            <option value="todos">Todos los estados</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </div>
        <div className="toolbar__group">
          <button className="btn btn--ghost btn--sm" onClick={() => setCatOpen(true)}>
            <Icon name="tables" size={15} /> Categorías
          </button>
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => {
              if (items[0]) openDisponibilidad(items[0]);
              else notify("No hay productos para configurar", "error");
            }}
            title="Configurar platos disponibles para hoy"
          >
            <Icon name="calendar" size={15} /> Disponibilidad hoy
          </button>
          <button
            className="btn btn--primary btn--sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Icon name="plus" size={16} /> Nuevo producto
          </button>
        </div>
      </section>

      <section className="card">
        <header className="card__header">
          <div>
            <h2>Carta del restaurante</h2>
            <p>
              {number(total)} productos · {categorias.length} categorías
            </p>
          </div>
        </header>

        {loading ? (
          <Loading label="Cargando productos…" />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => load()} />
        ) : items.length === 0 ? (
          <Empty
            icon="box"
            title="Sin productos"
            text="Crea el primer producto de la carta o ajusta los filtros."
            action={
              <button className="btn btn--primary btn--sm" onClick={() => setFormOpen(true)}>
                <Icon name="plus" size={15} /> Nuevo producto
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Preparación</th>
                  <th className="ta-right">Precio</th>
                  <th>Estado</th>
                  <th className="ta-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((product) => (
                  <tr key={product.idArticulo} className={product.estado === 0 ? "is-muted" : ""}>
                    <td>
                      <strong>{product.nombre}</strong>
                      {product.carne === 1 && <span className="cell-sub">Con término</span>}
                    </td>
                    <td>{product.categoria || "—"}</td>
                    <td>{product.lugarPreparacion || "—"}</td>
                    <td className="ta-right mono">{money(product.precio)}</td>
                    <td>
                      <button
                        className={`pill ${product.estado === 1 ? "pill--ok" : "pill--muted"}`}
                        onClick={() => toggle(product)}
                        disabled={busyId === product.idArticulo}
                        title="Cambiar estado"
                      >
                        {product.estado === 1 ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td className="ta-right">
                      <div className="row-actions">
                        <button
                          className="icon-btn"
                          onClick={() => {
                            setEditing(product);
                            setFormOpen(true);
                          }}
                          aria-label={`Editar ${product.nombre}`}
                        >
                          <Icon name="edit" size={16} />
                        </button>
                        <button
                          className="icon-btn icon-btn--danger"
                          onClick={() => remove(product)}
                          disabled={busyId === product.idArticulo}
                          aria-label={`Eliminar ${product.nombre}`}
                        >
                          <Icon name="trash" size={16} />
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
        <ProductoModal
          producto={editing}
          categorias={categorias.filter((category) => category.estado === 1)}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await Promise.all([load(true), loadCategorias()]);
          }}
        />
      )}

      {catOpen && (
        <CategoriaModal
          categorias={categorias}
          onClose={() => setCatOpen(false)}
          onChanged={async () => {
            await Promise.all([load(true), loadCategorias()]);
          }}
        />
      )}

      {dispOpen && dispTarget && (
        <DisponibilidadModal
          producto={dispTarget}
          productos={items}
          onClose={() => setDispOpen(false)}
          onSaved={async () => {
            setDispOpen(false);
            await load(true);
          }}
          onPick={(p) => setDispTarget(p)}
        />
      )}
    </div>
  );
}

function ProductoModal({
  producto,
  categorias,
  onClose,
  onSaved,
}: {
  producto: Producto | null;
  categorias: Categoria[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [nombre, setNombre] = useState(producto?.nombre || "");
  const [precio, setPrecio] = useState(String(producto?.precio ?? ""));
  const [idCategoria, setIdCategoria] = useState(
    producto?.idCategoria || categorias[0]?.idCategoria || 0
  );
  const [lugar, setLugar] = useState(producto?.lugarPreparacion || "Cocina");
  const [estado, setEstado] = useState(producto ? producto.estado : 1);
  const [carne, setCarne] = useState(producto?.carne === 1);
  const [termino, setTermino] = useState(producto?.terminoCarne || "tres cuartos");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (Number(precio) < 0 || !idCategoria) {
      notify("Completa el nombre, precio y categoría", "error");
      return;
    }
    setSaving(true);
    try {
      const body = {
        nombre: nombre.trim(),
        precio: Number(precio),
        idCategoria,
        estado,
        lugarPreparacion: lugar,
        insumo: producto?.insumo ?? 0,
        carne: carne ? 1 : 0,
        opciones: producto?.opciones ?? 0,
        limiteOpciones: producto?.limiteOpciones ?? 0,
        terminoCarne: termino,
      };
      if (producto) {
        await api(`/productos/${producto.idArticulo}`, { method: "PATCH", body });
        notify("Producto actualizado");
      } else {
        await api("/productos", { method: "POST", body });
        notify("Producto creado");
      }
      onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo guardar el producto", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={producto ? "Editar producto" : "Nuevo producto"}
      subtitle="Datos visibles en la carta y el punto de venta"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button className="btn btn--primary" type="submit" form="producto-form" disabled={saving}>
            {saving ? "Guardando…" : producto ? "Guardar cambios" : "Crear producto"}
          </button>
        </>
      }
    >
      <form className="form-grid" id="producto-form" onSubmit={submit}>
        <label className="field field--full">
          <span>Nombre del producto</span>
          <input value={nombre} onChange={(event) => setNombre(event.target.value)} required maxLength={255} />
        </label>
        <label className="field">
          <span>Precio (Bs)</span>
          <input
            type="number"
            min={0}
            step="0.5"
            value={precio}
            onChange={(event) => setPrecio(event.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Categoría</span>
          <select value={idCategoria} onChange={(event) => setIdCategoria(Number(event.target.value))} required>
            {categorias.map((category) => (
              <option value={category.idCategoria} key={category.idCategoria}>
                {category.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Lugar de preparación</span>
          <select value={lugar} onChange={(event) => setLugar(event.target.value)}>
            <option>Cocina</option>
            <option>Parrilla</option>
            <option>Barra</option>
          </select>
        </label>
        <label className="field">
          <span>Estado</span>
          <select value={estado} onChange={(event) => setEstado(Number(event.target.value))}>
            <option value={1}>Activo</option>
            <option value={0}>Inactivo</option>
          </select>
        </label>
        <label className="field field--full field--check">
          <input type="checkbox" checked={carne} onChange={(event) => setCarne(event.target.checked)} />
          <span>Este producto requiere término de carne</span>
        </label>
        {carne && (
          <label className="field">
            <span>Término por defecto</span>
            <select value={termino} onChange={(event) => setTermino(event.target.value)}>
              <option value="jugoso">Jugoso</option>
              <option value="medio">Medio</option>
              <option value="tres cuartos">Tres cuartos</option>
              <option value="bien cocido">Bien cocido</option>
            </select>
          </label>
        )}
      </form>
    </Modal>
  );
}

function CategoriaModal({
  categorias,
  onClose,
  onChanged,
}: {
  categorias: Categoria[];
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const { notify } = useToast();
  const [nombre, setNombre] = useState("");
  const [editing, setEditing] = useState<Categoria | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!nombre.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await api(`/productos/categorias/${editing.idCategoria}`, {
          method: "PATCH",
          body: { nombre: nombre.trim() },
        });
        notify("Categoría actualizada");
      } else {
        await api("/productos/categorias", { method: "POST", body: { nombre: nombre.trim(), estado: 1 } });
        notify("Categoría creada");
      }
      setNombre("");
      setEditing(null);
      await onChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo guardar la categoría", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(category: Categoria) {
    try {
      await api(`/productos/categorias/${category.idCategoria}`, {
        method: "PATCH",
        body: { estado: category.estado === 1 ? 0 : 1 },
      });
      await onChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo actualizar la categoría", "error");
    }
  }

  return (
    <Modal title="Categorías" subtitle="Organiza la carta del restaurante" onClose={onClose}>
      <form className="inline-form" onSubmit={save}>
        <label className="field">
          <span>{editing ? `Editando: ${editing.nombre}` : "Nueva categoría"}</span>
          <input
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej. Entradas, Parrillas, Bebidas…"
            maxLength={255}
          />
        </label>
        <button className="btn btn--primary" type="submit" disabled={saving || !nombre.trim()}>
          {editing ? "Guardar" : "Agregar"}
        </button>
        {editing && (
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => {
              setEditing(null);
              setNombre("");
            }}
          >
            Cancelar
          </button>
        )}
      </form>

      <ul className="list">
        {categorias.map((category) => (
          <li key={category.idCategoria}>
            <div>
              <strong>{category.nombre}</strong>
              <small>{number(category.productos)} productos</small>
            </div>
            <span className={`pill ${category.estado === 1 ? "pill--ok" : "pill--muted"}`}>
              {category.estado === 1 ? "Activa" : "Inactiva"}
            </span>
            <button className="icon-btn" onClick={() => toggle(category)} title="Cambiar estado">
              <Icon name={category.estado === 1 ? "close" : "check"} size={15} />
            </button>
            <button
              className="icon-btn"
              onClick={() => {
                setEditing(category);
                setNombre(category.nombre);
              }}
              title="Renombrar"
            >
              <Icon name="edit" size={15} />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}


function DisponibilidadModal({
  producto,
  productos,
  onClose,
  onSaved,
  onPick,
}: {
  producto: Producto;
  productos: Producto[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onPick: (p: Producto) => void;
}) {
  const { notify } = useToast();
  const [current, setCurrent] = useState<Producto>(producto);
  const [modo, setModo] = useState<"limitado" | "sin">(producto.disponible === null ? "sin" : "limitado");
  const [cantidad, setCantidad] = useState<string>(
    producto.disponible === null ? String(Math.max(producto.vendidoHoy, 0)) : String(producto.disponible)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCurrent(producto);
    setModo(producto.disponible === null ? "sin" : "limitado");
    setCantidad(producto.disponible === null ? String(Math.max(producto.vendidoHoy, 0)) : String(producto.disponible));
  }, [producto]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = modo === "sin" ? { cantidad: null } : { cantidad: Number(cantidad) };
      await api(`/productos/${current.idArticulo}/disponibilidad`, { method: "PUT", body });
      notify(modo === "sin" ? "Disponibilidad sin límite para hoy" : "Disponibilidad del día guardada");
      await onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : "No se pudo guardar la disponibilidad", "error");
    } finally {
      setSaving(false);
    }
  }

  const vendido = current.vendidoHoy || 0;
  const restantePreview = modo === "sin" ? null : Math.max(0, Number(cantidad || 0) - vendido);

  return (
    <Modal
      title="Disponibilidad del día"
      subtitle="Controla cuántos platos se pueden vender hoy para no sobrepasar la producción."
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose} disabled={saving}>Cancelar</button>
          <button className="btn btn--primary" type="submit" form="disp-form" disabled={saving}>
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </>
      }
    >
      <form className="form-grid" id="disp-form" onSubmit={submit}>
        <label className="field field--full">
          <span>Producto</span>
          <select
            value={current.idArticulo}
            onChange={(e) => {
              const p = productos.find((x) => x.idArticulo === Number(e.target.value));
              if (p) onPick(p);
            }}
          >
            {productos.map((p) => (
              <option key={p.idArticulo} value={p.idArticulo}>
                {p.nombre} {p.disponible === null ? "(sin límite)" : `(quedan ${p.restanteHoy ?? 0}/${p.disponible})`}
              </option>
            ))}
          </select>
        </label>

        <div className="field field--full">
          <span>Control para hoy</span>
          <div className="choice-row">
            <label className={`choice ${modo === "limitado" ? "is-active" : ""}`}>
              <input type="radio" name="modo" checked={modo === "limitado"} onChange={() => setModo("limitado")} />
              <span>Límite por día</span>
            </label>
            <label className={`choice ${modo === "sin" ? "is-active" : ""}`}>
              <input type="radio" name="modo" checked={modo === "sin"} onChange={() => setModo("sin")} />
              <span>Sin límite</span>
            </label>
          </div>
        </div>

        {modo === "limitado" && (
          <label className="field">
            <span>Cantidad disponible hoy</span>
            <input
              type="number"
              min={vendido}
              step="1"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              required
            />
          </label>
        )}

        <div className="field">
          <span>Resumen</span>
          <div className="stock-summary">
            <div><span className="muted">Vendidos hoy:</span> <strong>{vendido}</strong></div>
            <div>
              <span className="muted">Restantes:</span>{" "}
              <strong className={restantePreview === 0 ? "text-danger" : ""}>
                {restantePreview === null ? "Sin límite" : restantePreview}
              </strong>
            </div>
          </div>
          {modo === "limitado" && Number(cantidad) < vendido && (
            <p className="field-hint field-hint--danger">No puede ser menor a lo ya vendido hoy ({vendido}).</p>
          )}
        </div>
      </form>
    </Modal>
  );
}

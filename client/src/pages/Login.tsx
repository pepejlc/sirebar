import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Icon } from "../components/Icon";
import { ApiError } from "../api";
import { homePath } from "../lib/format";

const DEMO = [
  { label: "Administrador", username: "admin", password: "admin123" },
  { label: "Caja", username: "caja", password: "caja123" },
  { label: "Mesero", username: "mesero", password: "mesero123" },
  { label: "Cocina", username: "cocina", password: "cocina123" },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to={homePath(user.rol)} replace />;

  const from = (location.state as { from?: string } | null)?.from || "";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const logged = await login(username.trim(), password);
      const target = from && from !== "/panel" ? from : homePath(logged.rol);
      navigate(target, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "No se pudo iniciar sesión",
      );
    } finally {
      setLoading(false);
    }
  }

  function fill(demo: (typeof DEMO)[number]) {
    setUsername(demo.username);
    setPassword(demo.password);
    setError(null);
  }

  return (
    <div className="login">
      <section className="login__brand">
        <div className="login__brand-top">
          <span className="brand-text">
            <img
              src="/LOGO_BLANCO.svg"
              alt="Logo Sirebar"
              className="brand-logo"
            />
          </span>
        </div>

        <div className="login__pitch">
          <p className="eyebrow eyebrow--light">Sistema integral</p>
          <h1>El salón, la cocina y la caja en una sola pantalla.</h1>
          <p>
            Comandas en tiempo real, mesas siempre al día y cierres de caja sin
            planillas. La operación completa de tu restaurante, ordenada.
          </p>
          <ul className="login__features">
            <li>
              <Icon name="tables" size={18} /> Mapa de mesas y cuentas abiertas
            </li>
            <li>
              <Icon name="kitchen" size={18} /> Comandas sincronizadas con
              cocina
            </li>
            <li>
              <Icon name="chart" size={18} /> Ventas, propinas y reportes al
              instante
            </li>
          </ul>
        </div>

        <p className="login__footnote">OpenRed Bolivia · Sistema Sirebar</p>
      </section>

      <section className="login__form-side">
        <form className="login__form" onSubmit={submit}>
          <p className="eyebrow">Bienvenido de nuevo</p>
          <h2>Ingresa a tu turno</h2>
          <p className="login__hint">
            Usa tus credenciales del sistema para continuar.
          </p>

          <label className="field">
            <span>Usuario</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="usuario"
              required
            />
          </label>

          <label className="field">
            <span>Contraseña</span>
            <div className="field__password">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                className="field__eye"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              >
                <Icon name={showPassword ? "lock" : "search"} size={16} />
              </button>
            </div>
          </label>

          {error && (
            <div className="alert alert--error" role="alert">
              <Icon name="alert" size={17} />
              {error}
            </div>
          )}

          <button
            className="btn btn--primary btn--block btn--lg"
            type="submit"
            disabled={loading}
          >
            {loading ? "Ingresando…" : "Ingresar"}
            {!loading && <Icon name="arrow" size={17} />}
          </button>

          <div className="login__demo">
            <span>Accesos de demostración</span>
            <div className="login__demo-grid">
              {DEMO.map((demo) => (
                <button
                  key={demo.username}
                  type="button"
                  onClick={() => fill(demo)}
                >
                  <strong>{demo.label}</strong>
                  <small>
                    {demo.username} / {demo.password}
                  </small>
                </button>
              ))}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

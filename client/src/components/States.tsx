import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function Loading({ label = "Cargando información…" }: { label?: string }) {
  return (
    <div className="state">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state state--error">
      <span className="state__icon">
        <Icon name="alert" size={22} />
      </span>
      <h3>No se pudo cargar la información</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry}>
          <Icon name="refresh" size={16} /> Reintentar
        </button>
      )}
    </div>
  );
}

export function Empty({
  title,
  text,
  action,
  icon = "box",
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  icon?: string;
}) {
  return (
    <div className="state state--empty">
      <span className="state__icon">
        <Icon name={icon} size={22} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

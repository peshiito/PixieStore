import { useCallback, useEffect, useState } from "react";
import { STATUS } from "./adminApi";

export function Badge({ status, children, tone }) {
  const s = STATUS[status];
  return <span className={`adm-badge tone-${tone || s?.tone || "muted"}`}>{children || s?.label || status}</span>;
}

export function Card({ title, actions, children, className = "" }) {
  return (
    <section className={`adm-card ${className}`}>
      {(title || actions) && (
        <header className="adm-card-head">
          {title && <h2>{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <header className="adm-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </header>
  );
}

export const ErrorLine = ({ error }) => (error ? <p className="adm-error" role="alert">{error}</p> : null);
export const Empty = ({ children }) => <p className="adm-empty">{children}</p>;

/** Carga datos de la API y los recarga cuando cambia `deps`. */
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    return load()
      .then((data) => setState({ data, error: "", loading: false }))
      .catch((e) => setState({ data: null, error: e.message, loading: false }));
  }, [load]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload };
}

/**
 * Botón de acción con confirmación en dos toques (sin ventanas del navegador): el primer toque pide
 * confirmar, el segundo ejecuta. Muestra el error si falla.
 */
export function ActionButton({ label, confirm, run, onDone, variant = "primary" }) {
  const [step, setStep] = useState("idle");
  const [error, setError] = useState("");
  const click = async () => {
    if (confirm && step === "idle") return setStep("confirm");
    setStep("busy");
    setError("");
    try {
      await run();
      setStep("idle");
      onDone?.();
    } catch (e) {
      setError(e.message);
      setStep("idle");
    }
  };
  return (
    <span className="adm-action">
      <button className={`adm-btn adm-btn-${step === "confirm" ? "danger" : variant}`} onClick={click} disabled={step === "busy"}>
        {step === "busy" ? "Un momento…" : step === "confirm" ? confirm : label}
      </button>
      {step === "confirm" && (
        <button className="adm-btn adm-btn-ghost" onClick={() => setStep("idle")}>
          Cancelar
        </button>
      )}
      <ErrorLine error={error} />
    </span>
  );
}

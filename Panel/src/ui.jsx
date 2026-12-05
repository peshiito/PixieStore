import { useCallback, useEffect, useId, useState } from "react";
import { STATUS } from "./adminApi";
import Icon from "./components/Icon";
import { notify } from "./lib/notify";
import Highlight from "./motion/Highlight";

export function Badge({ status, children, tone, icon }) {
  const s = STATUS[status];
  const ic = icon ?? s?.icon;
  return (
    <span className={`adm-badge tone-${tone || s?.tone || "muted"}`}>
      {ic && <Icon name={ic} size={13} stroke={2.2} />}
      {children || s?.label || status}
    </span>
  );
}

/** Código / ID en monoespaciada con botón para copiarlo. */
export function Copy({ value, children, label = "Copiar" }) {
  const [done, setDone] = useState(false);
  const copy = () =>
    navigator.clipboard?.writeText(String(value)).then(() => {
      notify.ok(`Copiado: ${value}`, { id: "copy" });
      setDone(true);
      setTimeout(() => setDone(false), 1400);
    });
  return (
    <span className="adm-copy">
      <span className="mono">{children ?? value}</span>
      <button type="button" onClick={copy} aria-label={done ? "Copiado" : `${label} ${value}`} title={done ? "Copiado" : label}>
        <Icon name={done ? "check" : "copy"} size={14} />
      </button>
    </span>
  );
}

export function Card({ title, sub, actions, children, className = "" }) {
  return (
    <section className={`adm-card ${className}`}>
      {(title || actions) && (
        <header className="adm-card-head">
          {title && <h2>{title}</h2>}
          {actions}
        </header>
      )}
      {sub && <p className="adm-card-sub">{sub}</p>}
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
 * confirmar, el segundo ejecuta. El resultado sale como aviso (`done` = texto del éxito).
 */
export function ActionButton({ label, confirm, run, onDone, done = "Listo", variant = "primary" }) {
  const [step, setStep] = useState("idle");
  const click = async () => {
    if (confirm && step === "idle") return setStep("confirm");
    setStep("busy");
    try {
      await run();
      setStep("idle");
      notify.ok(done);
      onDone?.();
    } catch (e) {
      notify.error(e.message);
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
    </span>
  );
}

/** Pestañas con subrayado (Reseñas, Arrepentimientos). `count` opcional en la activa. */
export function Tabs({ tabs, value, onChange, label }) {
  const id = useId();
  return (
    <div className="adm-tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} className={value === t.value ? "on" : ""} onClick={() => onChange(t.value)}>
          {value === t.value && <Highlight id={`tab-${id}`} className="adm-tab-hl" />}
          {t.label}
          {t.count > 0 && <em>{t.count}</em>}
        </button>
      ))}
    </div>
  );
}

/** Vacío con borde punteado y un tilde. */
export function EmptyBox({ title, children }) {
  return (
    <div className="adm-emptybox">
      <span aria-hidden="true">
        <Icon name="check" size={18} stroke={2.4} />
      </span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

// Piezas nuevas del panel (finanzas, ajustes): mismas reglas que ui.jsx — bordes finos, un solo
// acento, color solo para estados, números en monoespaciada.
import { useId } from "react";
import { m } from "motion/react";
import Icon from "./components/Icon";
import Highlight from "./motion/Highlight";
import { SLIDE } from "./motion/ease";

/** Número grande con su etiqueta. `tone` solo cuando el número comunica algo (pérdida, aviso). */
export function Stat({ label, value, hint, tone }) {
  return (
    <div className={`adm-stat ${tone ? `is-${tone}` : ""}`}>
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

/** Interruptor accesible (role="switch"). */
export function Toggle({ checked, onChange, label, hint, disabled }) {
  const id = useId();
  return (
    <div className="adm-toggle-row">
      <span className="adm-toggle-text">
        <label htmlFor={id}>{label}</label>
        {hint && <small>{hint}</small>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={`adm-toggle ${checked ? "on" : ""}`}
        onClick={() => onChange(!checked)}
        disabled={disabled}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}

/** Interruptor solo (el texto que lo nombra va en `label`, para lectores de pantalla). */
export function Switch({ checked, onChange, label, disabled }) {
  return (
    <m.button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`adm-toggle is-motion ${checked ? "on" : ""}`}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      whileTap="press"
    >
      {/* Como el Switch de Animate UI: la perilla se estira un poco mientras se aprieta. */}
      <m.span aria-hidden="true" initial={false} animate={{ x: checked ? 18 : 0 }} variants={{ press: { width: 24 } }} transition={SLIDE} />
    </m.button>
  );
}

/** Tarjeta de ajuste: título y explicación a la izquierda, el control a la derecha, detalle abajo. */
export function SettingCard({ title, sub, control, children }) {
  return (
    <section className="adm-card adm-setting">
      <header className="adm-setting-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {control}
      </header>
      {children && <div className="adm-setting-body">{children}</div>}
    </section>
  );
}

/** Selector entre pocas opciones (ej. Automático / Manual). */
export function Segmented({ value, options, onChange, label, light }) {
  const id = useId();
  return (
    <div className={`adm-seg ${light ? "is-light" : ""}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? "on" : ""}
          onClick={() => onChange(o.value)}
        >
          {value === o.value && <Highlight id={`seg-${id}`} className="adm-seg-hl" />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Aviso arriba de una página. tone: bad | warn | info. */
export function Banner({ tone = "info", title, children, action }) {
  return (
    <div className={`adm-banner tone-${tone}`} role={tone === "bad" ? "alert" : "status"}>
      <Icon name={tone === "info" ? "zap" : "alert"} size={18} />
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}

/** Campo numérico con prefijo/sufijo ($, %, US$, min). Guarda como texto; el que lo usa convierte. */
export function NumberField({ label, value, onChange, prefix, suffix, decimals = false, hint, name }) {
  const id = useId();
  const clean = (v) => (decimals ? v.replace(/[^\d.,]/g, "").replace(",", ".") : v.replace(/\D/g, ""));
  return (
    <div className="adm-numfield">
      <label htmlFor={id}>{label}</label>
      <span className="adm-money">
        {prefix && <span>{prefix}</span>}
        <input
          id={id}
          name={name}
          inputMode={decimals ? "decimal" : "numeric"}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(clean(e.target.value))}
        />
        {suffix && <span>{suffix}</span>}
      </span>
      {hint && <small>{hint}</small>}
    </div>
  );
}

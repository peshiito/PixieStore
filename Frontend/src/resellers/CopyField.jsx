import { useState } from "react";
import Icon from "../components/Icon";

/** Un dato para copiar y pegar en Binance (Binance ID, monto exacto). */
export default function CopyField({ label, value, shown = value, mono }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      /* sin permiso para copiar: el dato se ve igual */
    }
  };
  return (
    <div className="rs-copy">
      <span className="rs-copy-l">{label}</span>
      <strong className={mono ? "rs-mono" : ""} translate="no">
        {shown}
      </strong>
      <button type="button" className="rs-copy-b" onClick={copy} aria-label={`Copiar ${label.toLowerCase()}`}>
        <Icon name={done ? "check" : "copy"} size={16} stroke={2.4} />
        <span aria-live="polite">{done ? "Copiado" : "Copiar"}</span>
      </button>
    </div>
  );
}

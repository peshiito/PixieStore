import { useId, useState } from "react";
import { money } from "../adminApi";
import { ErrorLine } from "../ui";
import { NumberField } from "../kit";

/** Un número dentro de una frase ("Esperar [3] minutos…"), con Guardar que aparece solo si cambió. */
export function NumberSetting({ before, after, label, value, save, onDone }) {
  const id = useId();
  const [v, setV] = useState(String(value));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const changed = v !== "" && Number(v) !== value;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save(Number(v));
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="adm-sentence" onSubmit={submit}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <span>{before}</span>
      <input id={id} className="adm-num-inline mono" inputMode="numeric" autoComplete="off" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} />
      <span>{after}</span>
      {changed && <button className="adm-btn adm-btn-primary adm-btn-sm" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</button>}
      <ErrorLine error={error} />
    </form>
  );
}

/** % y monto fijo de la comisión, con un ejemplo de cuánto se cobra sobre $10.000. */
export function FeesForm({ fees, save, onDone }) {
  const [pct, setPct] = useState(String(fees.chytapayPercent));
  const [fixed, setFixed] = useState(String(fees.chytapayFixedArs));
  const [error, setError] = useState("");
  const example = Math.round((10000 * (Number(pct) || 0)) / 100 + (Number(fixed) || 0));
  const changed = Number(pct) !== fees.chytapayPercent || Number(fixed) !== fees.chytapayFixedArs;
  return (
    <form
      className="adm-fees"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          await save({ chytapayPercent: Number(pct) || 0, chytapayFixedArs: Number(fixed) || 0 });
          onDone();
        } catch (err) {
          setError(err.message);
        }
      }}
    >
      <NumberField label="Porcentaje" suffix="%" decimals value={pct} onChange={setPct} name="feePercent" />
      <NumberField label="Monto fijo por cobro" prefix="$" value={fixed} onChange={setFixed} name="feeFixed" />
      <p className="adm-fine-plain">En una venta de $10.000 la comisión es <strong className="mono">{money(example)}</strong>. Se guarda en cada pedido al pagarse.</p>
      {changed && <button className="adm-btn adm-btn-primary">Guardar comisión</button>}
      <ErrorLine error={error} />
    </form>
  );
}

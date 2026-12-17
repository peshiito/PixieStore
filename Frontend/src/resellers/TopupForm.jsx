import { useState } from "react";
import { money, revApi, usdtFmt } from "./revApi";
import CopyField from "./CopyField";
import { arsFor, usdtFor } from "./topups";

const digits = (v) => Number(String(v).replace(/\D/g, "").slice(0, 8)) || 0;
const nf = new Intl.NumberFormat("es-AR");

/** Los tres pasos: cuánto → mandá los USDT → pegá el número de la operación. */
export default function TopupForm({ info, initialArs, onInfo, onClaimed }) {
  const rate = info.usdRate;
  const start = Math.max(info.minTopupArs, Math.ceil((initialArs ?? 0) / 1000) * 1000);
  const [ars, setArs] = useState(initialArs ? start : 0);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const usdt = ars ? usdtFor(ars, rate) : 0;
  const low = ars > 0 && ars < info.minTopupArs;
  const quick = [...new Set([info.minTopupArs, 20_000, 50_000, 100_000])].filter((n) => n >= info.minTopupArs).slice(0, 4);
  const ready = ars >= info.minTopupArs && reference.trim().length >= 6 && info.binanceName;

  async function send(e) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      onClaimed(await revApi("/topups", { method: "POST", body: { usdt, reference: reference.trim() } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="rs-topup-form" onSubmit={send} noValidate>
      <Step n="1" title="¿Cuánto querés cargar?">
        <label className="rs-money">
          <span className="sr-only">Pesos a cargar</span>
          <span aria-hidden="true">$</span>
          <input inputMode="numeric" autoComplete="off" placeholder={nf.format(info.minTopupArs)} value={ars ? nf.format(ars) : ""} onChange={(e) => setArs(digits(e.target.value))} aria-invalid={low} />
        </label>
        <div className="rs-quick" role="group" aria-label="Montos rápidos">
          {quick.map((n) => (
            <button key={n} type="button" className="rs-chip-f" aria-pressed={ars === n} onClick={() => setArs(n)}>
              {money(n)}
            </button>
          ))}
        </div>
        <p className={`rs-hint ${low ? "rs-error" : ""}`}>
          {low ? `La carga mínima es de ${money(info.minTopupArs)}.` : `Dólar de hoy ${money(rate)} · mínimo ${money(info.minTopupArs)}.`}
        </p>
      </Step>

      <Step n="2" title="Mandá los USDT a Ezequiel">
        <div className={`rs-topup-pay ${usdt ? "" : "is-empty"}`}>
          <CopyField label="Monto exacto" value={usdt.toFixed(2)} shown={`${usdtFmt(usdt)} USDT`} />
          <CopyField label="Pay ID de Binance" value={info.binancePay} mono />
        </div>
        <p className="rs-hint">
          En Binance: <strong>Pagar → Enviar</strong> al Pay ID, en USDT, el monto exacto. Te vamos a acreditar <strong>{ars ? money(arsFor(usdt, rate)) : "—"}</strong>.
        </p>
      </Step>

      <Step n="3" title="Pegá el número de la operación">
        {info.binanceName ? (
          <>
            <label className="rs-field">
              <span className="sr-only">Número de la operación</span>
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Ej.: 3456 7890 1234 5678…" autoComplete="off" spellCheck={false} />
            </label>
            <p className="rs-hint">
              Está en el detalle de la transferencia (“ID de orden”). Tiene que salir de tu cuenta <strong translate="no">{info.binanceName}</strong>.
            </p>
          </>
        ) : (
          <BinanceName onSaved={(binanceName) => onInfo({ ...info, binanceName })} />
        )}
      </Step>

      <p className="rs-error" role="alert">
        {error}
      </p>
      <button className="rs-btn rs-btn-main" disabled={!ready || busy}>
        {busy ? "Enviando…" : "Ya pagué, buscar mi pago"}
      </button>
    </form>
  );
}

/** Sin nombre de Binance no se puede informar: se pide acá mismo (también está en Mi cuenta). */
export function BinanceName({ onSaved, initial = "" }) {
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    setBusy(true);
    setError("");
    try {
      const r = await revApi("/me/binance", { method: "PATCH", body: { binanceName: name.trim() } });
      onSaved(r.binanceName);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rs-binance-name">
      <p className="rs-hint">Primero decinos el nombre de tu cuenta de Binance (el que aparece en tu perfil). Así reconocemos tus pagos.</p>
      <div className="rs-inline">
        <label className="rs-field">
          <span className="sr-only">Nombre de Binance</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej.: Kevin_T…" autoComplete="off" spellCheck={false} />
        </label>
        <button type="button" className="rs-btn rs-btn-ghost" onClick={save} disabled={busy || name.trim().length < 2}>
          {busy ? "Guardando…" : "Guardar"}
        </button>
      </div>
      <p className="rs-error" role="alert">
        {error}
      </p>
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <div className="rs-step">
      <p className="rs-step-t">
        <span className="rs-step-n">{n}</span> {title}
      </p>
      {children}
    </div>
  );
}

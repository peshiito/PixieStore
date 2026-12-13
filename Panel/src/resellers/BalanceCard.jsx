import { useState } from "react";
import { adminApi, money } from "../adminApi";
import { Segmented } from "../kit";
import { ErrorLine } from "../ui";
import { notify } from "../lib/notify";
import CountUp from "../motion/CountUp";

const KINDS = [
  { value: "topup", label: "Cargar", hint: "Te pagó y le sumás saldo." },
  { value: "withdraw", label: "Retirar", hint: "Le devolvés plata que no gastó y se la restás." },
  { value: "adjust", label: "Ajustar", hint: "Corrección: positivo suma, negativo resta." },
];

/** Saldo del revendedor y movimientos a mano (mientras la carga sea por WhatsApp). */
export default function BalanceCard({ r, canMove, onDone }) {
  const [kind, setKind] = useState("topup");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const n = Number(amount.replace(/[^\d-]/g, "")) || 0;
  const signed = kind === "adjust" ? n : Math.abs(n);
  const after = r.balanceArs + (kind === "withdraw" ? -signed : signed);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await adminApi(`/resellers/${r.id}/balance`, { method: "POST", body: { kind, amountArs: signed, reason: reason.trim() } });
      notify.ok(`${KINDS.find((k) => k.value === kind).label}: ${money(Math.abs(signed))} · ${r.name}`);
      setAmount("");
      setReason("");
      onDone();
    } catch (err) {
      setError(err.code === "INSUFFICIENT_BALANCE" ? "No tiene tanto saldo para restar." : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="adm-card adm-rs-balance o-1">
      <h2>Saldo</h2>
      <strong className="mono adm-rs-balance-big">
        <CountUp>{money(r.balanceArs)}</CountUp>
      </strong>
      {canMove && (
        <form className="adm-rs-move" onSubmit={submit}>
          <Segmented light label="Tipo de movimiento" value={kind} options={KINDS} onChange={setKind} />
          <p className="adm-hint">{KINDS.find((k) => k.value === kind).hint}</p>
          <label className="adm-field">
            <span>Monto</span>
            <span className="adm-money">
              <span>$</span>
              <input inputMode={kind === "adjust" ? "text" : "numeric"} autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={kind === "adjust" ? "ej.: -500" : "ej.: 20000"} required />
            </span>
          </label>
          <label className="adm-field">
            <span>Motivo (lo ve el revendedor)</span>
            <input autoComplete="off" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="ej.: Transferencia del 13/12" required minLength={3} maxLength={200} />
          </label>
          {n !== 0 && <p className="adm-hint">Queda en <strong className={after < 0 ? "is-neg" : ""}>{money(after)}</strong></p>}
          <ErrorLine error={error} />
          <button className="adm-btn adm-btn-primary" disabled={busy || !n || reason.trim().length < 3 || after < 0}>
            {busy ? "Guardando…" : KINDS.find((k) => k.value === kind).label}
          </button>
        </form>
      )}
    </section>
  );
}

import { useEffect, useState } from "react";
import { adminApi, money } from "../adminApi";
import { notify } from "../lib/notify";

/** Cargas por Binance: a dónde mandan los USDT (Binance ID de Ezequiel) y la carga mínima. */
export default function MinTopup() {
  const [saved, setSaved] = useState(null);
  const [value, setValue] = useState("");
  const [pay, setPay] = useState("");
  useEffect(() => {
    adminApi("/resellers/settings")
      .then((s) => {
        setSaved(s);
        setValue(String(s.minTopupArs));
        setPay(s.binancePay ?? "");
      })
      .catch(() => {});
  }, []);
  const n = Number(value) || 0;
  const changed = saved && (n !== saved.minTopupArs || pay.trim() !== (saved.binancePay ?? ""));
  const save = (e) => {
    e.preventDefault();
    adminApi("/resellers/settings", { method: "PATCH", body: { minTopupArs: n, binancePay: pay.trim() } })
      .then((s) => {
        setSaved(s);
        notify.ok(s.binancePay ? `Guardado: mínimo ${money(n)}` : "Guardado. Sin Binance ID las cargas por Binance quedan apagadas");
      })
      .catch((err) => notify.error(err.message));
  };
  if (saved === null) return null;
  return (
    <form className="adm-card adm-rs-min adm-rs-topup-set" onSubmit={save}>
      <span>
        <strong>Cargas de saldo por Binance</strong>
        <small>Tu Binance ID (está en tu perfil de la app), al que mandan los USDT. Vacío = el portal solo ofrece WhatsApp.</small>
      </span>
      <label className="adm-field">
        <span>Tu Binance ID</span>
        <input value={pay} onChange={(e) => setPay(e.target.value)} placeholder="Ej.: 123456789" autoComplete="off" spellCheck={false} />
      </label>
      <label className="adm-field">
        <span>Carga mínima</span>
        <span className="adm-money">
          <span>$</span>
          <input inputMode="numeric" aria-label="Carga mínima" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
        </span>
      </label>
      <button className="adm-btn adm-btn-ghost" disabled={!n || !changed}>
        Guardar
      </button>
    </form>
  );
}

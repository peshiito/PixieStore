import { useEffect, useState } from "react";
import { adminApi, money } from "../adminApi";
import { notify } from "../lib/notify";

/** Carga mínima de saldo (se usará cuando la carga sea automática). */
export default function MinTopup() {
  const [saved, setSaved] = useState(null);
  const [value, setValue] = useState("");
  useEffect(() => {
    adminApi("/resellers/settings")
      .then((s) => {
        setSaved(s.minTopupArs);
        setValue(String(s.minTopupArs));
      })
      .catch(() => {});
  }, []);
  const n = Number(value) || 0;
  const save = (e) => {
    e.preventDefault();
    adminApi("/resellers/settings", { method: "PATCH", body: { minTopupArs: n } })
      .then(() => {
        setSaved(n);
        notify.ok(`Carga mínima: ${money(n)}`);
      })
      .catch((err) => notify.error(err.message));
  };
  if (saved === null) return null;
  return (
    <form className="adm-card adm-rs-min" onSubmit={save}>
      <span>
        <strong>Carga mínima de saldo</strong>
        <small>Lo menos que puede cargar un revendedor por vez.</small>
      </span>
      <label className="adm-money">
        <span>$</span>
        <input inputMode="numeric" aria-label="Carga mínima" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} />
      </label>
      <button className="adm-btn adm-btn-ghost" disabled={!n || n === saved}>
        Guardar
      </button>
    </form>
  );
}

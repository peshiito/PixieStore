import { useState } from "react";
import { ErrorLine } from "../ui";

const EMPTY = { username: "", name: "", whatsapp: "", email: "", notes: "" };

/** Datos de una cuenta. Sin `initial` es el alta (con usuario); con `initial`, la edición. */
export default function AccountForm({ initial, onSubmit, submitLabel, busyLabel }) {
  const [f, setF] = useState(() => ({ ...EMPTY, ...(initial ?? {}), email: initial?.email ?? "", notes: initial?.notes ?? "" }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = { name: f.name, whatsapp: f.whatsapp, email: f.email.trim() || null, notes: f.notes.trim() || null };
      await onSubmit(initial ? body : { ...body, username: f.username });
      if (!initial) setF(EMPTY);
    } catch (err) {
      setError(err.code === "VALIDATION_ERROR" ? "Revisá los datos: el usuario va de 3 a 40 letras o números, y el WhatsApp con al menos 6 números." : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="adm-form adm-rs-form" onSubmit={submit}>
      {!initial && (
        <label className="adm-field">
          <span>Usuario (con eso entra)</span>
          <input name="username" autoComplete="off" spellCheck={false} placeholder="ej.: juan.cargas" value={f.username} onChange={set("username")} required />
        </label>
      )}
      <label className="adm-field">
        <span>Nombre</span>
        <input name="name" autoComplete="off" value={f.name} onChange={set("name")} required />
      </label>
      <label className="adm-field">
        <span>WhatsApp</span>
        <input name="whatsapp" type="tel" inputMode="tel" autoComplete="off" placeholder="11 5555-0000" value={f.whatsapp} onChange={set("whatsapp")} required />
      </label>
      <label className="adm-field">
        <span>Email (opcional)</span>
        <input name="email" type="email" autoComplete="off" spellCheck={false} value={f.email} onChange={set("email")} />
      </label>
      <label className="adm-field adm-rs-wide">
        <span>Nota interna (el revendedor no la ve)</span>
        <textarea name="notes" rows={2} maxLength={300} value={f.notes} onChange={set("notes")} />
      </label>
      <ErrorLine error={error} />
      <button className="adm-btn adm-btn-primary" disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </button>
    </form>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "../lib/notify";
import { revApi } from "./revApi";
import { useSession } from "./session";

const MIN = 10;

// Primera entrada (clave temporal) o cuando Ezequiel le puso una nueva: cambiarla antes de seguir.
export default function ChangePassword() {
  const { me, refresh } = useSession();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current: "", next: "", again: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const err = {};
    if (!form.current) err.current = "Escribí la contraseña que te pasó Ezequiel.";
    if (form.next.length < MIN) err.next = `Tiene que tener al menos ${MIN} caracteres.`;
    else if (form.next === form.current) err.next = "Tiene que ser distinta de la actual.";
    else if (form.next !== form.again) err.again = "No coincide con la nueva.";
    setErrors(err);
    if (Object.keys(err).length || busy) return;
    setBusy(true);
    try {
      await revApi("/me/password", { method: "POST", body: { current: form.current, next: form.next } });
      await refresh();
      notify.ok("Listo, ya tenés tu contraseña nueva");
      navigate("/revendedores/inicio", { replace: true });
    } catch (ex) {
      setErrors(ex.status === 401 || ex.code === "INVALID_CREDENTIALS" ? { current: "La contraseña actual no es esa." } : { form: ex.message });
      setBusy(false);
    }
  }

  return (
    <div className="rs-wrap rs-narrow">
      <form className="rs-card rs-in" style={{ "--i": 0 }} onSubmit={submit} noValidate>
        <p className="rs-kicker">Hola, {me?.name}</p>
        <h1 className="rs-h2">Elegí tu contraseña</h1>
        <p className="rs-muted">
          {me?.mustChangePassword
            ? "Entraste con una contraseña temporal. Cambiala para empezar a comprar."
            : "Al cambiarla se cierran tus otras sesiones."}
        </p>
        <Field label="Contraseña actual" name="current" auto="current-password" value={form.current} onChange={set("current")} error={errors.current} />
        <Field label="Contraseña nueva" name="new-password" auto="new-password" value={form.next} onChange={set("next")} error={errors.next} hint={`Al menos ${MIN} caracteres.`} />
        <Field label="Repetí la nueva" name="new-password-again" auto="new-password" value={form.again} onChange={set("again")} error={errors.again} />
        <p className="rs-error" role="alert">
          {errors.form}
        </p>
        <button className="rs-btn rs-btn-main" disabled={busy}>
          {busy ? "Guardando…" : "Guardar contraseña"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, name, auto, value, onChange, error, hint }) {
  return (
    <label className={`rs-field ${error ? "has-error" : ""}`}>
      <span>{label}</span>
      <input type="password" name={name} autoComplete={auto} value={value} onChange={onChange} aria-invalid={Boolean(error)} />
      {error ? <small className="rs-error">{error}</small> : hint && <small className="rs-hint">{hint}</small>}
    </label>
  );
}

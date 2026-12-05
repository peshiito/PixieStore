import { useState } from "react";
import { adminApi } from "../adminApi";
import Icon from "../components/Icon";

export default function Login({ onDone }) {
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminApi("/auth/login", { method: "POST", body: f });
      onDone();
    } catch (err) {
      setError(err.code === "RATE_LIMITED" ? err.message : err.code === "INVALID_CREDENTIALS" ? "Email o contraseña incorrectos." : "No pudimos conectarnos. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="adm adm-login">
      <form className="adm-card adm-login-card" onSubmit={submit}>
        <img src="/logo-pixie-eze-sm.webp" alt="Pixie y Eze Recargas" width="110" height="80" />
        <h1>Panel</h1>
        <p className="adm-login-sub">Entrá con tu usuario del equipo.</p>
        <label className="adm-field">
          <span>Email</span>
          <input type="email" name="email" autoComplete="username" spellCheck={false} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        </label>
        <label className="adm-field">
          <span>Contraseña</span>
          <span className="adm-pass">
            <input type={show ? "text" : "password"} name="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Ocultar contraseña" : "Ver contraseña"} aria-pressed={show}>
              <Icon name={show ? "eyeOff" : "eye"} size={18} />
            </button>
          </span>
        </label>
        {error && (
          <p className="adm-login-error" role="alert">
            <Icon name="alert" size={16} /> {error}
          </p>
        )}
        <button className="adm-btn adm-btn-primary adm-btn-block" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
        <p className="adm-login-foot">¿Olvidaste la contraseña? Pedísela al dueño.</p>
      </form>
    </div>
  );
}

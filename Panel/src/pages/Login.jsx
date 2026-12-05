import { useState } from "react";
import { adminApi } from "../adminApi";
import { ErrorLine } from "../ui";

export default function Login({ onDone }) {
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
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
        <img src="/logo-pixie-eze-sm.webp" alt="Pixie y Eze Recargas" width="96" height="70" />
        <h1>Panel</h1>
        <label className="adm-field">
          <span>Email</span>
          <input type="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        </label>
        <label className="adm-field">
          <span>Contraseña</span>
          <input type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        </label>
        <ErrorLine error={error} />
        <button className="adm-btn adm-btn-primary adm-btn-block" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}

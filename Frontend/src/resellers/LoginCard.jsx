import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { revApi, waLink } from "./revApi";
import { useSession } from "./session";

function Eye({ off }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

/** Formulario de entrada. `aside` = botón extra (en el celular: pasar a "¿Querés ser revendedor?"). */
export default function LoginCard({ aside, inert }) {
  const { refresh } = useSession();
  const navigate = useNavigate();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!form.login.trim() || !form.password) return setError("Completá tu usuario y tu contraseña.");
    setBusy(true);
    setError("");
    try {
      const r = await revApi("/auth/login", { method: "POST", body: form });
      await refresh();
      navigate(r.mustChangePassword ? "/revendedores/clave" : "/revendedores/inicio", { replace: true });
    } catch (err) {
      setError(err.status === 422 ? "Completá tu usuario y tu contraseña." : err.message);
      setBusy(false);
    }
  }

  return (
    <form className="rs-card rs-login" onSubmit={submit} noValidate aria-labelledby="login-t" inert={inert}>
      <h2 id="login-t" className="rs-h2">
        Entrá a tu cuenta
      </h2>
      <p className="rs-muted">Con tu usuario o tu email.</p>
      <label className="rs-field">
        <span>Usuario o email</span>
        <input name="username" autoComplete="username" spellCheck={false} autoCapitalize="none" value={form.login} onChange={set("login")} />
      </label>
      <div className="rs-field">
        <label htmlFor="rs-pass">Contraseña</label>
        <span className="rs-pass">
          <input id="rs-pass" name="password" type={show ? "text" : "password"} autoComplete="current-password" value={form.password} onChange={set("password")} />
          <button type="button" className="rs-eye" onClick={() => setShow((v) => !v)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={show}>
            <Eye off={show} />
          </button>
        </span>
      </div>
      <p className="rs-error" role="alert" aria-live="polite">
        {error}
      </p>
      <button className="rs-btn rs-btn-main" disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
      <a className="rs-link rs-forgot" href={waLink("Hola Eze, me olvidé la contraseña de revendedor. Mi usuario es ")} target="_blank" rel="noreferrer">
        ¿Te olvidaste la contraseña?
      </a>
      {aside}
    </form>
  );
}

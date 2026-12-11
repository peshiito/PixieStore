import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { revApi, waLink } from "./revApi";
import { useSession } from "./session";

const ASK = "Hola Eze, quiero ser revendedor de Pixie y Eze Recargas. Mi nombre es ";

const STEPS = [
  ["chat", "Hablás con Ezequiel", "Le escribís por WhatsApp y arreglan las condiciones."],
  ["user", "Te crea la cuenta", "Te pasa tu usuario y una clave temporal que cambiás al entrar."],
  ["gem", "Cargás saldo y comprás", "Con tu saldo cargás diamantes directo al ID de tus clientes."],
];

const RULES = [
  "Las cuentas las crea solo Ezequiel. No hay registro abierto.",
  "Tus precios son de revendedor y son solo para tu cuenta.",
  "El saldo está en pesos; al lado ves cuánto es en USDT al dólar del día.",
  "Cada compra va a un solo ID de jugador. Revisalo antes de confirmar.",
  "Si una carga falla, el saldo de lo que no se cargó vuelve solo a tu cuenta.",
  "Tus compras y movimientos quedan registrados y Ezequiel los puede ver.",
];

export default function Landing() {
  return (
    <div className="rs-wrap rs-landing">
      <header className="rs-intro-head">
        <p className="rs-kicker">Zona de revendedores</p>
        <h1 className="rs-title">Diamantes a precio de revendedor</h1>
        <p className="rs-lead">
          Comprá con tu saldo y cargá diamantes de Free Fire directo al ID de tus clientes. Sin pagar cada compra por
          separado y sin esperar.
        </p>
      </header>
      <LoginCard />
      <section className="rs-intro" aria-label="Cómo ser revendedor">
        <ol className="rs-steps">
          {STEPS.map(([icon, title, text]) => (
            <li key={title}>
              <span className="rs-step-ic">
                <Icon name={icon} size={18} />
              </span>
              <div>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            </li>
          ))}
        </ol>
        <a className="rs-btn rs-btn-ghost" href={waLink(ASK)} target="_blank" rel="noreferrer">
          <Icon name="chat" size={18} /> Quiero ser revendedor
        </a>
        <details className="rs-rules">
          <summary>
            Condiciones <Icon name="chevronR" size={16} />
          </summary>
          <ul>
            {RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      </section>
    </div>
  );
}

function LoginCard() {
  const { refresh } = useSession();
  const navigate = useNavigate();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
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
    <form className="rs-card rs-login" onSubmit={submit} noValidate>
      <h2>Entrar</h2>
      <label className="rs-field">
        <span>Usuario o email</span>
        <input name="username" autoComplete="username" spellCheck={false} autoCapitalize="none" value={form.login} onChange={set("login")} required />
      </label>
      <label className="rs-field">
        <span>Contraseña</span>
        <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={set("password")} required />
      </label>
      <p className="rs-error" role="alert" aria-live="polite">
        {error}
      </p>
      <button className="rs-btn rs-btn-main" disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
      <a className="rs-link rs-forgot" href={waLink("Hola Eze, me olvidé la contraseña de revendedor. Mi usuario es ")} target="_blank" rel="noreferrer">
        ¿Te olvidaste la contraseña? Pedile una nueva a Ezequiel
      </a>
    </form>
  );
}

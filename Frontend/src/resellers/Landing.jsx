import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { revApi, waLink } from "./revApi";
import { useSession } from "./session";
import { WaIcon } from "./ui";

const ASK = "Hola Eze, quiero ser revendedor de Pixie y Eze Recargas. Mi nombre es ";
const PERKS = ["Precios de revendedor en todos los paquetes", "Saldo en pesos, con su valor en USDT", "Cargás al ID de tus clientes al instante"];

// Entrada al portal: directo a entrar o a pedir una cuenta. Nada más.
export default function Landing() {
  return (
    <div className="rs-wrap rs-portal">
      <header className="rs-portal-head rs-in" style={{ "--i": 0 }}>
        <span className="rs-chip">
          <Icon name="gem" size={13} stroke={2.4} /> Pixie y Eze Recargas
        </span>
        <h1 className="rs-title">Portal de revendedores</h1>
        <p className="rs-lead">Esta es la web para revendedores. Entrá con tu cuenta o, si todavía no tenés, pedísela a Ezequiel.</p>
      </header>
      <div className="rs-portal-cards">
        <LoginCard />
        <section className="rs-card rs-join rs-in" style={{ "--i": 2 }} aria-labelledby="join-t">
          <span className="rs-join-ic">
            <WaIcon size={26} />
          </span>
          <h2 id="join-t" className="rs-h2">
            ¿Querés ser revendedor?
          </h2>
          <p className="rs-muted">Las cuentas las crea Ezequiel. Escribile por WhatsApp, arreglan las condiciones y te pasa tu usuario.</p>
          <ul className="rs-perks">
            {PERKS.map((p) => (
              <li key={p}>
                <Icon name="check" size={16} stroke={2.6} /> {p}
              </li>
            ))}
          </ul>
          <a className="rs-btn rs-btn-wa" href={waLink(ASK)} target="_blank" rel="noreferrer">
            <WaIcon size={20} /> Hablar con Ezequiel
          </a>
        </section>
      </div>
      <Link to="/" className="rs-link rs-back rs-in" style={{ "--i": 3 }}>
        <Icon name="chevronL" size={16} /> Volver a la tienda
      </Link>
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
    <form className="rs-card rs-login rs-in" style={{ "--i": 1 }} onSubmit={submit} noValidate aria-labelledby="login-t">
      <span className="rs-join-ic rs-login-ic">
        <Icon name="lock" size={22} />
      </span>
      <h2 id="login-t" className="rs-h2">
        Iniciar sesión
      </h2>
      <p className="rs-muted">Con el usuario que te pasó Ezequiel.</p>
      <label className="rs-field">
        <span>Usuario o email</span>
        <input name="username" autoComplete="username" spellCheck={false} autoCapitalize="none" value={form.login} onChange={set("login")} />
      </label>
      <label className="rs-field">
        <span>Contraseña</span>
        <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={set("password")} />
      </label>
      <p className="rs-error" role="alert" aria-live="polite">
        {error}
      </p>
      <button className="rs-btn rs-btn-main" disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
      <a className="rs-link rs-forgot" href={waLink("Hola Eze, me olvidé la contraseña de revendedor. Mi usuario es ")} target="_blank" rel="noreferrer">
        ¿Te olvidaste la contraseña?
      </a>
    </form>
  );
}

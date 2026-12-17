import Icon from "../components/Icon";
import { waLink } from "./revApi";
import { useSession } from "./session";
import { PasswordForm } from "./ChangePassword";
import { WaIcon } from "./ui";
import { initials } from "./initials";
import { useEffect, useState } from "react";
import { revApi } from "./revApi";
import { BinanceName } from "./TopupForm";

const RULES = [
  "Tus precios de revendedor son solo para tu cuenta.",
  "El saldo está en pesos; al lado ves cuánto es en USDT al dólar del día.",
  "Cada compra va a un solo ID de jugador. Revisalo antes de confirmar.",
  "Si una carga falla, el saldo de lo que no se cargó vuelve solo.",
  "Tus compras y movimientos quedan registrados y Ezequiel los puede ver.",
];

// Mi cuenta: quién es, cambiar la contraseña, ayuda y condiciones, salir.
export default function Account() {
  const { me, logout } = useSession();
  return (
    <div className="rs-wrap rs-page rs-account">
      <header className="rs-page-head rs-in" style={{ "--i": 0 }}>
        <h1 className="rs-page-t">Mi cuenta</h1>
      </header>
      <div className="rs-account-grid">
        <section className="rs-card rs-profile rs-in" style={{ "--i": 1 }} aria-label="Tu perfil">
          <span className="rs-avatar rs-avatar-lg" aria-hidden="true">
            {initials(me?.name)}
          </span>
          <div>
            <h2 className="rs-h2" translate="no">
              {me?.name}
            </h2>
            <p className="rs-muted">
              Usuario <span className="rs-mono" translate="no">{me?.username}</span>
            </p>
          </div>
          <p className="rs-profile-note">Tu cuenta la administra Ezequiel. Para cambiar tu nombre, WhatsApp o email, escribile.</p>
          <a className="rs-btn rs-btn-wa" href={waLink(`Hola Eze, soy ${me?.name ?? ""} (revendedor). Te escribo por `)} target="_blank" rel="noreferrer">
            <WaIcon size={20} /> Escribirle a Ezequiel
          </a>
        </section>

        <BinanceCard />

        <section className="rs-card rs-in" style={{ "--i": 2 }} aria-labelledby="pw-t">
          <h2 className="rs-h2" id="pw-t">
            Cambiar contraseña
          </h2>
          <p className="rs-muted rs-gap">Al cambiarla se cierran tus sesiones en otros dispositivos.</p>
          <PasswordForm />
        </section>

        <section className="rs-card rs-in" style={{ "--i": 3 }} aria-labelledby="rules-t">
          <h2 className="rs-h2" id="rules-t">
            Condiciones
          </h2>
          <ul className="rs-perks rs-rules-list">
            {RULES.map((r) => (
              <li key={r}>
                <Icon name="check" size={16} stroke={2.6} /> {r}
              </li>
            ))}
          </ul>
          <button className="rs-btn rs-btn-ghost rs-logout" onClick={logout}>
            <Icon name="arrow" size={18} /> Cerrar sesión
          </button>
        </section>
      </div>
    </div>
  );
}

/** Nombre de su cuenta de Binance: con este se reconocen sus cargas (si paga otra cuenta, la revisa Ezequiel). */
function BinanceCard() {
  const [name, setName] = useState(undefined);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    revApi("/topups/info")
      .then((i) => setName(i.binanceName))
      .catch(() => setName(null));
  }, []);
  if (name === undefined) return null;
  return (
    <section className="rs-card rs-in" style={{ "--i": 2 }} aria-labelledby="bn-t">
      <h2 className="rs-h2" id="bn-t">
        Tu cuenta de Binance
      </h2>
      {name && !editing ? (
        <div className="rs-inline rs-gap">
          <p className="rs-binance-now">
            <span className="rs-hint">Cargás saldo desde</span>
            <strong translate="no">{name}</strong>
          </p>
          <button type="button" className="rs-btn rs-btn-ghost" onClick={() => setEditing(true)}>
            Cambiar
          </button>
        </div>
      ) : (
        <BinanceName
          initial={name ?? ""}
          onSaved={(n) => {
            setName(n);
            setEditing(false);
          }}
        />
      )}
    </section>
  );
}

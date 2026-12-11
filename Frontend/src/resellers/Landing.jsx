import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { m } from "motion/react";
import Icon from "../components/Icon";
import { waLink } from "./revApi";
import { WaIcon } from "./ui";
import LoginCard from "./LoginCard";

const ASK = "Hola Eze, quiero ser revendedor de Pixie y Eze Recargas. Mi nombre es ";
const PERKS = [
  ["Precio de revendedor", "en todos los paquetes"],
  ["Saldo en pesos", "y lo ves también en USDT"],
  ["Cargas al instante", "al ID de cada cliente"],
];

function useWide() {
  const q = "(min-width: 900px)";
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

function JoinCard({ aside, inert }) {
  return (
    <section className="rs-card rs-join" aria-labelledby="join-t" inert={inert}>
      <img className="rs-join-art" src="/personaje.webp" alt="" width="1000" height="1007" loading="lazy" />
      <h2 id="join-t" className="rs-h2">
        ¿Querés ser revendedor?
      </h2>
      <p className="rs-muted">Escribinos y te armamos la cuenta.</p>
      <ul className="rs-perks">
        {PERKS.map(([t, d]) => (
          <li key={t}>
            <Icon name="check" size={16} stroke={2.6} />
            <span>
              <strong>{t}</strong> {d}
            </span>
          </li>
        ))}
      </ul>
      <a className="rs-btn rs-btn-wa" href={waLink(ASK)} target="_blank" rel="noreferrer">
        <WaIcon size={20} /> Hablar con Ezequiel
      </a>
      {aside}
    </section>
  );
}

// En el celular las dos tarjetas están apiladas: la de atrás asoma arriba y se cambian con un botón.
const SPRING = { type: "spring", duration: 0.5, bounce: 0.18 };
const pose = (front) => (front ? { y: 0, scale: 1, opacity: 1 } : { y: -22, scale: 0.92, opacity: 0.55 });

function Deck() {
  const [join, setJoin] = useState(false);
  const swap = (label, to) => (
    <button type="button" className="rs-swap" onClick={() => setJoin(to)}>
      {label}
    </button>
  );
  return (
    <div className="rs-deck">
      <m.div className="rs-deck-card" style={{ zIndex: join ? 1 : 2 }} animate={pose(!join)} transition={SPRING}>
        <LoginCard inert={join} aside={swap("¿Querés ser revendedor? Mirá los beneficios", true)} />
      </m.div>
      <m.div className="rs-deck-card" style={{ zIndex: join ? 2 : 1 }} initial={false} animate={pose(join)} transition={SPRING}>
        <JoinCard inert={!join} aside={swap("Ya tengo una cuenta", false)} />
      </m.div>
    </div>
  );
}

export default function Landing() {
  const wide = useWide();
  return (
    <div className="rs-wrap rs-portal">
      <header className="rs-portal-head rs-in" style={{ "--i": 0 }}>
        <h1 className="rs-title">Portal de revendedores</h1>
      </header>
      <div className="rs-in" style={{ "--i": 1, width: "100%", display: "grid", justifyItems: "center" }}>
        {wide ? (
          <div className="rs-portal-cards">
            <LoginCard />
            <JoinCard />
          </div>
        ) : (
          <Deck />
        )}
      </div>
      <Link to="/" className="rs-link rs-back rs-in" style={{ "--i": 2 }}>
        <Icon name="chevronL" size={16} /> Volver a la tienda
      </Link>
    </div>
  );
}

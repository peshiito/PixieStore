import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MedusaHero from "../components/MedusaHero";
import Kraken from "../components/Kraken";
import ScrollDissolve from "../components/ScrollDissolve";
import { Seaweed } from "../components/Tentacles";
import Icon, { Star } from "../components/Icon";
import { PACKS, REVIEWS, fmtAmount, money } from "../data/catalog";
import { useStore } from "../state/store";
import useReveal from "../hooks/useReveal";
import "./Home.css";

function Reviews() {
  const ref = useReveal();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % REVIEWS.length), 5200);
    return () => clearInterval(id);
  }, [paused]);
  const r = REVIEWS[i];
  return (
    <section className="reviews reveal" ref={ref} aria-labelledby="rev-title" data-band="reviews">
      <div className="container sec-in">
        <h2 id="rev-title" className="sec-title" data-fx>
          Lo que dicen
        </h2>
        <p className="sec-stars" data-fx>
          {Array.from({ length: 5 }).map((_, k) => (
            <Star key={k} size={22} />
          ))}
          <span>
            <strong>4,9</strong> · 312 reseñas
          </span>
        </p>
        <div
          className="rev-card"
          data-fx
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <span className="rev-av" aria-hidden="true">
            <Icon name="user" size={26} />
          </span>
          <figure key={r.id} className="rev-body">
            <blockquote>“{r.text}”</blockquote>
            <figcaption>
              — {r.name} · compró {fmtAmount(r.pack)} diamantes
            </figcaption>
          </figure>
        </div>
        <div className="rev-dots" data-fx role="group" aria-label="Elegir reseña">
          {REVIEWS.map((rv, k) => (
            <button
              key={rv.id}
              className={k === i ? "on" : ""}
              aria-label={`Reseña de ${rv.name}`}
              aria-pressed={k === i}
              onClick={() => {
                setI(k);
                setPaused(true);
              }}
            >
              <span />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Packs() {
  const ref = useReveal();
  const { add, items } = useStore();
  const inCart = (id) => items.find((it) => it.id === id)?.qty || 0;
  return (
    <section id="paquetes" className="packs reveal" ref={ref} aria-labelledby="packs-title" data-band="packs">
      <div className="container sec-in">
        <h2 id="packs-title" className="sec-title" data-fx>
          Elegí tu paquete
        </h2>
        <p className="sec-sub" data-fx>Precios finales en pesos. Se acredita directo en tu ID.</p>
        <ul className="pack-list">
          {PACKS.map((p) => {
            const q = inCart(p.id);
            return (
              <li key={p.id} className={`pack ${p.popular ? "pack-hot" : ""}`} data-fx>
                {p.popular && <em className="pack-tag">Más pedido</em>}
                <Icon name="gem" size={22} className="pack-gem" />
                <span className="pack-amount">
                  {fmtAmount(p.amount)} <small>diamantes</small>
                </span>
                <span className="pack-price">{money(p.price)}</span>
                <button
                  className="pack-add"
                  onClick={() => add(p.id)}
                  aria-label={`Agregar ${fmtAmount(p.amount)} diamantes por ${money(p.price)}`}
                >
                  {q > 0 ? <span className="pack-q">{q}</span> : <Icon name="plus" size={20} stroke={2.6} />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="sec-note" data-fx>
          <Icon name="zap" size={15} /> Se acredita en 1–3 minutos después del pago
        </p>
      </div>
    </section>
  );
}

function Seabed() {
  return (
    <div className="seabed" aria-hidden="true">
      <Seaweed side="left" height={200} />
      <Seaweed side="right" height={170} />
      <svg className="rocks" viewBox="0 0 1440 220" preserveAspectRatio="none">
        <path d="M0 110 C 120 70 200 90 280 120 S 420 80 520 118 S 760 150 900 112 S 1160 70 1270 104 S 1400 90 1440 100 V220 H0Z" fill="#0a3550" />
        <path d="M0 160 C 180 130 340 150 520 160 S 900 182 1100 150 S 1340 140 1440 150 V220 H0Z" fill="#082c42" />
      </svg>
      {["g1", "g2", "g3", "g4", "g5"].map((g) => (
        <span key={g} className={`buried ${g}`}>
          <Icon name="gem" size={22} />
        </span>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="home">
      <Kraken />
      <MedusaHero />
      <Reviews />
      <Packs />
      <Seabed />
      <ScrollDissolve />
      <footer className="footer">
        <div className="container footer-in">
          <p className="footer-line">
            <span>Pixie Store · Pagos con Chytapay</span>
          </p>
          <nav className="footer-links" aria-label="Ayuda">
            <Link to="/seguir">Seguir mi pedido</Link>
            <a href="https://wa.me/" target="_blank" rel="noreferrer">
              Soporte por WhatsApp
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MedusaHero from "../components/MedusaHero";
import JellyField from "../components/JellyField";
import ScrollDissolve from "../components/ScrollDissolve";
import Wrecks from "../components/Wrecks";
import { Seaweed } from "../components/Seaweed";
import Icon, { Star } from "../components/Icon";
import { PACKS, REVIEWS, fmtAmount, money } from "../data/catalog";
import { useStore } from "../state/store";
import "./Home.css";

function Reviews() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % REVIEWS.length), 5200);
    return () => clearInterval(id);
  }, [paused]);
  const r = REVIEWS[i];
  return (
    <section className="reviews" aria-labelledby="rev-title" data-band="reviews">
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
  const { add, items } = useStore();
  const inCart = (id) => items.find((it) => it.id === id)?.qty || 0;
  return (
    <section id="paquetes" className="packs" aria-labelledby="packs-title" data-band="packs">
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

const STEPS = [
  { icon: "gem", title: "Elegí tu paquete", text: "Sumá al carrito los diamantes que quieras. Los precios ya son finales." },
  { icon: "gamepad", title: "Pegá tu ID de jugador", text: "Lo encontrás en Free Fire tocando tu avatar. No hace falta tu contraseña ni crear cuenta." },
  { icon: "zap", title: "Pagás y te llega", text: "Pagás con Chytapay y la recarga entra sola en 1 a 3 minutos. Te avisamos cuando está." },
];

function HowItWorks() {
  return (
    <section className="how" aria-labelledby="how-title" data-band="how">
      <div className="container sec-in">
        <h2 id="how-title" className="sec-title" data-fx>
          Cómo funciona
        </h2>
        <p className="sec-sub" data-fx>
          Tres pasos y listo. Sin vueltas.
        </p>
        <ol className="how-list">
          {STEPS.map((st, k) => (
            <li key={st.title} className="how-step" data-fx>
              <span className="how-num" aria-hidden="true">
                {k + 1}
              </span>
              <span className="how-ic" aria-hidden="true">
                <Icon name={st.icon} size={26} />
              </span>
              <h3>{st.title}</h3>
              <p>{st.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PERKS = [
  { icon: "zap", title: "Entrega automática", text: "Sin esperar a que alguien conteste." },
  { icon: "user", title: "Sin cuenta", text: "Solo tu ID de jugador." },
  { icon: "lock", title: "Pago seguro", text: "Cobramos con Chytapay." },
  { icon: "chat", title: "Soporte real", text: "Te respondemos por WhatsApp." },
];

function Perks() {
  return (
    <section className="perks" aria-label="Por qué Pixie Store">
      <ul className="container perk-list">
        {PERKS.map((pk) => (
          <li key={pk.title} className="perk" data-fx>
            <Icon name={pk.icon} size={22} />
            <span>
              <strong>{pk.title}</strong>
              <small>{pk.text}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FAQ = [
  { q: "¿Dónde encuentro mi ID de jugador?", a: "Abrí Free Fire y tocá tu avatar arriba a la izquierda. El número que aparece debajo de tu nombre es tu ID: copialo y pegalo al comprar." },
  { q: "¿Cuánto tarda en llegar?", a: "Normalmente entre 1 y 3 minutos después de que se confirma el pago. Podés seguir el estado con tu número de pedido." },
  { q: "¿Qué pasa si puse mal el ID?", a: "Escribinos por WhatsApp con tu número de pedido antes de que se acredite y lo revisamos con vos." },
  { q: "¿Cómo pago?", a: "Por ahora con Chytapay. Pronto vamos a sumar más medios de pago." },
  { q: "¿Necesito darles mi contraseña?", a: "No, nunca. Solo usamos tu ID de jugador para mandar la recarga. Si alguien te pide la contraseña, no es Pixie Store." },
];

function Faq() {
  return (
    <section id="ayuda" className="faq" aria-labelledby="faq-title">
      <div className="container sec-in">
        <h2 id="faq-title" className="sec-title" data-fx>
          Preguntas frecuentes
        </h2>
        <div className="faq-list">
          {FAQ.map((f) => (
            <details key={f.q} className="faq-item" data-fx>
              <summary>
                <span>{f.q}</span>
                <Icon name="plus" size={18} stroke={2.6} className="faq-ic" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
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
      <JellyField />
      <MedusaHero />
      <Reviews />
      <Packs />
      <div className="abyss">
        <Wrecks />
        <HowItWorks />
        <Perks />
        <Faq />
        <Seabed />
      </div>
      <ScrollDissolve />
      <footer className="footer">
        <div className="container footer-in">
          <div className="footer-brand">
            <img src="/logo.webp" alt="" width="48" height="48" />
            <span>
              <strong>Pixie Store</strong>
              <small>Diamantes para Free Fire, directo a tu ID.</small>
            </span>
          </div>
          <nav className="footer-cols" aria-label="Pie de página">
            <div>
              <h3>Tienda</h3>
              <a href="#paquetes">Paquetes</a>
              <Link to="/seguir">Seguir mi pedido</Link>
              <a href="#ayuda">Cómo encontrar mi ID</a>
            </div>
            <div>
              <h3>Ayuda</h3>
              <a href="#ayuda">Preguntas frecuentes</a>
              <a href="https://wa.me/" target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </div>
            <div>
              <h3>Legal</h3>
              <a href="#">Términos y condiciones</a>
              <a href="#">Privacidad</a>
            </div>
          </nav>
          <div className="footer-pay">
            <span className="pay-chip">
              <Icon name="lock" size={14} /> Pagos con Chytapay
            </span>
            <span className="pay-chip">
              <Icon name="zap" size={14} /> Entrega en 1–3 min
            </span>
          </div>
          <p className="footer-legal">
            © 2026 Pixie Store. No estamos afiliados a Garena ni a Free Fire; las marcas son de sus dueños.
          </p>
        </div>
      </footer>
    </main>
  );
}

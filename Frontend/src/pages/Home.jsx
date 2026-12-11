import { useEffect, useState } from "react";
import { PacksSk } from "../components/Skeleton";
import { Link } from "react-router-dom";
import MedusaHero from "../components/MedusaHero";
import JellyField from "../components/JellyField";
import ScrollDissolve from "../components/ScrollDissolve";
import Wrecks from "../components/Wrecks";
import { Seaweed } from "../components/Seaweed";
import Icon, { Star } from "../components/Icon";
import { REVIEWS, fmtAmount, money } from "../data/catalog";
import { useStore } from "../state/store";
import { api } from "../lib/api";
import { FAQ } from "../data/faq";
import SlidingNumber from "../motion/SlidingNumber";
import JellyAvatar from "../components/JellyAvatar";
import CharacterDots from "../components/CharacterDots";
import { m } from "motion/react";
import { BUSINESS } from "../data/business";
import "./Home.css";

/** Reseñas reales publicadas (con texto); si todavía no hay, las de ejemplo. */
function useReviews() {
  const [data, setData] = useState({ list: REVIEWS, average: 4.9, count: 312 });
  useEffect(() => {
    api("/reviews")
      .then(({ reviews, average, count }) => {
        const list = reviews.filter((r) => r.text).map((r) => ({ id: r.id, name: r.name, text: r.text, pack: r.diamonds }));
        if (list.length) setData({ list, average, count });
      })
      .catch(() => {
        /* sin API: quedan las de ejemplo */
      });
  }, []);
  return data;
}

function Reviews() {
  const { list, average, count } = useReviews();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % list.length), 5200);
    return () => clearInterval(id);
  }, [paused, list.length]);
  const r = list[i % list.length];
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
            <strong>{String(average ?? 5).replace(".", ",")}</strong> · {count} {count === 1 ? "reseña" : "reseñas"}
          </span>
        </p>
        <div
          className="rev-card"
          data-fx
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <span className="rev-av" aria-hidden="true">
            <JellyAvatar key={r.name} name={r.name} />
          </span>
          <m.figure
            key={r.id}
            className="rev-body"
            drag={list.length > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            dragSnapToOrigin
            onDragStart={() => setPaused(true)}
            onDragEnd={(_, info) => {
              const dx = info.offset.x + info.velocity.x * 0.2;
              if (Math.abs(dx) > 50) setI((n) => (n + (dx < 0 ? 1 : list.length - 1)) % list.length);
            }}
          >
            <blockquote>“{r.text}”</blockquote>
            <figcaption>
              — {r.name} · compró {fmtAmount(r.pack)} diamantes
            </figcaption>
          </m.figure>
        </div>
        <div className="rev-dots" data-fx role="group" aria-label="Elegir reseña">
          {list.map((rv, k) => (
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
  const { add, drop, remove, items, packs, packsReady } = useStore();
  const inCart = (id) => items.find((it) => it.id === id)?.qty || 0;
  return (
    <section id="paquetes" className="packs" aria-labelledby="packs-title" data-band="packs">
      <div className="container sec-in">
        <h2 id="packs-title" className="sec-title" data-fx>
          Elegí tu paquete
        </h2>
        <p className="sec-sub" data-fx>Precios finales en pesos. Se acredita directo en tu ID.</p>
        <ul className="pack-list" aria-busy={!packsReady}>
          {!packsReady && <PacksSk count={packs.length} />}
          {packsReady && packs.map((p) => {
            const q = inCart(p.id);
            const off = p.available === false;
            return (
              <li key={p.id} className={`pack ${p.popular && !off ? "pack-hot" : ""} ${off ? "pack-off" : ""} ${q > 0 && !off ? "has-q" : ""}`} data-fx>
                {p.popular && !off && <em className="pack-tag">Más pedido</em>}
                <img className="pack-photo" src="/diamantes.webp" alt="" width="52" height="52" loading="lazy" decoding="async" />
                <span className="pack-amount">
                  {fmtAmount(p.amount)} <small>diamantes</small>
                </span>
                {off ? (
                  <span className="pack-price pack-soldout">
                    <strong>Sin stock</strong>
                    <small>{money(p.price)}</small>
                  </span>
                ) : (
                  <span className="pack-price">{money(p.price)}</span>
                )}
                {off ? (
                  q > 0 ? (
                    <button className="pack-add pack-drop" onClick={() => drop(p.id)} aria-label={`Sacar ${fmtAmount(p.amount)} diamantes del carrito: no hay stock`}>
                      <Icon name="x" size={18} stroke={2.6} />
                    </button>
                  ) : (
                    <span className="pack-add pack-wait" role="img" aria-label={`${fmtAmount(p.amount)} diamantes: sin stock por ahora`}>
                      <Icon name="clock" size={18} />
                    </span>
                  )
                ) : (
                  <span className="pack-ctrl">
                    {q > 0 && (
                      <button className="pack-sub" onClick={() => remove(p.id)} aria-label={`Sacar uno de ${fmtAmount(p.amount)} diamantes (tenés ${q})`}>
                        <Icon name="minus" size={18} stroke={2.8} />
                      </button>
                    )}
                    <button className="pack-add" onClick={() => add(p.id)} aria-label={q > 0 ? `Sumar otro de ${fmtAmount(p.amount)} diamantes (tenés ${q})` : `Agregar ${fmtAmount(p.amount)} diamantes por ${money(p.price)}`}>
                      {q > 0 ? (
                        <span className="pack-q">
                          <SlidingNumber value={q} />
                        </span>
                      ) : (
                        <Icon name="plus" size={20} stroke={2.6} />
                      )}
                    </button>
                  </span>
                )}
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
  { tile: "photo", title: "Elegí tu paquete", text: "Sumá al carrito los diamantes que quieras. Los precios ya son finales." },
  { tile: "id", title: "Pegá tu ID de jugador", text: "Lo encontrás en Free Fire tocando tu avatar. No hace falta tu contraseña ni crear cuenta." },
  { tile: "time", title: "Pagás y te llega", text: "Pagás con Chytapay y la recarga entra sola en 1 a 3 minutos. Te avisamos cuando está." },
];

/** Lo que muestra cada paso: el paquete real, cómo se ve un ID y cuánto tarda. */
function StepTile({ kind }) {
  if (kind === "photo")
    return (
      <span className="how-ic how-photo" aria-hidden="true">
        <img src="/diamantes.webp" alt="" width="52" height="52" loading="lazy" />
      </span>
    );
  if (kind === "id")
    return (
      <span className="how-ic how-id" aria-hidden="true">
        <b>ID</b>
        <small>
          123•••789<i />
        </small>
      </span>
    );
  return (
    <span className="how-ic how-time" aria-hidden="true">
      <b>1–3</b>
      <small>min</small>
    </span>
  );
}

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
              <StepTile kind={st.tile} />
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
  { value: "1–3 min", title: "Entrega automática", text: "La recarga sale sola apenas se acredita el pago, también de madrugada." },
  { value: "Solo tu ID", title: "Sin cuenta", text: "Nunca te pedimos la contraseña de Free Fire ni que te registres." },
  { value: "Chytapay", title: "Pago seguro", text: "Si un pago no cierra, lo revisamos a mano antes de cargar." },
  { value: "WhatsApp", title: "Soporte real", text: "Te contesta una persona, no un bot.", link: true },
];

function Perks() {
  return (
    <section className="perks" aria-label="Por qué Pixie y Eze">
      <ul className="container perk-list">
        {PERKS.map((pk) => (
          <li key={pk.title} className="perk" data-fx>
            <span className="perk-value">{pk.value}</span>
            <strong>{pk.title}</strong>
            <small>{pk.text}</small>
            {pk.link && (
              <a className="perk-link" href={BUSINESS.whatsappUrl} target="_blank" rel="noreferrer">
                Escribinos <Icon name="chevronR" size={14} stroke={2.6} />
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** true en pantallas anchas (los costados quedan vacíos y hay lugar para el personaje). */
function useWide(min) {
  const q = `(min-width: ${min}px) and (hover: hover)`;
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return wide;
}

function Faq() {
  const wide = useWide(1180);
  return (
    <section id="ayuda" className="faq" aria-labelledby="faq-title">
      {wide && <CharacterDots className="faq-char" width={340} />}
      <div className="container sec-in">
        <h2 id="faq-title" className="sec-title" data-fx>
          Preguntas frecuentes
        </h2>
        <div className="faq-list">
          {FAQ.slice(0, 5).map((f) => (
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
            <img src="/logo-pixie-eze.webp" alt="Pixie y Eze Recargas" width="900" height="662" loading="lazy" />
            <small>Diamantes para Free Fire, directo a tu ID.</small>
          </div>
          <nav className="footer-cols" aria-label="Pie de página">
            <div>
              <h3>Tienda</h3>
              <a href="#paquetes">Paquetes</a>
              <Link to="/seguir">Seguir mi pedido</Link>
              <Link to="/ayuda#id">Cómo encontrar mi ID</Link>
              <Link to="/revendedores">Revendedores</Link>
            </div>
            <div>
              <h3>Ayuda</h3>
              <Link to="/ayuda">Centro de ayuda</Link>
              <Link to="/devoluciones">Devoluciones</Link>
              <a href={BUSINESS.whatsappUrl} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            </div>
            <div>
              <h3>Legal</h3>
              <Link to="/terminos">Términos y condiciones</Link>
              <Link to="/privacidad">Privacidad</Link>
            </div>
          </nav>
          <div className="footer-pay">
            <span className="pay-chip">
              <Icon name="lock" size={14} /> Pagos con Chytapay
            </span>
            <span className="pay-chip">
              <Icon name="zap" size={14} /> Entrega en 1–3 min
            </span>
            <Link className="pay-chip regret" to="/arrepentimiento">
              <Icon name="refresh" size={14} stroke={2.4} /> Botón de arrepentimiento
            </Link>
          </div>
          <p className="footer-legal">
            © 2026 Pixie y Eze Recargas. No estamos afiliados a Garena ni a Free Fire; las marcas son de sus dueños.
          </p>
        </div>
      </footer>
    </main>
  );
}

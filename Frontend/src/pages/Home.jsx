import { Link } from "react-router-dom";
import MedusaHero from "../components/MedusaHero";
import { TentacleTrail, Seaweed } from "../components/Tentacles";
import Icon, { Star } from "../components/Icon";
import { PACKS, REVIEWS, fmtAmount, money } from "../data/catalog";
import { useStore } from "../state/store";
import useReveal from "../hooks/useReveal";
import "./Home.css";

function Reviews() {
  const ref = useReveal();
  return (
    <section className="reviews reveal" ref={ref} aria-labelledby="rev-title">
      <div className="container">
        <div className="panel rev-panel" data-wrap="tr bl">
          <header className="panel-head">
            <h2 id="rev-title" className="panel-title">
              Lo que dicen
            </h2>
            <p className="score">
              <Star size={18} /> <strong>4,9</strong> de 5 · 312 reseñas
            </p>
          </header>
          <ul className="rev-list">
            {REVIEWS.slice(0, 3).map((r) => (
              <li key={r.id} className="rev">
                <div className="rev-stars" aria-label={`${r.stars} de 5 estrellas`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} filled={i < r.stars} size={17} />
                  ))}
                </div>
                <blockquote className="rev-text">{r.text}</blockquote>
                <p className="rev-who">
                  <span className="rev-av" aria-hidden="true">
                    {r.name[0]}
                  </span>
                  <span>
                    <strong>{r.name}</strong>
                    <small>Compró {fmtAmount(r.pack)} diamantes</small>
                  </span>
                </p>
              </li>
            ))}
          </ul>
          <p className="panel-foot">
            <Icon name="shield" size={15} /> Las dejan clientes después de comprar
          </p>
        </div>
      </div>
    </section>
  );
}

function GemTile({ n }) {
  return (
    <span className={`gem-tile gems-${n}`} aria-hidden="true">
      {Array.from({ length: n }).map((_, k) => (
        <Icon key={k} name="gem" size={n > 2 ? 13 : n === 2 ? 16 : 22} stroke={2.4} />
      ))}
    </span>
  );
}

function Packs() {
  const ref = useReveal();
  const { add, items } = useStore();
  const inCart = (id) => items.find((i) => i.id === id)?.qty || 0;
  return (
    <section id="paquetes" className="packs reveal" ref={ref} aria-labelledby="packs-title">
      <div className="container">
        <div className="panel pack-panel" data-wrap="tr bl">
          <header className="panel-head">
            <h2 id="packs-title" className="panel-title">
              Elegí tu paquete
            </h2>
            <p className="panel-sub">Precios finales en pesos. Se acredita directo en tu ID.</p>
          </header>
          <ul className="pack-list">
            {PACKS.map((p, i) => {
              const q = inCart(p.id);
              return (
                <li key={p.id} className={`pack ${p.popular ? "pack-hot" : ""}`}>
                  <GemTile n={Math.min(5, 1 + Math.floor(i * 0.8))} />
                  <span className="pack-amount">
                    <strong>{fmtAmount(p.amount)}</strong>
                    <small>diamantes{p.popular && <em className="pack-tag">Más pedido</em>}</small>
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
          <p className="panel-foot">
            <Icon name="zap" size={15} /> Se acredita en 1–3 minutos después del pago
          </p>
        </div>
      </div>
    </section>
  );
}

function Seabed() {
  return (
    <div className="seabed" aria-hidden="true">
      <Seaweed side="left" height={230} />
      <Seaweed side="right" height={190} />
      <svg className="dunes" viewBox="0 0 1440 200" preserveAspectRatio="none">
        <path d="M0 120 C 220 60 380 70 560 110 S 900 150 1080 96 S 1340 70 1440 92 V200 H0Z" fill="#0a3550" />
        <path d="M0 160 C 260 120 460 128 700 150 S 1120 170 1440 132 V200 H0Z" fill="#082c42" />
      </svg>
      <span className="buried g1" />
      <span className="buried g2" />
      <span className="buried g3" />
    </div>
  );
}

export default function Home() {
  return (
    <main className="home">
      <TentacleTrail />
      <MedusaHero />
      <div className="home-deep">
        <Reviews />
        <Packs />
        <Seabed />
        <footer className="footer">
          <div className="container footer-in">
            <div className="footer-brand">
              <img src="/logo.webp" alt="" width="44" height="44" />
              <span>
                <strong>Pixie Store</strong>
                <small>Diamantes para Free Fire, al toque.</small>
              </span>
            </div>
            <nav className="footer-links" aria-label="Ayuda">
              <a href="#paquetes">Paquetes</a>
              <Link to="/seguir">Seguir mi pedido</Link>
              <a href="https://wa.me/" target="_blank" rel="noreferrer">
                Soporte por WhatsApp
              </a>
            </nav>
            <p className="footer-pay">
              <Icon name="lock" size={14} /> Pagos con Chytapay · © 2026 Pixie Store
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}

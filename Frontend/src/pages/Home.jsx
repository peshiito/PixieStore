import MedusaHero from "../components/MedusaHero";
import { TentacleCurl, TentacleTrail, Seaweed } from "../components/Tentacles";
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
        <div className="sec-head">
          <h2 id="rev-title" className="section-title">
            Lo que dicen
          </h2>
          <p className="score">
            <Star size={18} /> <strong>4,9</strong> · 312 reseñas
          </p>
        </div>
      </div>
      <div className="rev-track container">
        <TentacleCurl dir={-1} length={170} width={28} className="rev-curl" />
        {REVIEWS.map((r) => (
          <article key={r.id} className="rev-card">
            <div className="rev-stars" aria-label={`${r.stars} de 5 estrellas`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} filled={i < r.stars} />
              ))}
            </div>
            <p className="rev-text">{r.text}</p>
            <p className="rev-who">
              <span className="rev-av" aria-hidden="true">
                {r.name[0]}
              </span>
              <strong>{r.name}</strong> · {fmtAmount(r.pack)} diamantes
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Packs() {
  const ref = useReveal();
  const { add, items } = useStore();
  const inCart = (id) => items.find((i) => i.id === id)?.qty || 0;
  return (
    <section id="paquetes" className="packs reveal" ref={ref} aria-labelledby="packs-title">
      <div className="container">
        <div className="sec-head">
          <div>
            <h2 id="packs-title" className="section-title">
              Elegí tu paquete
            </h2>
            <p className="eyebrow-note">Precios finales en pesos. Se acredita directo en tu ID.</p>
          </div>
        </div>
        <div className="pack-wrap">
          <TentacleCurl dir={-1} length={180} width={28} className="pack-curl" />
        <ul className="pack-list">
          {PACKS.map((p, i) => {
            const gems = Math.min(5, 1 + Math.floor(i * 0.8));
            const q = inCart(p.id);
            return (
              <li key={p.id} className={`pack ${p.popular ? "pack-hot" : ""}`}>
                <span className="pack-gems" aria-hidden="true">
                  {Array.from({ length: gems }).map((_, k) => (
                    <Icon key={k} name="gem" size={16} />
                  ))}
                </span>
                <span className="pack-amount">
                  <strong>{fmtAmount(p.amount)}</strong>
                  <small>diamantes</small>
                  {p.popular && <em className="pack-tag">Más pedido</em>}
                </span>
                <span className="pack-price">{money(p.price)}</span>
                <button
                  className="pack-add"
                  onClick={() => add(p.id)}
                  aria-label={`Agregar ${fmtAmount(p.amount)} diamantes por ${money(p.price)}`}
                >
                  {q > 0 ? <span className="pack-q">{q}</span> : <Icon name="plus" size={20} />}
                </button>
              </li>
            );
          })}
        </ul>
        </div>
        <p className="packs-note">
          <Icon name="zap" size={15} /> Se acredita en 1–3 minutos después del pago.
        </p>
      </div>
      <Seaweed side="left" height={240} />
      <Seaweed side="right" height={200} />
    </section>
  );
}

export default function Home() {
  return (
    <main className="home">
      <MedusaHero />
      <div className="home-deep">
        <TentacleTrail />
        <Reviews />
        <Packs />
        <footer className="footer">
          <div className="container footer-in">
            <span className="footer-brand">Pixie Store</span>
            <span>Pagos con Chytapay · Soporte por WhatsApp</span>
          </div>
        </footer>
      </div>
    </main>
  );
}

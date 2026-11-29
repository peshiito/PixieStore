import { useStore } from "../state/store";
import { PACKS, fmtAmount, money } from "../data/catalog";
import Icon from "./Icon";
import { Link } from "react-router-dom";
import "./MedusaHero.css";

export default function MedusaHero() {
  const { add } = useStore();
  const quick = PACKS.filter((p) => ["110", "572", "1166"].includes(p.id));
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-stage" aria-hidden="true">
        <div className="hero-glow" />
        <div className="hero-medusa">
          <img src="/medusa-top.webp" alt="" width="900" height="515" fetchPriority="high" />
          <span className="orb-glow" />
        </div>
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="spark" style={{ "--i": i }} />
        ))}
      </div>

      <div className="hero-copy container">
        <div className="hero-rating glass">
          <span className="hero-star" aria-hidden="true">★</span>
          <strong>4,9</strong>
          <span>· 312 reseñas</span>
        </div>
        <h1 id="hero-title" className="hero-title">
          Los precios que buscás, <span>con la mejor tienda</span>
        </h1>
        <p className="hero-sub">Elegí tu paquete, pegá tu ID de jugador y la recarga entra sola. Sin crear cuenta.</p>

        <ul className="hero-chips" aria-label="Paquetes rápidos">
          {quick.map((p) => (
            <li key={p.id}>
              <button className={`chip glass ${p.popular ? "chip-hot" : ""}`} onClick={() => add(p.id)}>
                <span className="chip-q">
                  <Icon name="gem" size={14} /> {fmtAmount(p.amount)}
                </span>
                <span className="chip-p">{money(p.price)}</span>
                <span className="sr-only">, agregar al carrito</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="hero-actions">
          <a href="#paquetes" className="btn btn-primary hero-cta">
            Comprar diamantes <Icon name="arrow" size={18} />
          </a>
          <Link to="/seguir" className="btn btn-ghost btn-icon" aria-label="Seguir mi pedido">
            <Icon name="package" size={22} />
          </Link>
        </div>
      </div>
    </section>
  );
}

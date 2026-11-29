import { Link } from "react-router-dom";
import Icon from "./Icon";
import "./MedusaHero.css";

export default function MedusaHero() {
  return (
    <section className="hero" aria-labelledby="hero-title" data-band="hero">
      <div className="hero-rays" aria-hidden="true" />
      <div className="hero-medusa" aria-hidden="true" data-fx>
        <span className="hero-glow" />
        <img src="/medusa-gpt.webp" alt="" width="862" height="1667" fetchPriority="high" />
        <span className="orb-glow" />
      </div>

      <div className="hero-copy container">
        <h1 id="hero-title" className="hero-title" data-fx>
          Los precios que buscás, <span>con la mejor tienda</span>
        </h1>
        <p className="hero-sub" data-fx>Elegí tu paquete, pegá tu ID de jugador y la recarga entra sola. Sin crear cuenta.</p>
        <div className="hero-actions" data-fx>
          <a href="#paquetes" className="btn btn-primary hero-cta">
            <Icon name="gem" size={18} /> Comprar diamantes
          </a>
          <Link to="/seguir" className="hero-track">
            <Icon name="package" size={17} /> Seguir mi pedido
          </Link>
        </div>
      </div>
    </section>
  );
}

import { Link } from "react-router-dom";
import Icon from "./Icon";
import "./MedusaHero.css";

export default function MedusaHero() {
  return (
    <section className="hero" aria-labelledby="hero-title" data-band="hero">
      <div className="hero-rays" aria-hidden="true" />
      <div className="hero-art" data-fx>
        <span className="hero-glow" aria-hidden="true" />
        <img className="hero-echo" src="/personaje.webp" alt="" aria-hidden="true" width="1000" height="1007" />
        <img src="/personaje.webp" alt="El personaje de Pixie y Eze" width="1000" height="1007" fetchPriority="high" />
      </div>

      <div className="hero-copy container">
        <img className="hero-logo" src="/logo-pixie-eze.webp" alt="Pixie y Eze Recargas" width="900" height="662" data-fx />
        <h1 id="hero-title" className="hero-title" data-fx>
          Los precios que buscás, <span>con la mejor tienda</span>
        </h1>
        <p className="hero-sub" data-fx>Elegí tu paquete, pegá tu ID de jugador y la recarga entra sola. Sin crear cuenta.</p>
        <div className="hero-actions" data-fx>
          <a href="#paquetes" className="btn btn-primary hero-cta">
            <img className="hero-cta-gem" src="/favicon.png" alt="" width="22" height="22" /> Comprar diamantes
          </a>
          <div className="hero-links">
            <Link to="/seguir" className="hero-track">
              <Icon name="package" size={17} /> Seguir mi pedido
            </Link>
            <Link to="/revendedores" className="hero-track">
              <Icon name="store" size={17} /> Soy revendedor
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Jelly from "./Jelly";
import Icon from "./Icon";
import "./MedusaHero.css";

const heroWidth = () => (window.innerWidth >= 900 ? Math.min(440, window.innerWidth * 0.34) : Math.min(window.innerWidth * 0.8, 340));

export default function MedusaHero() {
  const [w, setW] = useState(heroWidth);
  useEffect(() => {
    const on = () => setW(heroWidth());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return (
    <section className="hero" aria-labelledby="hero-title" data-band="hero">
      <div className="hero-rays" aria-hidden="true" />
      <div className="hero-medusa" aria-hidden="true" data-fx style={{ "--mw": `${Math.round(w)}px` }}>
        <span className="hero-glow" />
        <Jelly width={Math.round(w)} height={Math.round(w * 1.55)} diamond bell={0.34} tentLen={2.5} />
      </div>

      <div className="hero-copy container">
        <img className="hero-logo" src="/logo-pixie-eze.webp" alt="Pixie y Eze Recargas" width="900" height="662" data-fx />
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

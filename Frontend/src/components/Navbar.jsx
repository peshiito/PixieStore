import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useStore } from "../state/store";
import Icon from "./Icon";
import "./Navbar.css";

export default function Navbar() {
  const { count, setCartOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!count) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 420);
    return () => clearTimeout(t);
  }, [count]);

  return (
    <header className={`nav ${scrolled ? "nav-solid" : ""}`}>
      <div className="nav-inner container">
        <Link to="/" className="nav-logo" aria-label="Pixie Store, inicio">
          <img src="/logo.webp" alt="" width="44" height="44" />
          <span className="nav-brand">Pixie Store</span>
        </Link>
        <nav className="nav-pill glass" aria-label="Principal">
          <NavLink to="/" end className={() => (pathname === "/" ? "active" : "")}>
            Inicio
          </NavLink>
          <a href="/#paquetes">Paquetes</a>
          <NavLink to="/seguir">Pedidos</NavLink>
        </nav>
        <button
          className={`nav-cart glass ${bump ? "bump" : ""}`}
          onClick={() => setCartOpen(true)}
          aria-label={`Abrir carrito, ${count} ${count === 1 ? "paquete" : "paquetes"}`}
        >
          <Icon name="bag" size={20} />
          {count > 0 && <span className="nav-badge">{count}</span>}
        </button>
      </div>
    </header>
  );
}

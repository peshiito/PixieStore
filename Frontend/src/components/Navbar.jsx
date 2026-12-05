import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useStore } from "../state/store";
import Icon from "./Icon";
import { preloadSheet } from "./Cart";
import Highlight from "../motion/Highlight";
import SlidingNumber from "../motion/SlidingNumber";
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
        <Link to="/" className="nav-logo" aria-label="Pixie y Eze Recargas, inicio">
          <img src="/logo-pixie-eze-sm.webp" alt="" width="260" height="191" />
        </Link>
        <nav className="nav-pill glass" aria-label="Principal">
          <NavLink to="/" end className={() => (pathname === "/" ? "active" : "")}>
            {pathname === "/" && <Highlight id="nav-hl" className="nav-hl" />}
            <span>Inicio</span>
          </NavLink>
          <a href="/#paquetes">
            <span>Paquetes</span>
          </a>
          <NavLink to="/seguir">
            {({ isActive }) => (
              <>
                {isActive && <Highlight id="nav-hl" className="nav-hl" />}
                <span>Pedidos</span>
              </>
            )}
          </NavLink>
        </nav>
        <button
          className={`nav-cart glass ${bump ? "bump" : ""}`}
          onClick={() => setCartOpen(true)}
          onPointerEnter={preloadSheet}
          onFocus={preloadSheet}
          aria-label={`Abrir carrito, ${count} ${count === 1 ? "paquete" : "paquetes"}`}
        >
          <Icon name="bag" size={20} />
          {count > 0 && (
            <span className="nav-badge">
              <SlidingNumber value={count} />
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

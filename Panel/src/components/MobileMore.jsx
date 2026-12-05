import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import Icon from "./Icon";

/** Celular: botón "Más" en la barra de abajo que abre una hoja con el resto de las secciones. */
export default function MobileMore({ items, onLogout }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const sheet = useRef(null);
  const active = items.some((n) => pathname.startsWith(n.to));
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    sheet.current?.querySelector("a")?.focus();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!items.length) return null;
  return (
    <>
      <button
        type="button"
        className={`adm-navlink adm-more-btn ${active ? "active" : ""}`}
        aria-expanded={open}
        aria-controls="adm-more"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="menu" size={18} />
        <span>Más</span>
      </button>
      {open && (
        <div className="adm-more-backdrop" onClick={() => setOpen(false)}>
          <div id="adm-more" ref={sheet} className="adm-more" role="dialog" aria-label="Más secciones" onClick={(e) => e.stopPropagation()}>
            {items.map((n) => (
              <NavLink key={n.to} to={n.to} className="adm-more-link">
                <Icon name={n.icon} size={18} />
                <span>{n.label}</span>
              </NavLink>
            ))}
            {onLogout && (
              <button type="button" className="adm-more-link adm-logout" onClick={onLogout}>
                <Icon name="logout" size={18} />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

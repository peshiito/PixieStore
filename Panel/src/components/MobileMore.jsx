import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Icon from "./Icon";
import Highlight from "../motion/Highlight";

// La hoja con React Spring + use-gesture se baja recién al abrirla.
const MoreSheet = lazy(() => import("./MoreSheet"));

/** Celular: botón "Más" en la barra de abajo que abre una hoja con el resto de las secciones. */
export default function MobileMore({ items, onLogout, phone }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const sheet = useRef(null);
  const closeRef = useRef(null);
  const active = items.some((n) => pathname.startsWith(n.to));
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    sheet.current?.querySelector("a")?.focus();
    const onKey = (e) => e.key === "Escape" && (closeRef.current ? closeRef.current() : setOpen(false));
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
        onClick={() => (open && closeRef.current ? closeRef.current() : setOpen(true))}
      >
        {active && phone && <Highlight id="adm-nav-hl" className="adm-nav-hl" />}
        <Icon name="menu" size={18} />
        <span>Más</span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <MoreSheet items={items} onLogout={onLogout} onClosed={() => setOpen(false)} sheet={sheet} closeRef={closeRef} />
        </Suspense>
      )}
    </>
  );
}

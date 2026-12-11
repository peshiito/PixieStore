import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, m, useDragControls } from "motion/react";
import Icon from "../components/Icon";
import { revApi } from "./revApi";
import BuyPanel from "./BuyPanel";

const TOUR = "rs-buy-tour";
const STEPS = [
  ["Pegá el ID del jugador", "Lo revisamos y te mostramos el nick cuando se puede."],
  ["Elegí paquete y cantidad", "Abajo ves el total y cómo te queda el saldo."],
  ["Tocá Comprar dos veces", "Se descuenta de tu saldo y la carga sale sola. Si falla, vuelve."],
];
const SHEET = { type: "spring", duration: 0.45, bounce: 0.12 };

/** Celular: la compra en una hoja que sube desde abajo (botón + de la barra o "Repetir"). */
export default function BuySheet() {
  const [params, setParams] = useSearchParams();
  const open = params.has("comprar");
  const close = () => setParams({}, { replace: true });
  return <AnimatePresence>{open && <Sheet key="buy" onClose={close} />}</AnimatePresence>;
}

function Sheet({ onClose }) {
  const [balance, setBalance] = useState(null);
  const [tour, setTour] = useState(() => !localStorage.getItem(TOUR));
  const ref = useRef(null);
  const drag = useDragControls();
  useEffect(() => {
    revApi("/wallet").then((w) => setBalance(w.balanceArs)).catch(() => {});
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);
  const done = () => {
    localStorage.setItem(TOUR, "1");
    setTour(false);
  };
  return (
    <div className="rs-sheet-layer">
      <m.button type="button" className="rs-sheet-scrim" aria-label="Cerrar" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <m.div
        ref={ref}
        className="rs-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Nueva compra"
        tabIndex={-1}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={SHEET}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.6 }}
        dragListener={false}
        dragControls={drag}
        onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}
      >
        <Handle onClose={onClose} onGrab={(e) => drag.start(e)} />
        <div className="rs-sheet-body">
          {tour ? (
            <Tour onDone={done} />
          ) : (
            <BuyPanel
              balance={balance}
              onBought={() => {
                window.dispatchEvent(new Event("rev:bought"));
                onClose();
              }}
            />
          )}
        </div>
      </m.div>
    </div>
  );
}

function Handle({ onClose, onGrab }) {
  // Se arrastra desde la manija para cerrar (el resto de la hoja scrollea normal).
  return (
    <div className="rs-sheet-top" onPointerDown={(e) => !e.target.closest("button") && onGrab(e)}>
      <span className="rs-sheet-grip" aria-hidden="true" />
      <button type="button" className="rs-sheet-x" onClick={onClose} aria-label="Cerrar">
        <Icon name="x" size={20} />
      </button>
    </div>
  );
}

function Tour({ onDone }) {
  return (
    <div className="rs-tour">
      <h2 className="rs-h2">Así se compra</h2>
      <ol className="rs-tour-steps">
        {STEPS.map(([t, d], i) => (
          <m.li key={t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.08, duration: 0.3 }}>
            <span className="rs-tour-n">{i + 1}</span>
            <span>
              <strong>{t}</strong>
              <small>{d}</small>
            </span>
          </m.li>
        ))}
      </ol>
      <button type="button" className="rs-btn rs-btn-main" onClick={onDone}>
        Entendido, comprar
      </button>
    </div>
  );
}

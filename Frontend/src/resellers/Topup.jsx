import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import Icon from "../components/Icon";
import { revApi, waLink } from "./revApi";
import { useSession } from "./session";
import { useWide, WaIcon } from "./ui";
import TopupForm from "./TopupForm";
import TopupWatch from "./TopupWatch";

const IN = { type: "spring", duration: 0.45, bounce: 0.12 };

/** Carga de saldo por Binance: se abre con `rev:topup` (detail.ars = monto sugerido). */
export default function Topup() {
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const onOpen = (e) => setOpen({ ars: e.detail?.ars ?? null, at: Date.now() });
    window.addEventListener("rev:topup", onOpen);
    return () => window.removeEventListener("rev:topup", onOpen);
  }, []);
  return <AnimatePresence>{open && <Dialog key={open.at} ars={open.ars} onClose={() => setOpen(null)} />}</AnimatePresence>;
}

function Dialog({ ars, onClose }) {
  const wide = useWide();
  const { me } = useSession();
  const [info, setInfo] = useState(null);
  const [claimed, setClaimed] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    revApi("/topups/info")
      .then(setInfo)
      .catch(() => setInfo({ enabled: false }));
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
    };
  }, [onClose]);

  const wa = waLink(`Hola Eze, quiero cargar saldo de revendedor. Soy ${me?.name ?? ""}.`);
  return (
    <div className={`rs-thanks-layer rs-topup-layer ${wide ? "is-wide" : ""}`}>
      <m.button type="button" className="rs-sheet-scrim" aria-label="Cerrar" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <m.div
        ref={ref}
        className="rs-thanks rs-topup-dlg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="topup-t"
        tabIndex={-1}
        initial={wide ? { opacity: 0, scale: 0.96, y: 12 } : { y: "100%" }}
        animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
        exit={wide ? { opacity: 0, scale: 0.97 } : { y: "100%" }}
        transition={IN}
      >
        <button type="button" className="rs-sheet-x" onClick={onClose} aria-label="Cerrar">
          <Icon name="x" size={20} />
        </button>
        <div className="rs-topup-body">
          <header className="rs-topup-head">
            <span className="rs-topup-badge" aria-hidden="true">
              <BinanceMark />
            </span>
            <div>
              <h2 id="topup-t" className="rs-h2">
                Cargar saldo
              </h2>
              <p className="rs-muted">Con USDT por Binance. Se acredita solo.</p>
            </div>
          </header>
          {!info ? (
            <div className="rs-topup-sk">
              <span className="rs-sk" />
              <span className="rs-sk" />
              <span className="rs-sk" />
            </div>
          ) : claimed ? (
            <TopupWatch first={claimed} onClose={onClose} wa={wa} />
          ) : info.enabled ? (
            <TopupForm info={info} initialArs={ars} onInfo={setInfo} onClaimed={setClaimed} />
          ) : (
            <div className="rs-topup-off">
              <p>La carga por Binance todavía no está disponible. Mientras tanto, Ezequiel te la carga a mano.</p>
              <a className="rs-btn rs-btn-wa" href={wa} target="_blank" rel="noreferrer">
                <WaIcon size={18} /> Pedirle a Ezequiel
              </a>
            </div>
          )}
        </div>
      </m.div>
    </div>
  );
}

/** Rombo de Binance simplificado (solo forma, en la paleta del portal). */
function BinanceMark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
      <path d="M12 3.5 14.6 6.1 12 8.7 9.4 6.1Z M6.1 9.4 8.7 12 6.1 14.6 3.5 12Z M17.9 9.4 20.5 12 17.9 14.6 15.3 12Z M12 9.4 14.6 12 12 14.6 9.4 12Z M12 15.3 14.6 17.9 12 20.5 9.4 17.9Z" />
    </svg>
  );
}

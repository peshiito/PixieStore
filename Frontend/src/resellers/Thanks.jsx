import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import Icon from "../components/Icon";
import { money, revApi } from "./revApi";
import { useSession } from "./session";
import { isLive, nf } from "./status";
import { useWide } from "./ui";
import ThanksSteps from "./ThanksSteps";

const IN = { type: "spring", duration: 0.45, bounce: 0.14 };

/** Agradecimiento después de cada compra: se abre con `rev:bought` y sigue el estado en vivo. */
export default function Thanks() {
  const [order, setOrder] = useState(null);
  useEffect(() => {
    const onBought = (e) => e.detail?.code && setOrder(e.detail);
    window.addEventListener("rev:bought", onBought);
    return () => window.removeEventListener("rev:bought", onBought);
  }, []);
  return <AnimatePresence>{order && <Dialog key={order.code} first={order} onClose={() => setOrder(null)} />}</AnimatePresence>;
}

function Dialog({ first, onClose }) {
  const { me } = useSession();
  const wide = useWide();
  const go = useNavigate();
  const [o, setO] = useState(first);
  const [balance, setBalance] = useState(null);
  const ref = useRef(null);

  // La compra devuelve solo código y total: el detalle se pide enseguida y después cada 3 s mientras está en curso.
  const full = o.units !== undefined;
  useEffect(() => {
    if (full && !isLive(o)) return;
    const fetchIt = () => revApi(`/orders/${o.code}`).then(setO).catch(() => setO((x) => ({ ...x })));
    const t = setTimeout(fetchIt, full ? 3000 : 0);
    return () => clearTimeout(t);
  }, [o, full]);
  useEffect(() => {
    revApi("/wallet").then((w) => setBalance(w.balanceArs)).catch(() => {});
  }, [o.status]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);

  const each = o.qty ? o.diamonds / o.qty : o.diamonds;
  const name = me?.name?.split(" ")[0] ?? "";
  // "Repetir para otro ID": mismo paquete y cantidad, el ID vacío. En PC la compra ya está en pantalla.
  const again = (repeat) => {
    repeat = repeat && full;
    const detail = repeat ? { pack: o.packageId, qty: o.qty } : {};
    onClose();
    if (wide) window.dispatchEvent(new CustomEvent("rev:repeat", { detail }));
    else go({ pathname: "/revendedores/inicio", search: `?comprar=1${repeat ? `&pack=${o.packageId}&qty=${o.qty}` : ""}` });
  };
  const done = o.status === "entregado";
  return (
    <div className={`rs-thanks-layer ${wide ? "is-wide" : ""}`}>
      <m.button type="button" className="rs-sheet-scrim" aria-label="Cerrar" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <m.div
        ref={ref}
        className="rs-thanks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="thanks-t"
        tabIndex={-1}
        initial={wide ? { opacity: 0, scale: 0.96, y: 12 } : { y: "100%" }}
        animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
        exit={wide ? { opacity: 0, scale: 0.97 } : { y: "100%" }}
        transition={IN}
      >
        <img className="rs-thanks-art" src="/pixieshop-asoma.webp" alt="" width="460" height="417" />
        <button type="button" className="rs-sheet-x rs-thanks-x" onClick={onClose} aria-label="Cerrar">
          <Icon name="x" size={20} />
        </button>
        <div className={`rs-thanks-body ${done ? "is-done" : ""}`}>
          <h2 id="thanks-t" className="rs-thanks-t">
            {o.status === "fallido" ? (
              "No se pudo cargar"
            ) : (
              <>
                ¡Gracias, <span translate="no">{name}</span>!
              </>
            )}
          </h2>
          {full ? (
            <p className="rs-thanks-sub">
              {o.qty} × {nf.format(each)} diamantes al ID <strong translate="no">{o.playerId}</strong>
              {o.playerName && <span translate="no"> · {o.playerName}</span>}
            </p>
          ) : (
            <p className="rs-thanks-sub">Compra {o.code}</p>
          )}
          <ThanksSteps o={o} />
          <dl className="rs-sum rs-thanks-sum">
            <div>
              <dt>Pagaste</dt>
              <dd>{money(o.totalArs)}</dd>
            </div>
            <div>
              <dt>Tu saldo</dt>
              <dd>{balance === null ? "—" : money(balance)}</dd>
            </div>
          </dl>
          <div className="rs-thanks-acts">
            <button type="button" className="rs-btn rs-btn-main" onClick={() => again(true)}>
              Repetir para otro ID
            </button>
            <button type="button" className="rs-btn rs-btn-ghost" onClick={() => again(false)}>
              Comprar otra cosa
            </button>
            <Link to="/revendedores/pedidos" className="rs-link rs-center" onClick={onClose}>
              Ver mis pedidos
            </Link>
          </div>
        </div>
      </m.div>
    </div>
  );
}

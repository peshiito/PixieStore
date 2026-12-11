import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import { money, revApi } from "./revApi";
import { ago } from "./ui";

const STATUS = {
  pendiente: ["loader", "Cargando"],
  demorado: ["clock", "Demorada"],
  entregado: ["check", "Entregada"],
  fallido: ["alert", "No se cargó"],
};
const LIVE = new Set(["pendiente", "demorado"]);
const nf = new Intl.NumberFormat("es-AR");

// Últimas compras con estado en vivo: cada 3 s si hay alguna en curso, si no cada 30 s.
export default function Activity({ refreshKey, onSettled }) {
  const [orders, setOrders] = useState(null);
  const liveBefore = useRef(false);

  useEffect(() => {
    let alive = true;
    let t;
    const tick = async () => {
      const r = await revApi("/orders").catch(() => null);
      if (!alive) return;
      const list = r?.orders?.slice(0, 6) ?? [];
      if (r) setOrders(list);
      const live = list.some((o) => LIVE.has(o.status) || (o.status === "fallido" && !o.refunded));
      // Terminó la última en curso: el saldo pudo cambiar (devolución).
      if (liveBefore.current && !live) onSettled?.();
      liveBefore.current = live;
      t = setTimeout(tick, live ? 3000 : 30_000);
    };
    tick();
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [refreshKey, onSettled]);

  return (
    <section className="rs-card rs-activity rs-in" style={{ "--i": 3 }} aria-labelledby="act-t">
      <h2 className="rs-h2" id="act-t">
        Actividad reciente
      </h2>
      {orders === null ? (
        <div className="rs-act-sk">
          {[0, 1, 2].map((i) => (
            <span key={i} className="rs-sk" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rs-empty">
          <Icon name="package" size={26} />
          <p>Todavía no compraste. Tu primera compra aparece acá con su estado en vivo.</p>
        </div>
      ) : (
        <ul className="rs-act" aria-live="polite">
          <AnimatePresence initial={false}>
            {orders.map((o) => (
              <m.li
                key={o.code}
                layout
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className={`rs-act-row is-${o.status}`}
              >
                <Row o={o} />
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}

function Row({ o }) {
  const [icon, label] = STATUS[o.status] ?? STATUS.pendiente;
  return (
    <>
      <span className="rs-act-ic">
        <Icon name={icon} size={16} stroke={2.4} className={icon === "loader" ? "spin" : ""} />
      </span>
      <div className="rs-act-body">
        <p className="rs-act-main">
          {nf.format(o.diamonds)} diamantes <span className="rs-act-id">· ID <span translate="no">{o.playerId}</span></span>
        </p>
        <p className="rs-act-sub">
          {o.playerName ? `${o.playerName} · ` : ""}
          {ago(o.createdAt)} · <span className="rs-mono">{o.code}</span>
        </p>
        {o.note && o.status !== "pendiente" && <p className="rs-act-note">{o.note}</p>}
      </div>
      <div className="rs-act-end">
        <strong>{money(o.totalArs)}</strong>
        <span className="rs-status">{label}</span>
      </div>
    </>
  );
}

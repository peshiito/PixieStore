import { useEffect, useState } from "react";
import Icon from "../components/Icon";
import { money, revApi } from "./revApi";

const LABEL = {
  pendiente: ["loader", "Cargando"],
  demorado: ["clock", "Demorada"],
  entregado: ["check", "Entregada"],
  fallido: ["alert", "No se cargó"],
};
const DONE = new Set(["entregado", "fallido"]);

// La compra recién hecha, con su estado en vivo (cada 3 s hasta que termina).
export default function LastOrder({ code, onSettled }) {
  const [o, setO] = useState(null);
  useEffect(() => {
    let alive = true;
    let t;
    const tick = async () => {
      const r = await revApi(`/orders/${code}`).catch(() => null);
      if (!alive) return;
      if (r) setO(r);
      if (r && DONE.has(r.status) && (r.status !== "fallido" || r.refunded)) return onSettled?.();
      t = setTimeout(tick, 3000);
    };
    tick();
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [code, onSettled]);

  const [icon, label] = LABEL[o?.status] ?? LABEL.pendiente;
  return (
    <section className={`rs-card rs-last is-${o?.status ?? "pendiente"}`} aria-live="polite">
      <div className="rs-last-head">
        <span className="rs-kicker">Última compra</span>
        <span className="rs-status">
          <Icon name={icon} size={14} stroke={2.4} className={icon === "loader" ? "spin" : ""} /> {label}
        </span>
      </div>
      {o ? (
        <>
          <p className="rs-last-main">
            {o.diamonds} diamantes · ID <span translate="no">{o.playerId}</span>
            {o.playerName && <span className="rs-muted"> ({o.playerName})</span>}
          </p>
          <p className="rs-muted rs-mono">
            {o.code} · {money(o.totalArs)}
          </p>
          {o.note && <p className="rs-last-note">{o.note}</p>}
        </>
      ) : (
        <span className="rs-sk rs-sk-line" />
      )}
    </section>
  );
}

import { useState } from "react";
import { money } from "../adminApi";

const range = (h) => `${h} a ${(h + 1) % 24} h`;

/** ¿Cuándo compran?: pedidos por hora de Argentina. La mejor hora en el acento, el resto más claro. */
export default function HoursChart({ hours }) {
  const [hover, setHover] = useState(null);
  const total = hours.reduce((s, h) => s + h.orders, 0);
  if (!total) return <p className="adm-empty">Todavía no hay ventas en este período.</p>;
  const max = Math.max(...hours.map((h) => h.orders));
  const best = hours.find((h) => h.orders === max);
  const shown = hover !== null ? hours[hover] : best;
  return (
    <figure className="adm-hours">
      <p className="adm-hours-read" aria-live="polite">
        <strong>{hover !== null ? range(shown.hour) : `Tu mejor hora: ${range(best.hour)}`}</strong>
        <span>
          {shown.orders} {shown.orders === 1 ? "pedido" : "pedidos"} · {money(shown.revenue)}
        </span>
      </p>
      <div
        className="adm-hours-cols"
        role="img"
        aria-label={`Pedidos por hora. Las que más venden: ${[...hours].sort((a, b) => b.orders - a.orders).slice(0, 3).map((h) => `${range(h.hour)} (${h.orders})`).join(", ")}`}
        onPointerLeave={() => setHover(null)}
      >
        {hours.map((h) => (
          <span
            key={h.hour}
            className={`${h.orders === max ? "is-best" : ""} ${hover === h.hour ? "is-on" : ""}`}
            style={{ "--h": `${(h.orders / max) * 100}%` }}
            onPointerEnter={() => setHover(h.hour)}
            onPointerDown={() => setHover(h.hour)}
          >
            <i />
          </span>
        ))}
      </div>
      <p className="adm-hours-axis" aria-hidden="true">
        <span>0 h</span>
        <span>6 h</span>
        <span>12 h</span>
        <span>18 h</span>
        <span>23 h</span>
      </p>
    </figure>
  );
}

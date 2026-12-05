import { useEffect, useRef, useState } from "react";
import { growBars } from "../motion/anime";
import { money } from "../adminApi";
import Icon from "../components/Icon";

const range = (h) => `${h} a ${(h + 1) % 24} h`;

/** ¿Cuándo compran?: pedidos por hora de Argentina. La mejor hora en Venice con su etiqueta. */
export default function HoursChart({ hours }) {
  const [hover, setHover] = useState(null);
  const cols = useRef(null);
  useEffect(() => {
    growBars(cols.current?.querySelectorAll("i"));
  }, []);
  const total = hours.reduce((s, h) => s + h.orders, 0);
  if (!total) return <p className="adm-empty-box">Todavía no hay ventas en este período.</p>;
  const max = Math.max(...hours.map((h) => h.orders));
  const best = hours.find((h) => h.orders === max);
  const shown = hover !== null ? hours[hover] : null;
  return (
    <figure className="adm-hours">
      <div
        className="adm-hours-cols"
        ref={cols}
        role="img"
        aria-label={`Pedidos por hora. Las que más venden: ${[...hours].sort((a, b) => b.orders - a.orders).slice(0, 3).map((h) => `${range(h.hour)} (${h.orders})`).join(", ")}`}
        onPointerLeave={() => setHover(null)}
      >
        {hours.map((h) => (
          <span
            key={h.hour}
            className={`${h.hour === best.hour ? "is-best" : ""} ${hover === h.hour ? "is-on" : ""}`}
            style={{ "--h": `${Math.max((h.orders / max) * 100, h.orders ? 4 : 1.5)}%` }}
            onPointerEnter={() => setHover(h.hour)}
            onPointerDown={() => setHover(h.hour)}
          >
            {h.hour === best.hour && <b className="adm-hours-tag">{h.hour}h</b>}
            <i />
          </span>
        ))}
      </div>
      <p className="adm-hours-axis" aria-hidden="true">
        <span>00 h</span>
        <span>06 h</span>
        <span>12 h</span>
        <span>18 h</span>
        <span>23 h</span>
      </p>
      <figcaption className="adm-hours-read" aria-live="polite">
        <span>
          {shown ? (
            <>
              <strong>{range(shown.hour)}</strong> · {shown.orders} {shown.orders === 1 ? "pedido" : "pedidos"} · {money(shown.revenue)}
            </>
          ) : (
            <>
              Tu mejor hora: <strong>{range(best.hour)}</strong> · {best.orders} {best.orders === 1 ? "pedido" : "pedidos"}
            </>
          )}
        </span>
        <Icon name="clock" size={18} />
      </figcaption>
    </figure>
  );
}

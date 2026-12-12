import { useEffect, useRef } from "react";
import { money } from "../adminApi";
import { Delta } from "../finance/metrics";
import CountUp from "../motion/CountUp";
import { growBars } from "../motion/anime";

const nowHour = () => Number(new Date().toLocaleString("en-US", { timeZone: "America/Argentina/Buenos_Aires", hour: "numeric", hour12: false })) % 24;

/** Lo de hoy en una sola pieza: lo vendido manda, al lado lo demás y abajo cómo vino el día hora por hora. */
export default function TodayCard({ summary, today }) {
  const t = today?.totals;
  const now = nowHour();
  const hours = today?.hours ?? [];
  const max = Math.max(1, ...hours.map((h) => h.orders));
  const ref = useRef(null);
  useEffect(() => {
    growBars(ref.current?.querySelectorAll("i"));
  }, [hours.length]);
  const side = [
    ["Pedidos", <CountUp key="o">{summary.ordersToday}</CountUp>, t?.orders.delta],
    t?.profit && ["Ganancia", <CountUp key="p">{money(t.profit.value)}</CountUp>, t.profit.delta, t.profit.value < 0],
    t && ["Ticket", money(Math.round(t.avgTicket.value)), t.avgTicket.delta],
  ].filter(Boolean);
  return (
    <section className="adm-card adm-today" aria-labelledby="today-t">
      <div className="adm-today-main">
        <h2 id="today-t">Vendido hoy</h2>
        <strong className="mono adm-today-big">
          <CountUp>{money(summary.salesToday)}</CountUp>
        </strong>
        {t && <Delta delta={t.revenue.delta} vs="que ayer a esta hora" />}
      </div>
      <dl className="adm-today-side">
        {side.map(([label, value, delta, neg]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={`mono ${neg ? "is-neg" : ""}`}>{value}</dd>
            {delta !== undefined && <Delta delta={delta} />}
          </div>
        ))}
      </dl>
      {hours.length > 0 && (
        <figure className="adm-today-hours">
          <div className="adm-today-cols" ref={ref} role="img" aria-label={`Pedidos de hoy por hora: ${hours.filter((h) => h.orders).map((h) => `${h.hour} h: ${h.orders}`).join(", ") || "ninguno todavía"}`}>
            {hours.map((h) => (
              <span key={h.hour} title={`${h.hour} a ${(h.hour + 1) % 24} h · ${h.orders} ${h.orders === 1 ? "pedido" : "pedidos"}`} className={h.hour === now ? "is-now" : h.hour > now ? "is-later" : ""}>
                <i style={{ "--h": `${h.orders ? Math.max((h.orders / max) * 100, 8) : 3}%` }} />
              </span>
            ))}
          </div>
          <figcaption>
            <span>0 h</span>
            <span>Pedidos por hora · ahora {now} h</span>
            <span>23 h</span>
          </figcaption>
        </figure>
      )}
    </section>
  );
}

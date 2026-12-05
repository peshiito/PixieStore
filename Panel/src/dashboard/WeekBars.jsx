import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { growBars } from "../motion/anime";
import { money } from "../adminApi";
import { Card } from "../ui";

const DOW = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

/** Ventas de los últimos 7 días en barras; hoy en Venice. Cada barra dice su monto al pasar. */
export default function WeekBars({ days }) {
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const total = days.reduce((s, d) => s + d.revenue, 0);
  const ref = useRef(null);
  useEffect(() => {
    growBars(ref.current?.querySelectorAll(".adm-week-bar"));
  }, []);
  return (
    <Card title="Ventas de la semana" actions={<small className="mono">{money(total)}</small>}>
      <ol className="adm-week" aria-label="Ventas por día" ref={ref}>
        {days.map((d, i) => {
          const today = i === days.length - 1;
          const label = today ? "Hoy" : DOW[new Date(`${d.day}T12:00:00Z`).getUTCDay()];
          return (
            <li key={d.day} className={today ? "is-today" : ""} title={`${label}: ${money(d.revenue)} · ${d.orders} pedidos`}>
              <span className="adm-week-bar" style={{ "--h": `${Math.max((d.revenue / max) * 100, d.revenue ? 4 : 1.5)}%` }} />
              <span className="adm-week-label">{label}</span>
              <span className="sr-only">{money(d.revenue)}</span>
            </li>
          );
        })}
      </ol>
      <Link to="/finanzas" className="adm-link">Ver finanzas →</Link>
    </Card>
  );
}

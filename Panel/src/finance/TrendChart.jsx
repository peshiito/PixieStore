import { useState } from "react";
import { money } from "../adminApi";
import { Segmented } from "../kit";
import { compact, dayLabel, niceMax, useWidth } from "./calc";

const METRICS = {
  profit: { label: "Ganancia", key: "profit", prev: "prevProfit", fmt: money },
  revenue: { label: "Vendido", key: "revenue", prev: "prevRevenue", fmt: money },
  orders: { label: "Pedidos", key: "orders", prev: "prevOrders", fmt: (n) => String(n) },
};
const H = 200;
const PAD = { top: 12, right: 12, bottom: 24, left: 44 };

/**
 * "Cómo vienen las ventas": área del período (acento) sobre la línea punteada del período anterior,
 * alineados día 1 con día 1. Cruz que sigue al dedo/mouse (o a las flechas del teclado) y tabla debajo.
 */
export default function TrendChart({ days, full }) {
  const [metric, setMetric] = useState(full ? "profit" : "revenue");
  const [hover, setHover] = useState(null);
  const [ref, W] = useWidth();
  const m = METRICS[metric];
  const options = Object.entries(METRICS)
    .filter(([k]) => full || k !== "profit")
    .map(([value, o]) => ({ value, label: o.label }));
  const cur = days.map((d) => d[m.key]);
  const prev = days.map((d) => d[m.prev]);
  const total = cur.reduce((a, b) => a + b, 0);
  const max = niceMax(Math.max(...cur, ...prev, 1));
  const min = Math.min(0, ...cur);
  const iw = Math.max(1, W - PAD.left - PAD.right);
  const ih = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (days.length === 1 ? iw / 2 : (i / (days.length - 1)) * iw);
  const y = (v) => PAD.top + ih - ((v - min) / (max - min)) * ih;
  const path = (vals) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const ticks = [0, 0.5, 1].map((k) => min + (max - min) * k);
  const every = Math.ceil(days.length / Math.max(2, Math.floor(iw / 64)));
  const pick = (clientX, rect) => {
    const i = Math.round(((clientX - rect.left - PAD.left) / iw) * (days.length - 1));
    setHover(Math.max(0, Math.min(days.length - 1, i)));
  };
  const onKey = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = e.key === "ArrowLeft" ? -1 : 1;
    setHover((h) => Math.max(0, Math.min(days.length - 1, (h ?? (step > 0 ? -1 : days.length)) + step)));
  };
  const h = hover !== null ? days[hover] : null;
  const best = cur.indexOf(Math.max(...cur));
  return (
    <figure className="adm-trend" ref={ref}>
      <div className="adm-trend-head">
        <Segmented value={metric} options={options} onChange={setMetric} label="Qué mostrar" />
        <p className="adm-trend-legend">
          <span className="k-cur">Este período</span>
          <span className="k-prev">Período anterior</span>
        </p>
      </div>
      {!total && !prev.some(Boolean) ? (
        <p className="adm-empty">Todavía no hay ventas en este período.</p>
      ) : (
        W > 0 && (
          <div className="adm-trend-plot">
            <svg
              width="100%"
              height={H}
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              role="img"
              tabIndex={0}
              aria-label={`${m.label} por día: ${m.fmt(total)} en el período. Usá las flechas para ver cada día.`}
              onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
              onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
              onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
              onKeyDown={onKey}
              onBlur={() => setHover(null)}
            >
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="adm-grid-line" />
                  <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="adm-axis">
                    {compact(Math.round(t))}
                  </text>
                </g>
              ))}
              {days.map((d, i) =>
                i % every === 0 || i === days.length - 1 ? (
                  <text key={d.day} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"} className="adm-axis">
                    {dayLabel(d.day)}
                  </text>
                ) : null,
              )}
              <path d={path(prev)} className="adm-trend-prev" />
              <g className="adm-trend-draw" key={metric}>
                <path d={`${path(cur)} L${x(days.length - 1)} ${y(Math.max(0, min))} L${x(0)} ${y(Math.max(0, min))}Z`} className="adm-trend-area" />
                <path d={path(cur)} pathLength="1" className="adm-trend-line" />
              </g>
              {hover === null && cur[best] > 0 && <circle cx={x(best)} cy={y(cur[best])} r="4" className="adm-trend-dot" />}
              {h && (
                <g>
                  <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} className="adm-trend-cross" />
                  <circle cx={x(hover)} cy={y(prev[hover])} r="3.5" className="adm-trend-dot is-prev" />
                  <circle cx={x(hover)} cy={y(cur[hover])} r="4.5" className="adm-trend-dot" />
                </g>
              )}
            </svg>
            {h && (
              <div className="adm-tip" style={{ left: Math.min(Math.max(x(hover), 90), W - 90) }} aria-live="polite">
                <strong className="mono">{m.fmt(h[m.key])}</strong>
                <span>{dayLabel(h.day)} · {h.orders} {h.orders === 1 ? "pedido" : "pedidos"}</span>
                <span className="is-prev">
                  {m.fmt(h[m.prev])} el {h.prevDay ? dayLabel(h.prevDay) : "día anterior"}
                </span>
              </div>
            )}
          </div>
        )
      )}
      <details className="adm-details">
        <summary>Ver los números por día</summary>
        <table className="adm-table">
          <thead>
            <tr>
              <th scope="col">Día</th>
              <th scope="col">Pedidos</th>
              <th scope="col">Vendido</th>
              {full && <th scope="col">Ganancia</th>}
              <th scope="col">Período anterior</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td className="mono">{dayLabel(d.day)}</td>
                <td className="mono">{d.orders}</td>
                <td className="mono">{money(d.revenue)}</td>
                {full && <td className={`mono ${d.profit < 0 ? "is-neg" : ""}`}>{money(d.profit)}</td>}
                <td className="mono">{m.fmt(d[m.prev])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

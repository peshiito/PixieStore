import { useState } from "react";
import { money } from "../adminApi";
import { Segmented } from "../kit";
import { compact, dayLabel, delta, niceMax, shortDay, smoothPath, useWidth } from "./calc";
import { Delta } from "./metrics";
import DaysTable from "./DaysTable";

const METRICS = {
  profit: { label: "Ganancia", key: "profit", prev: "prevProfit", fmt: money },
  revenue: { label: "Vendido", key: "revenue", prev: "prevRevenue", fmt: money },
  orders: { label: "Pedidos", key: "orders", prev: "prevOrders", fmt: (n) => String(n) },
};
const H = 240;
const PAD = { top: 16, right: 8, bottom: 28, left: 44 };

/**
 * "Cómo vienen las ventas": curva suave del período con área clara, sobre la línea punteada del
 * período anterior (alineados día 1 con día 1). Cruz que sigue al dedo/mouse o a las flechas del
 * teclado, con un globo oscuro; y la tabla con los números para quien la necesite.
 */
export default function TrendChart({ days, full }) {
  const [metric, setMetric] = useState(full ? "profit" : "revenue");
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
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
  const line = (vals) => smoothPath(vals.map((v, i) => [x(i), y(v)]));
  const base = y(Math.max(0, min));
  const ticks = [0, 0.5, 1].map((k) => min + (max - min) * k);
  const every = Math.ceil(days.length / Math.max(2, Math.floor(iw / 72)));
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
  const tipLeft = h ? Math.min(Math.max(x(hover), 110), W - 110) : 0;
  return (
    <section className="adm-card adm-trend">
      <header className="adm-card-head">
        <h2>Cómo vienen las ventas</h2>
        <Segmented value={metric} options={options} onChange={setMetric} label="Qué mostrar" light />
      </header>
      <div ref={ref}>
        {!total && !prev.some(Boolean) ? (
          <p className="adm-empty-box">Todavía no hay ventas en este período.</p>
        ) : (
          W > 0 && (
            <div className="adm-trend-plot">
              <svg
                width="100%"
                height={H}
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                tabIndex={0}
                aria-label={`${m.label} por día: ${m.fmt(total)} en el período. Usá las flechas para ver cada día.`}
                onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
                onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
                onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
                onKeyDown={onKey}
                onBlur={() => setHover(null)}
              >
                <defs>
                  <linearGradient id="adm-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#84b3ce" stopOpacity="0.38" />
                    <stop offset="1" stopColor="#84b3ce" stopOpacity="0.04" />
                  </linearGradient>
                </defs>
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="adm-grid-line" />
                    <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" className="adm-axis">
                      {compact(Math.round(t))}
                    </text>
                  </g>
                ))}
                {days.map((d, i) =>
                  i % every === 0 || i === days.length - 1 ? (
                    <text key={d.day} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"} className="adm-axis">
                      {dayLabel(d.day)}
                    </text>
                  ) : null,
                )}
                <path d={line(prev)} className="adm-trend-prev" />
                <g className="adm-trend-draw" key={metric}>
                  <path d={`${line(cur)} L${x(days.length - 1)} ${base} L${x(0)} ${base}Z`} fill="url(#adm-area)" />
                  <path d={line(cur)} className="adm-trend-line" />
                </g>
                {h && (
                  <g>
                    <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} className="adm-trend-cross" />
                    <circle cx={x(hover)} cy={y(prev[hover])} r="3.5" className="adm-trend-dot is-prev" />
                    <circle cx={x(hover)} cy={y(cur[hover])} r="5" className="adm-trend-dot" />
                  </g>
                )}
              </svg>
              {h && (
                <div className="adm-tip" style={{ left: tipLeft, top: Math.max(4, y(cur[hover]) - 52) }} aria-live="polite">
                  <span>{shortDay(h.day)}</span>
                  <strong className="mono">{m.fmt(h[m.key])}</strong>
                  <Delta delta={delta(h[m.key], h[m.prev])} />
                </div>
              )}
            </div>
          )
        )}
      </div>
      <footer className="adm-trend-foot">
        <p className="adm-legend">
          <span className="k-cur">Este período</span>
          <span className="k-prev">Período anterior</span>
        </p>
        <button type="button" className="adm-linkbtn" aria-expanded={table} onClick={() => setTable((v) => !v)}>
          {table ? "Ocultar tabla" : "Ver como tabla →"}
        </button>
      </footer>
      {table && <DaysTable days={days} full={full} prevKey={m.prev} fmt={m.fmt} />}
    </section>
  );
}

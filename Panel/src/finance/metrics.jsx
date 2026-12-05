// Piezas de las métricas: variación contra el período anterior y línea chiquita.
import Icon from "../components/Icon";
import CountUp from "../motion/CountUp";

const pct = (n) => `${Math.abs(n).toLocaleString("es-AR", { maximumFractionDigits: 1 })}`;

/**
 * ↑ 18 % en verde / ↓ 12 % en rojo. `delta` null = antes no había nada ("nuevo").
 * `unit` "pts" para el margen (varía en puntos, no en %). Color + flecha + texto: nunca solo color.
 */
export function Delta({ delta, unit = "%", vs }) {
  if (delta === undefined) return null;
  const dir = delta === null ? "up" : delta > 0.05 ? "up" : delta < -0.05 ? "down" : "flat";
  const text = delta === null ? "Nuevo" : dir === "flat" ? "Igual" : `${pct(delta)}${unit === "%" ? " %" : " pts"}`;
  const sr = dir === "up" ? "subió" : dir === "down" ? "bajó" : "sin cambios";
  return (
    <span className={`adm-delta is-${dir}`}>
      {dir !== "flat" && <Icon name={dir === "up" ? "arrowUp" : "arrowDown"} size={13} stroke={2.4} />}
      <span className="sr-only">{sr} </span>
      <span>
        {text}
        {vs && <span className="adm-delta-vs"> {vs}</span>}
      </span>
    </span>
  );
}

/** Tendencia de un vistazo: línea del período sin ejes. Decorativa: el número está al lado. */
export function Spark({ values }) {
  if (!values || values.length < 2 || !values.some(Boolean)) return null;
  const W = 100;
  const H = 32;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - ((v - min) / span) * (H - 6)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return (
    <svg className="adm-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={line} className="adm-spark-line" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Número con su variación contra el período anterior y su línea. */
export function TrendStat({ label, value, delta, unit, spark, tone, note }) {
  return (
    <div className={`adm-stat adm-tstat ${tone ? `is-${tone}` : ""}`}>
      <span>{label}</span>
      <strong className="mono">
        <CountUp>{value}</CountUp>
      </strong>
      <div className="adm-tstat-foot">
        <span className="adm-tstat-meta">
          <Delta delta={delta} unit={unit} vs={delta === null || delta === undefined ? undefined : "vs período anterior"} />
          {note && <small>{note}</small>}
        </span>
        <Spark values={spark} />
      </div>
    </div>
  );
}

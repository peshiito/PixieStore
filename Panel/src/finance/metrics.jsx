// Piezas de las métricas: variación contra el período anterior, línea chiquita, ancho del gráfico.

const pct = (n) => `${Math.abs(n).toLocaleString("es-AR", { maximumFractionDigits: 1 })}`;

/**
 * ▲ +18 % en verde / ▼ −12 % en rojo. `delta` null = antes no había nada ("nuevo").
 * `unit` "pts" para el margen (varía en puntos, no en %). Color + flecha + texto: nunca solo color.
 */
export function Delta({ delta, unit = "%", vs }) {
  if (delta === undefined) return null;
  const dir = delta === null ? "up" : delta > 0.05 ? "up" : delta < -0.05 ? "down" : "flat";
  const text =
    delta === null ? "Nuevo" : dir === "flat" ? "Igual" : `${delta > 0 ? "+" : "−"}${pct(delta)}${unit === "%" ? " %" : " pts"}`;
  const sr = dir === "up" ? "subió" : dir === "down" ? "bajó" : "sin cambios";
  return (
    <span className={`adm-delta is-${dir}`}>
      <span aria-hidden="true">{dir === "up" ? "▲" : dir === "down" ? "▼" : "="}</span>
      <span className="sr-only">{sr} </span>
      {text}
      {vs && <span className="adm-delta-vs"> {vs}</span>}
    </span>
  );
}

/** Tendencia de un vistazo: línea del período (acento) sin ejes. Decorativa: el número está al lado. */
export function Spark({ values }) {
  if (!values || values.length < 2) return null;
  const W = 100;
  const H = 28;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 2 - ((v - min) / span) * (H - 4)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg className="adm-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={`${line} L${W} ${H} L0 ${H}Z`} className="adm-spark-fill" />
      <path d={line} className="adm-spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="2.5" className="adm-spark-dot" />
    </svg>
  );
}

/** Número con su variación y su línea. */
export function TrendStat({ label, value, delta, unit, spark, tone }) {
  return (
    <div className={`adm-stat adm-tstat ${tone ? `is-${tone}` : ""}`}>
      <span>{label}</span>
      <strong className="mono">{value}</strong>
      <Delta delta={delta} unit={unit} />
      <Spark values={spark} />
    </div>
  );
}

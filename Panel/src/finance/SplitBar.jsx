/**
 * Un total partido en partes: leyenda con puntos y % arriba, barra fina debajo (con 2 px de aire entre
 * partes). El color nunca va solo: cada parte se nombra con su número.
 */
export default function SplitBar({ parts, label, ends }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return <p className="adm-empty-box">Todavía no hay datos en este período.</p>;
  const share = (v) => Math.round((v / total) * 100);
  return (
    <figure className="adm-parts">
      <figcaption className={`adm-parts-legend ${ends ? "is-ends" : ""}`}>
        {parts.map((p) => (
          <span key={p.key} className={`is-${p.tone}`} title={`${p.value}`}>
            {p.label}: <strong>{share(p.value)} %</strong>
            <small className="mono"> ({p.value})</small>
          </span>
        ))}
      </figcaption>
      <div className="adm-parts-bar" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value} (${share(p.value)} %)`).join(", ")}`}>
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <span key={p.key} className={`is-${p.tone}`} style={{ flexGrow: p.value }} />
          ))}
      </div>
    </figure>
  );
}

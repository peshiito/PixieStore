/**
 * Un total partido en partes (alto, con el % adentro si entra). La leyenda nombra cada parte con su
 * número; el color nunca va solo.
 */
export default function SplitBar({ parts, label }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return <p className="adm-empty">Todavía no hay datos en este período.</p>;
  const share = (v) => Math.round((v / total) * 100);
  return (
    <figure className="adm-split">
      <div className="adm-split-bar" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value} (${share(p.value)} %)`).join(", ")}`}>
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <span key={p.key} className={`is-${p.tone}`} style={{ flexGrow: p.value }} title={`${p.label}: ${p.value}`}>
              {share(p.value) >= 12 && `${share(p.value)} %`}
            </span>
          ))}
      </div>
      <figcaption className="adm-split-legend">
        {parts.map((p) => (
          <span key={p.key} className={`is-${p.tone}`}>
            {p.label} <strong className="mono">{p.value}</strong>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

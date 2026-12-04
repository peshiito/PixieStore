import { money } from "../adminApi";

const short = (day) => day.slice(8, 10) + "/" + day.slice(5, 7);

/**
 * Ventas (barra clara) y ganancia (barra del acento) por día, en SVG sin librería. Debajo, la misma
 * información en tabla para lectores de pantalla y para ver los números exactos.
 */
export default function BarChart({ days }) {
  if (!days.length) return <p className="adm-empty">Sin ventas en este período.</p>;
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const W = 640;
  const H = 160;
  const slot = W / days.length;
  const bar = Math.min(28, slot * 0.36);
  return (
    <figure className="adm-chart">
      <svg viewBox={`0 0 ${W} ${H + 20}`} role="img" aria-label="Ventas y ganancia por día">
        <line x1="0" x2={W} y1={H} y2={H} className="adm-chart-axis" />
        {days.map((d, i) => {
          const x = i * slot + slot / 2;
          const hr = (d.revenue / max) * (H - 8);
          const hp = (Math.max(0, d.profit) / max) * (H - 8);
          return (
            <g key={d.day}>
              <title>{`${short(d.day)}: vendido ${money(d.revenue)}, ganancia ${money(d.profit)}`}</title>
              <rect x={x - bar - 1} y={H - hr} width={bar} height={hr} rx="2" className="adm-chart-rev" />
              <rect x={x + 1} y={H - hp} width={bar} height={hp} rx="2" className="adm-chart-profit" />
              {(days.length <= 14 || i % Math.ceil(days.length / 10) === 0) && (
                <text x={x} y={H + 14} textAnchor="middle" className="adm-chart-label">
                  {short(d.day)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="adm-chart-legend">
        <span className="k-rev">Vendido</span>
        <span className="k-profit">Ganancia</span>
      </figcaption>
      <details className="adm-details">
        <summary>Ver los números por día</summary>
        <table className="adm-table">
          <thead>
            <tr>
              <th scope="col">Día</th>
              <th scope="col">Pedidos</th>
              <th scope="col">Vendido</th>
              <th scope="col">Ganancia</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td className="mono">{short(d.day)}</td>
                <td className="mono">{d.orders}</td>
                <td className="mono">{money(d.revenue)}</td>
                <td className="mono">{money(d.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

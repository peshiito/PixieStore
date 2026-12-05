import { money } from "../adminApi";
import { Delta } from "./metrics";
import { delta } from "./calc";

/** Más vendidos: barras horizontales (unidades), su parte del total y la flecha contra el período anterior. */
export default function TopPackages({ packages }) {
  if (!packages.length) return <p className="adm-empty">Todavía no hay ventas en este período.</p>;
  const max = Math.max(...packages.map((p) => p.units), 1);
  return (
    <ol className="adm-bars">
      {packages.map((p, i) => (
        <li key={p.id} className={i === 0 ? "is-top" : ""}>
          <img src="/diamantes.webp" alt="" width="28" height="28" loading="lazy" />
          <span className="adm-bars-name">
            <strong className="mono">{Number(p.id).toLocaleString("es-AR")} 💎</strong>
            <small>{money(p.revenue)}</small>
          </span>
          <span className="adm-bars-track" aria-hidden="true">
            <span style={{ "--w": `${(p.units / max) * 100}%` }} />
          </span>
          <span className="adm-bars-val">
            <strong className="mono">{p.units} u.</strong>
            <small className="mono">{String(p.share).replace(".", ",")} %</small>
          </span>
          <Delta delta={delta(p.units, p.prevUnits)} />
        </li>
      ))}
    </ol>
  );
}

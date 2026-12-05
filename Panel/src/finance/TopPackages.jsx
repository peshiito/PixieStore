import { money } from "../adminApi";
import Icon from "../components/Icon";
import { Delta } from "./metrics";
import { delta } from "./calc";

/** Más vendidos: nombre, unidades, parte del total y flecha contra el período anterior; barra fina debajo. */
export default function TopPackages({ packages }) {
  if (!packages.length) return <p className="adm-empty-box">Todavía no hay ventas en este período.</p>;
  const max = Math.max(...packages.map((p) => p.units), 1);
  return (
    <ol className="adm-top">
      {packages.map((p) => (
        <li key={p.id} title={`${money(p.revenue)} vendidos`}>
          <span className="adm-top-name">
            <Icon name="gem" size={15} />
            {Number(p.id).toLocaleString("es-AR")} diamantes
          </span>
          <span className="adm-top-val">
            <span className="mono">{p.units} u.</span>
            <strong className="mono">{Math.round(p.share)} %</strong>
            <Delta delta={delta(p.units, p.prevUnits)} />
          </span>
          <span className="adm-top-track" aria-hidden="true">
            <span style={{ "--w": `${(p.units / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

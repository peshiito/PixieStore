import { InCardRowsSk } from "../skeleton/pages";
import { Link } from "react-router-dom";
import { dateTime, money } from "../adminApi";

const nf = new Intl.NumberFormat("es-AR");

/** Ranking por revendedor y por paquete. La ganancia solo llega con finance.view. */
export default function Ranking({ data, profit }) {
  if (!data) return <InCardRowsSk rows={3} cols={[140, 50, 50, 80, 70, 90]} label="Cargando el ranking…" />;
  if (!data.resellers.length) return <p className="adm-empty-box">Todavía no hubo compras de revendedores en este período.</p>;
  const max = Math.max(...data.resellers.map((r) => r.revenue), 1);
  return (
    <div className="adm-rs-rank">
      <table className="adm-dtable adm-rs-cards">
        <thead>
          <tr>
            <th>Revendedor</th>
            <th className="num">Compras</th>
            <th className="num">Recargas</th>
            <th className="num">Vendido</th>
            {profit && <th className="num">Te dejó</th>}
            <th>Última</th>
          </tr>
        </thead>
        <tbody>
          {data.resellers.map((r) => (
            <tr key={r.id}>
              <td data-label="Revendedor">
                <Link to={`/revendedores/cuentas/${r.id}`} className="adm-code-link">
                  {r.name}
                </Link>
                <span className="adm-rs-bar" style={{ "--w": `${(r.revenue / max) * 100}%` }} aria-hidden="true" />
              </td>
              <td data-label="Compras" className="num mono">{nf.format(r.orders)}</td>
              <td data-label="Recargas" className="num mono">{nf.format(r.units)}</td>
              <td data-label="Vendido" className="num mono adm-strong-cell">{money(r.revenue)}</td>
              {profit && <td data-label="Te dejó" className={`num mono ${r.profit < 0 ? "is-neg" : ""}`}>{money(r.profit)}</td>}
              <td data-label="Última" className="mono muted">{r.lastAt ? dateTime(r.lastAt) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="adm-rs-packs">
        <h3>Lo más vendido a revendedores</h3>
        <ul>
          {data.packages.map((k) => (
            <li key={k.id}>
              <span>{nf.format(Number(k.id) || 0) || k.id} diamantes</span>
              <span className="mono">{nf.format(k.units)} u.</span>
              <span className="mono">{money(k.revenue)}</span>
              {profit && <span className={`mono ${k.profit < 0 ? "is-neg" : "muted"}`}>{money(k.profit)}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

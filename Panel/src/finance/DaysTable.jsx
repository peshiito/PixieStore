import { money } from "../adminApi";
import { dayLabel } from "./calc";

/** Los números del gráfico, día por día (lo que el gráfico resume, para leerlo exacto). */
export default function DaysTable({ days, full, prevKey, fmt }) {
  return (
    <div className="adm-table-wrap adm-days">
      <table className="adm-dtable is-static">
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col" className="num">Pedidos</th>
            <th scope="col" className="num">Vendido</th>
            {full && <th scope="col" className="num">Ganancia</th>}
            <th scope="col" className="num">Período anterior</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td className="mono">{dayLabel(d.day)}</td>
              <td className="num mono">{d.orders}</td>
              <td className="num mono">{money(d.revenue)}</td>
              {full && <td className={`num mono ${d.profit < 0 ? "is-neg" : ""}`}>{money(d.profit)}</td>}
              <td className="num mono muted">{fmt(d[prevKey])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

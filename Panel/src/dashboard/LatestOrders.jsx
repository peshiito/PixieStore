import { Link, useNavigate } from "react-router-dom";
import { money } from "../adminApi";
import { Badge, Card } from "../ui";
import { hhmm } from "../format";

/** Últimos pedidos (cualquier estado), tabla corta. Toda la fila lleva al detalle. */
export default function LatestOrders({ rows }) {
  const go = useNavigate();
  return (
    <Card title="Últimos pedidos" actions={<Link to="/pedidos">Ver todos</Link>}>
      <div className="adm-table-wrap">
        <table className="adm-dtable">
          <thead>
            <tr>
              <th>Código</th>
              <th className="hide-sm">Hora</th>
              <th className="hide-xs">Cliente</th>
              <th className="num hide-sm">Diamantes</th>
              <th className="num">Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.code} onClick={() => go(`/pedidos/${o.code}`)}>
                <td>
                  <Link to={`/pedidos/${o.code}`} className="mono adm-code-link">{o.code}</Link>
                </td>
                <td className="mono muted hide-sm">{hhmm(o.createdAt)}</td>
                <td className="hide-xs">{o.name}</td>
                <td className="num mono hide-sm">{o.diamonds.toLocaleString("es-AR")}</td>
                <td className="num mono">{money(o.totalArs)}</td>
                <td>
                  <Badge status={o.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

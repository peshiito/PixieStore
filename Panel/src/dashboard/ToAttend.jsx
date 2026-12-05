import { Link } from "react-router-dom";
import { money } from "../adminApi";
import { Badge, Card } from "../ui";
import Icon from "../components/Icon";
import { agoShort, maskId, minutesSince } from "../format";

const OTHERS = [
  { key: "heldReviews", one: "reseña para moderar", many: "reseñas para moderar", to: "/resenas", perm: "reviews.manage" },
  { key: "revocations", one: "arrepentimiento sin resolver", many: "arrepentimientos sin resolver", to: "/arrepentimientos", perm: "revocations.manage" },
];

/** Pedidos pagos sin entregar + otras cosas que esperan a una persona. Cada fila lleva a resolverlo. */
export default function ToAttend({ pending, attention, can }) {
  const others = OTHERS.filter((o) => can(o.perm) && attention?.[o.key] > 0);
  const total = (pending?.length || 0) + others.length;
  return (
    <Card title="Para atender" actions={<small>{total ? `${pending?.length || 0} sin entregar` : "Todo al día"}</small>}>
      {!total && <p className="adm-empty-box">No hay nada esperando.</p>}
      <ul className="adm-list adm-attend">
        {pending?.slice(0, 6).map((o) => (
          <li key={o.code}>
            <Link to={`/pedidos/${o.code}`} className="adm-attend-row">
              <span className="mono adm-attend-code">{o.code}</span>
              <Badge status={o.status} />
              <span className="mono adm-attend-id">{maskId(o.playerId)}</span>
              <span className="mono adm-attend-total">{money(o.totalArs)}</span>
              <span className={`adm-attend-ago ${minutesSince(o.paidAt || o.createdAt) > 15 ? "is-late" : ""}`}>{agoShort(o.paidAt || o.createdAt)}</span>
              <Icon name="chevronR" size={16} />
            </Link>
          </li>
        ))}
        {others.map((o) => (
          <li key={o.key}>
            <Link to={o.to} className="adm-attend-row is-other">
              <span className="adm-count is-on">{attention[o.key]}</span>
              <span>{attention[o.key] === 1 ? o.one : o.many}</span>
              <Icon name="chevronR" size={16} />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

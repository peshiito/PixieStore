import { Link } from "react-router-dom";
import { adminApi, dateTime, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Card, ErrorLine, PageHead, useLoad } from "../ui";

// Lo que necesita a una persona: cada fila lleva a donde se resuelve.
const ATTENTION = [
  { key: "review", label: "Pagos en revisión", hint: "Parciales, de otro monto o tarde", to: "/panel/pedidos?status=REVISION", perm: "orders.view" },
  { key: "failed", label: "Fallidos sin reembolsar", hint: "Devolver la plata o reintentar", to: "/panel/pedidos?status=FALLIDO", perm: "orders.view" },
  { key: "slow", label: "Entregas demoradas", hint: "Más de 15 min o el proveedor revisando", to: "/panel/pedidos?status=DEMORADO", perm: "orders.view" },
  { key: "heldReviews", label: "Reseñas para moderar", hint: "1 a 3 estrellas o frenadas por el filtro", to: "/panel/resenas", perm: "reviews.manage" },
  { key: "revocations", label: "Arrepentimientos", hint: "Escribirle al comprador en 24 h", to: "/panel/arrepentimientos", perm: "revocations.manage" },
];

export default function Dashboard() {
  const me = useMe();
  const { data, error } = useLoad(() => adminApi("/summary"), []);
  const items = ATTENTION.filter((a) => me.can(a.perm));
  const pending = data ? items.reduce((s, a) => s + (data.attention[a.key] || 0), 0) : 0;
  return (
    <>
      <PageHead title={`Hola, ${me.name.split(" ")[0]}`} sub={data && (pending ? `${pending} cosas para atender` : "Todo al día")} />
      <ErrorLine error={error} />
      {data && (
        <div className="adm-grid">
          <Card className="adm-metric">
            <span>Pedidos de hoy</span>
            <strong className="mono">{data.ordersToday}</strong>
          </Card>
          <Card className="adm-metric">
            <span>Vendido hoy</span>
            <strong className="mono">{money(data.salesToday)}</strong>
          </Card>
          {data.provider && (
            <Card className={`adm-metric ${data.provider.low ? "is-bad" : ""}`}>
              <span>Saldo en JADH</span>
              <strong className="mono">{data.provider.balance ?? "—"}</strong>
              <small>{data.provider.low ? "No alcanza: las recargas esperan" : `Revisado ${dateTime(data.provider.checkedAt)}`}</small>
            </Card>
          )}
        </div>
      )}
      {data && (
        <Card title="Para atender">
          <ul className="adm-list">
            {items.map((a) => (
              <li key={a.key}>
                <Link to={a.to} className="adm-row">
                  <span className="adm-row-main">
                    <strong>{a.label}</strong>
                    <small>{a.hint}</small>
                  </span>
                  <span className={`adm-count ${data.attention[a.key] ? "is-on" : ""}`}>{data.attention[a.key]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

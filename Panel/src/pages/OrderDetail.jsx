import { Link, useParams } from "react-router-dom";
import { OrderSk } from "../skeleton/pages";
import { adminApi, dateTime, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Badge, Card, Copy, ErrorLine, useLoad } from "../ui";
import Icon from "../components/Icon";
import Timeline from "../components/Timeline";
import WhatToDo from "../order/WhatToDo";
import Units from "../order/Units";
import Notes from "../order/Notes";
import { Buyer, Payments, Profit } from "../order/SideCards";

export default function OrderDetail() {
  const { code } = useParams();
  const me = useMe();
  const { data: o, error, reload } = useLoad(() => adminApi(`/orders/${code}`), [code]);
  const back = (
    <Link to="/pedidos" className="adm-back2">
      <Icon name="arrowL" size={16} /> Pedidos
    </Link>
  );
  if (error) return <>{back}<ErrorLine error={error} /></>;
  if (!o) return <>{back}<OrderSk /></>;
  const manage = me.can("orders.manage") && !o.refundedAt;
  return (
    <>
      {back}
      <header className="adm-card adm-order-head">
        <div className="adm-order-id">
          <h1>
            <Copy value={o.code} label="Copiar código" />
          </h1>
          {o.refundedAt ? <Badge tone="muted" icon="undo">Reembolsado {dateTime(o.refundedAt)}</Badge> : <Badge status={o.status} />}
          {o.isDemo && <em className="adm-tag">Muestra</em>}
        </div>
        <div className="adm-order-total">
          <strong className="mono">{money(o.totalArs)}</strong>
          <small>
            {o.diamonds.toLocaleString("es-AR")} diamantes · creado {dateTime(o.createdAt)}
          </small>
        </div>
      </header>
      <div className="adm-detail">
        <div className="adm-detail-main">
          <WhatToDo o={o} manage={manage} reload={reload} />
          <Notes key={o.code} code={o.code} notes={o.notes ?? []} />
          <Card title="Línea de tiempo">
            <Timeline events={o.timeline} />
          </Card>
          <Units units={o.units} />
          {(o.review || o.revocations.length > 0) && (
            <Card title="Reseña y arrepentimiento">
              {o.review && (
                <p className="adm-review-line">
                  <span className="adm-stars">{"★".repeat(o.review.rating)}<span>{"★".repeat(5 - o.review.rating)}</span></span> {o.review.text || "(sin texto)"}{" "}
                  <Badge tone={o.review.status === "PUBLISHED" ? "ok" : o.review.status === "HELD" ? "warn" : "muted"}>
                    {o.review.status === "PUBLISHED" ? "Publicada" : o.review.status === "HELD" ? "Para moderar" : "Oculta"}
                  </Badge>
                </p>
              )}
              {o.revocations.map((r) => (
                <p key={r.id} className="adm-review-line">
                  Arrepentimiento <span className="mono">{r.code}</span> · {dateTime(r.createdAt)}{" "}
                  <Badge tone={r.handled ? "ok" : "warn"}>{r.handled ? "Resuelto" : "Pendiente"}</Badge>
                </p>
              ))}
            </Card>
          )}
        </div>
        <aside className="adm-detail-side">
          <Buyer o={o} />
          <Payments payments={o.payments} />
          {o.profit && <Profit profit={o.profit} units={o.units} />}
        </aside>
      </div>
    </>
  );
}

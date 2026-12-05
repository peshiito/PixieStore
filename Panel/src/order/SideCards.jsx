import { Link } from "react-router-dom";
import { dateTime, money } from "../adminApi";
import { Card, Copy } from "../ui";
import Icon from "../components/Icon";
import { usd } from "../format";

const Row = ({ k, children, strong }) => (
  <div className={`adm-kv ${strong ? "is-strong" : ""}`}>
    <dt>{k}</dt>
    <dd>{children}</dd>
  </div>
);

export function Buyer({ o }) {
  const phone = String(o.phone || "").replace(/\D/g, "");
  return (
    <Card title="Comprador">
      <dl className="adm-kvs">
        <Row k="Nombre">{o.name}</Row>
        <Row k="Teléfono">
          <a className="adm-wa" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={14} /> <span className="mono">{o.phone}</span>
          </a>
        </Row>
        <Row k="ID de jugador">
          <Copy value={o.playerId} label="Copiar ID" />
        </Row>
        <Row k="Nick">{o.playerName ? <span className="mono">{o.playerName}</span> : <span className="adm-muted">Sin verificar</span>}</Row>
      </dl>
      <Link to={`/pedidos?q=${o.playerId}`} className="adm-link">
        Ver otros pedidos de este ID
      </Link>
    </Card>
  );
}

const KIND = { total_payment: "Pago total", partial_payment: "Pago parcial" };

export function Payments({ payments }) {
  return (
    <Card title="Pago">
      {!payments.length && <p className="adm-muted">Sin pagos todavía.</p>}
      {payments.map((p) => (
        <dl key={p.id} className="adm-kvs">
          <Row k="Medio">Chytapay</Row>
          <Row k="Monto"><span className="mono">{money(p.amountArs)}</span></Row>
          <Row k="Pagó">{p.payer || "—"}</Row>
          <Row k="Tipo">
            <span className={p.kind === "total_payment" ? "adm-ok-text" : "adm-warn-text"}>
              {KIND[p.kind] || p.kind} · {dateTime(p.createdAt)}
            </span>
          </Row>
        </dl>
      ))}
    </Card>
  );
}

/** Venta, comisión, costo y ganancia del pedido (solo con el permiso de finanzas). */
export function Profit({ profit: p, units }) {
  const rate = units.find((u) => u.usdRate)?.usdRate;
  const cost = units.filter((u) => u.costUsd).reduce((s, u) => s + Number(u.costUsd), 0);
  return (
    <Card title="Ganancia del pedido">
      <dl className="adm-kvs">
        <Row k="Venta"><span className="mono">{money(p.revenue)}</span></Row>
        <Row k="Costo JADH">
          <span className="mono">− {money(p.cost)}</span>
          {cost > 0 && <small className="adm-kv-note">{usd(cost)}{rate && ` · dólar ${money(rate)}`}</small>}
        </Row>
        <Row k="Comisión"><span className="mono">− {money(p.fee)}</span></Row>
        <Row k="Ganancia" strong>
          <span className={`mono ${p.profit < 0 ? "is-neg" : ""}`}>{money(p.profit)}</span>
        </Row>
        {p.revenue > 0 && <Row k="Margen"><span className="mono">{((p.profit / p.revenue) * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })} %</span></Row>}
      </dl>
      {!p.complete && <p className="adm-fine">Aproximada: falta el costo de alguna recarga (por ejemplo, una cargada a mano sin costo).</p>}
    </Card>
  );
}

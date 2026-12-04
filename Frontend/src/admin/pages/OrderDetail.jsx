import { Link, useParams } from "react-router-dom";
import { adminApi, dateTime, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { ActionButton, Badge, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";
import { usd } from "../format";
import Timeline from "../components/Timeline";
import { ManualDone, ReasonActions } from "../components/OrderActions";

const UNIT = { QUEUED: "En cola", SENDING: "Enviando", PROCESSING: "En proceso", REVIEW: "JADH revisando", COMPLETED: "Entregada", FAILED: "Fallida", MANUAL: "Cargada a mano" };

export default function OrderDetail() {
  const { code } = useParams();
  const me = useMe();
  const { data: o, error, reload } = useLoad(() => adminApi(`/orders/${code}`), [code]);
  if (error) return <ErrorLine error={error} />;
  if (!o) return <Empty>Cargando…</Empty>;
  const manage = me.can("orders.manage") && !o.refundedAt;
  const act = (path, body) => () => adminApi(`/orders/${code}/${path}`, { method: "POST", body: body || {} });
  return (
    <>
      <PageHead title={<span className="mono">{o.code}</span>} sub={`${o.diamonds} diamantes · ${money(o.totalArs)} · ${dateTime(o.createdAt)}`}>
        {o.refundedAt ? <Badge tone="muted">Reembolsado {dateTime(o.refundedAt)}</Badge> : <Badge status={o.status} />}
      </PageHead>
      {o.pending && (
        <Card title="Por qué no se entregó" className="adm-todo">
          <p>{o.pending.text}</p>
          {manage && <ReasonActions code={code} action={o.pending.action} onDone={reload} />}
        </Card>
      )}
      {manage && ["PENDIENTE", "DEMORADO"].includes(o.status) && o.pending?.action === "esperar" && (
        <Card title="¿Lo cargaste por tu cuenta?">
          <p className="adm-hint">Solo si ninguna recarga está en JADH (si hay una en curso, el panel no te deja, para no cargar dos veces).</p>
          <ManualDone code={code} onDone={reload} />
        </Card>
      )}
      {manage && o.status === "VENCIDO" && (
        <Card title="Qué hacer" className="adm-todo">
          <p>No se pagó a tiempo. Si igual entró plata, devolvela y marcalo reembolsado.</p>
          <ActionButton label="Marcar reembolsado" confirm="Ya devolví la plata" run={act("refunded")} onDone={reload} variant="ghost" />
        </Card>
      )}
      {o.profit && <ProfitCard profit={o.profit} units={o.units} />}
      <div className="adm-grid adm-grid-2">
        <Card title="Comprador">
          <dl className="adm-dl">
            <dt>Nombre</dt>
            <dd>{o.name}</dd>
            <dt>WhatsApp</dt>
            <dd>
              <a href={`https://wa.me/${o.phone}`} target="_blank" rel="noreferrer" className="mono">
                {o.phone}
              </a>
            </dd>
            <dt>ID de jugador</dt>
            <dd className="mono">{o.playerId}</dd>
            <dt>Cuenta</dt>
            <dd>{o.playerName || "Sin verificar"}</dd>
          </dl>
        </Card>
        <Card title="Pagos">
          {!o.payments.length && <Empty>Sin pagos todavía.</Empty>}
          <ul className="adm-list compact">
            {o.payments.map((p) => (
              <li key={p.id} className="adm-row static">
                <span className="adm-row-main">
                  <strong className="mono">{money(p.amountArs)}</strong>
                  <small>
                    {p.kind === "total_payment" ? "Pago total" : p.kind === "partial_payment" ? "Pago parcial" : p.kind} · {p.payer || "—"} · {dateTime(p.createdAt)}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Recargas en JADH">
        {!o.units.length && <Empty>Todavía no se mandó nada al proveedor.</Empty>}
        <ul className="adm-list compact">
          {o.units.map((u) => (
            <li key={u.id} className="adm-row static">
              <span className="adm-row-main">
                <strong className="mono">{u.externalOrderId}</strong>
                <small>
                  {u.packageId} 💎 · intentos {u.attempts} · consultas {u.checks}
                  {u.jadhOrderId && <> · JADH <span className="mono">{u.jadhOrderId}</span></>}
                  {u.lastError && <> · <span className="adm-err-text">{u.lastError}</span></>}
                </small>
              </span>
              <Badge tone={u.status === "COMPLETED" || u.status === "MANUAL" ? "ok" : u.status === "FAILED" ? "bad" : u.status === "REVIEW" ? "warn" : "info"}>{UNIT[u.status]}</Badge>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Qué pasó">
        <Timeline events={o.timeline} />
      </Card>
      {(o.review || o.revocations.length > 0) && (
        <Card title="Reseña y arrepentimiento">
          {o.review && <p>{"★".repeat(o.review.rating)} {o.review.text || "(sin texto)"} — {o.review.status === "PUBLISHED" ? "publicada" : o.review.status === "HELD" ? "para moderar" : "oculta"}</p>}
          {o.revocations.map((r) => (
            <p key={r.id}>
              Arrepentimiento <span className="mono">{r.code}</span> · {r.handled ? "resuelto" : "pendiente"} · {dateTime(r.createdAt)}
            </p>
          ))}
        </Card>
      )}
      <Link to="/panel/pedidos" className="adm-back">
        ← Volver a pedidos
      </Link>
    </>
  );
}

/** Venta, comisión, costo y ganancia del pedido (solo con el permiso de finanzas). */
function ProfitCard({ profit: p, units }) {
  const rate = units.find((u) => u.usdRate)?.usdRate;
  return (
    <Card title="Ganancia del pedido">
      <dl className="adm-dl adm-dl-money">
        <dt>Venta</dt>
        <dd className="mono">{money(p.revenue)}</dd>
        <dt>Comisión Chytapay</dt>
        <dd className="mono">− {money(p.fee)}</dd>
        <dt>Costo de las recargas</dt>
        <dd className="mono">
          − {money(p.cost)}
          {units.map((u) => u.costUsd && <small key={u.id}> · {usd(u.costUsd)}</small>)}
          {rate && <small> · dólar {money(rate)}</small>}
        </dd>
        <dt>Ganancia</dt>
        <dd className={`mono adm-profit ${p.profit < 0 ? "is-neg" : ""}`}>{money(p.profit)}</dd>
      </dl>
      {!p.complete && <p className="adm-hint">Ganancia aproximada: falta el costo de alguna recarga (por ejemplo, una cargada a mano sin costo).</p>}
    </Card>
  );
}

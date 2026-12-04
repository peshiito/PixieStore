import { Link, useParams } from "react-router-dom";
import { adminApi, dateTime, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { ActionButton, Badge, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";

const UNIT = { QUEUED: "En cola", SENDING: "Enviando", PROCESSING: "En proceso", REVIEW: "JADH revisando", COMPLETED: "Entregada", FAILED: "Fallida" };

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
      {manage && ["REVISION", "FALLIDO", "VENCIDO"].includes(o.status) && (
        <Card title="Qué hacer" className="adm-todo">
          {o.status === "REVISION" && <p>El pago no coincidió solo. Fijate en Chytapay que haya entrado completo antes de aprobar.</p>}
          {o.status === "FALLIDO" && <p>La recarga no se pudo hacer. Reintentala o devolvé la plata y marcalo reembolsado.</p>}
          {o.status === "VENCIDO" && <p>No se pagó a tiempo. Si igual entró plata, devolvela y marcalo reembolsado.</p>}
          <div className="adm-actions">
            {o.status === "REVISION" && <ActionButton label="Aprobar pago" confirm="¿Entró completo? Aprobar" run={act("approve")} onDone={reload} />}
            {o.status === "FALLIDO" && <ActionButton label="Reintentar recarga" confirm="Sí, reintentar" run={act("retry")} onDone={reload} />}
            <ActionButton label="Marcar reembolsado" confirm="Ya devolví la plata" run={act("refunded")} onDone={reload} variant="ghost" />
          </div>
        </Card>
      )}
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
              <Badge tone={u.status === "COMPLETED" ? "ok" : u.status === "FAILED" ? "bad" : u.status === "REVIEW" ? "warn" : "info"}>{UNIT[u.status]}</Badge>
            </li>
          ))}
        </ul>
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

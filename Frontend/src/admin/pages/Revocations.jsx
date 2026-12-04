import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi, dateTime } from "../adminApi";
import { ActionButton, Badge, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";

export default function Revocations() {
  const [handled, setHandled] = useState(false);
  const { data, error, reload } = useLoad(() => adminApi(`/revocations?handled=${handled}`), [handled]);
  return (
    <>
      <PageHead title="Arrepentimientos" sub="Hay que escribirle al comprador dentro de las 24 h. Si la recarga ya se acreditó, no se puede cancelar: explicáselo." />
      <div className="adm-chips">
        <button className={`adm-chip ${!handled ? "on" : ""}`} onClick={() => setHandled(false)}>
          Pendientes
        </button>
        <button className={`adm-chip ${handled ? "on" : ""}`} onClick={() => setHandled(true)}>
          Resueltos
        </button>
      </div>
      <ErrorLine error={error} />
      {data && !data.length && <Empty>No hay pedidos de arrepentimiento acá.</Empty>}
      <div className="adm-stack">
        {data?.map((r) => (
          <Card key={r.id} title={<span className="mono">{r.code}</span>} actions={r.orderStatus ? <Badge status={r.orderStatus} /> : <Badge tone="bad">Pedido inexistente</Badge>}>
            <dl className="adm-dl">
              <dt>Pedido</dt>
              <dd>{r.orderId ? <Link to={`/panel/pedidos/${r.orderCode}`} className="mono">{r.orderCode}</Link> : <span className="mono">{r.orderCode}</span>}</dd>
              <dt>Nombre</dt>
              <dd>{r.name}</dd>
              <dt>Contacto</dt>
              <dd className="mono">{r.contact}</dd>
              <dt>Motivo</dt>
              <dd>{r.reason || "—"}</dd>
              <dt>Pedido el</dt>
              <dd>{dateTime(r.createdAt)}</dd>
            </dl>
            {!r.handled && (
              <div className="adm-actions">
                <ActionButton label="Marcar resuelto" confirm="Sí, ya lo hablé" run={() => adminApi(`/revocations/${r.id}/handled`, { method: "POST", body: {} })} onDone={reload} />
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}

import { dateTime } from "../adminApi";

const LABEL = { pedido: "Pedido", pago: "Pago", recarga: "Recarga", equipo: "Equipo" };
// Las acciones del equipo vienen como claves de la auditoría: se muestran en castellano.
const ACTION = {
  "order.approve_payment": "aprobó el pago",
  "order.refunded": "marcó la plata devuelta",
  "order.retry_recharge": "reintentó la recarga",
  "order.manual_delivery": "lo cargó a mano",
};
const KIND = { total_payment: "total", partial_payment: "parcial" };
const pretty = (text) =>
  text
    .replace(/: (order\.[a-z_]+)$/, (_, k) => ` ${ACTION[k] ?? k}`)
    .replace(/\((total_payment|partial_payment)\)/, (_, k) => `(${KIND[k]})`);

/** Línea de tiempo del pedido (de arriba = lo primero, a abajo = lo último). */
export default function Timeline({ events }) {
  return (
    <ol className="adm-timeline">
      {events.map((e, i) => (
        <li key={i} className={`kind-${e.kind}`}>
          <span className="adm-tl-dot" aria-hidden="true" />
          <div>
            <p>{pretty(e.text)}</p>
            <small>
              {LABEL[e.kind]} · <time dateTime={e.at}>{dateTime(e.at)}</time>
            </small>
          </div>
        </li>
      ))}
    </ol>
  );
}

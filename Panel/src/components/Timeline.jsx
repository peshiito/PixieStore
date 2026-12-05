import { hhmm } from "../format";
import { dateTime } from "../adminApi";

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
const tone = (e) => (/fall|fail|venci/i.test(e.text) ? "bad" : /revisi|demor|parcial|partial/i.test(e.text) ? "warn" : /entreg|complet|a mano/i.test(e.text) ? "ok" : e.kind === "pago" ? "accent" : e.kind === "equipo" ? "warn" : "muted");

/** Línea de tiempo del pedido: la hora a la izquierda, un punto de color y qué pasó. */
export default function Timeline({ events }) {
  return (
    <ol className="adm-timeline2">
      {events.map((e, i) => (
        <li key={i} className={`t-${tone(e)}`}>
          <time className="mono" dateTime={e.at} title={dateTime(e.at)}>
            {hhmm(e.at)}
          </time>
          <span className="adm-tl-dot" aria-hidden="true" />
          <p>{pretty(e.text)}</p>
        </li>
      ))}
    </ol>
  );
}

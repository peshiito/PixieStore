import { useState } from "react";
import { CardsSk } from "../skeleton/pages";
import { AnimatePresence, m } from "motion/react";
import { ITEM } from "../motion/list";
import { Link } from "react-router-dom";
import { adminApi, dateTime } from "../adminApi";
import { ActionButton, Badge, EmptyBox, ErrorLine, PageHead, Tabs, useLoad } from "../ui";
import Icon from "../components/Icon";
import { hoursLeft } from "../format";

/** Plazo de 24 h para escribirle al comprador. */
function Deadline({ at }) {
  const left = hoursLeft(at, 24);
  return left > 0 ? (
    <span className={`adm-deadline ${left <= 6 ? "is-close" : ""}`}>
      <Icon name="clock" size={14} /> Quedan {left} h para responder
    </span>
  ) : (
    <span className="adm-deadline is-over">
      <Icon name="alert" size={14} /> Pasaron las 24 h
    </span>
  );
}

const isPhone = (c) => /^\+?[\d\s-]{8,}$/.test(c || "");

export default function Revocations() {
  const [tab, setTab] = useState("open");
  const handled = tab === "done";
  const { data, error, reload } = useLoad(() => adminApi(`/revocations?handled=${handled}`), [handled]);
  return (
    <>
      <PageHead title="Arrepentimientos" sub="Hay que escribirle al comprador dentro de las 24 h. Si la recarga ya se acreditó, no se puede cancelar: explicáselo." />
      <Tabs
        label="Arrepentimientos"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "open", label: "Pendientes", count: !handled ? data?.length : 0 },
          { value: "done", label: "Resueltos" },
        ]}
      />
      <ErrorLine error={error} />
      {!data && !error && <CardsSk count={2} label="Cargando los arrepentimientos…" />}
      {data && !data.length && <EmptyBox title={handled ? "Todavía no resolviste ninguno" : "No hay arrepentimientos pendientes"} />}
      <ul className="adm-stack">
        <AnimatePresence initial={false} mode="popLayout">
        {data?.map((r) => (
          <m.li {...ITEM} key={r.id} className="adm-card adm-revo">
            <header className="adm-revo-head">
              <strong className="mono">{r.code}</strong>
              {r.orderStatus ? <Badge status={r.orderStatus} /> : <Badge tone="bad" icon="xCircle">Pedido inexistente</Badge>}
              {!r.handled && <Deadline at={r.createdAt} />}
            </header>
            <dl className="adm-facts">
              <div>
                <dt>Pedido</dt>
                <dd>{r.orderId ? <Link to={`/pedidos/${r.orderCode}`} className="mono adm-code-link">{r.orderCode}</Link> : <span className="mono">{r.orderCode}</span>}</dd>
              </div>
              <div>
                <dt>Nombre</dt>
                <dd>{r.name}</dd>
              </div>
              <div>
                <dt>Contacto</dt>
                <dd>
                  {isPhone(r.contact) ? (
                    <a className="adm-wa" href={`https://wa.me/${r.contact.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                      <Icon name="whatsapp" size={14} /> <span className="mono">{r.contact}</span>
                    </a>
                  ) : (
                    <span className="mono">{r.contact}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Pedido el</dt>
                <dd>{dateTime(r.createdAt)}</dd>
              </div>
            </dl>
            <p className="adm-quote">{r.reason || <em>No dejó motivo.</em>}</p>
            {!r.handled && (
              <div className="adm-actions adm-actions-end">
                <ActionButton label="Marcar resuelto" confirm="Sí, ya lo hablé" run={() => adminApi(`/revocations/${r.id}/handled`, { method: "POST", body: {} })} done="Arrepentimiento resuelto" onDone={reload} />
              </div>
            )}
          </m.li>
        ))}
        </AnimatePresence>
      </ul>
    </>
  );
}

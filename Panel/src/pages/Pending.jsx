import { useEffect } from "react";
import { CardsSk } from "../skeleton/pages";
import { AnimatePresence, m } from "motion/react";
import { ITEM } from "../motion/list";
import { Link } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Badge, Copy, ErrorLine, PageHead, useLoad } from "../ui";
import { agoShort, minutesSince } from "../format";
import { Reason, ReasonActions } from "../components/OrderActions";

/** Pedidos pagos que todavía no llegaron: por qué y qué hacer. Del más viejo al más nuevo. */
export default function Pending() {
  const me = useMe();
  const { data, error, reload } = useLoad(() => adminApi("/orders/pending"), []);
  useEffect(() => {
    const t = setInterval(reload, 15_000);
    return () => clearInterval(t);
  }, [reload]);
  const todo = data?.filter((o) => o.reason.action !== "esperar").length ?? 0;
  return (
    <>
      <PageHead
        title="Sin entregar"
        sub={data && (data.length ? `${data.length} ${data.length === 1 ? "pedido" : "pedidos"} · ${todo} para resolver · se actualiza sola cada 15 segundos` : "Se actualiza sola cada 15 segundos")}
      />
      <ErrorLine error={error} />
      {!data && !error && <CardsSk label="Cargando los pedidos sin entregar…" />}
      {data && !data.length && <p className="adm-empty-box">Todos los pedidos pagos están entregados.</p>}
      <ul className="adm-stack" aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
        {data?.map((o) => {
          const when = o.paidAt || o.createdAt;
          return (
            <m.li {...ITEM} key={o.code} className="adm-card adm-pending">
              <div className="adm-pending-head">
                <Link to={`/pedidos/${o.code}`} className="mono adm-pending-code">
                  {o.code}
                </Link>
                <Badge status={o.status} />
                <span className={`adm-pending-ago ${minutesSince(when) > 15 ? "is-late" : ""}`}>{o.paidAt ? "pagado " : ""}{agoShort(when)}</span>
              </div>
              <Reason status={o.status} text={o.reason.text} />
              <div className="adm-pending-foot">
                <dl className="adm-facts">
                  <div>
                    <dt>ID</dt>
                    <dd><Copy value={o.playerId} /></dd>
                  </div>
                  {o.playerName && (
                    <div>
                      <dt>Nick</dt>
                      <dd>{o.playerName}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Diamantes</dt>
                    <dd className="mono">{o.diamonds.toLocaleString("es-AR")}</dd>
                  </div>
                  <div>
                    <dt>Total</dt>
                    <dd className="mono adm-strong">{money(o.totalArs)}</dd>
                  </div>
                </dl>
                {me.can("orders.manage") && <ReasonActions code={o.code} action={o.reason.action} onDone={reload} />}
              </div>
            </m.li>
          );
        })}
        </AnimatePresence>
      </ul>
    </>
  );
}

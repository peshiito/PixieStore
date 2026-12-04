import { useEffect } from "react";
import { Link } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Badge, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";
import { ago } from "../format";
import { ReasonActions } from "../components/OrderActions";

const TONE = { esperar: "info", aprobar_o_devolver: "warn", reintentar_o_devolver: "bad", cargar_a_mano: "warn" };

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
        sub={data && (data.length ? `${data.length} pagados sin entregar · ${todo} necesitan que hagas algo` : "Nada pendiente")}
      />
      <ErrorLine error={error} />
      {data && !data.length && (
        <Card>
          <Empty>Todos los pedidos pagos están entregados.</Empty>
        </Card>
      )}
      <ul className="adm-stack" aria-live="polite">
        {data?.map((o) => (
          <li key={o.code}>
            <Card className={`adm-pending tone-edge-${TONE[o.reason.action]}`}>
              <div className="adm-pending-head">
                <Link to={`/panel/pedidos/${o.code}`} className="mono adm-pending-code">
                  {o.code}
                </Link>
                <Badge status={o.status} />
              </div>
              <p className="adm-pending-meta">
                ID <span className="mono">{o.playerId}</span>
                {o.playerName && <> · {o.playerName}</>} · {o.diamonds} 💎 · {money(o.totalArs)} · {o.paidAt ? `pagado ${ago(o.paidAt)}` : `creado ${ago(o.createdAt)}`}
              </p>
              <p className="adm-pending-reason">{o.reason.text}</p>
              {me.can("orders.manage") && <ReasonActions code={o.code} action={o.reason.action} onDone={reload} />}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}

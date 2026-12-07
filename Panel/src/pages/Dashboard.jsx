import { adminApi, money } from "../adminApi";
import { DashboardSk } from "../skeleton/pages";
import { useMe } from "../AdminApp";
import { ErrorLine, PageHead, useLoad } from "../ui";
import { arToday, longToday, usd } from "../format";
import { Delta } from "../finance/metrics";
import StoreStatus from "../components/StoreStatus";
import Alerts from "../dashboard/Alerts";
import ToAttend from "../dashboard/ToAttend";
import WeekBars from "../dashboard/WeekBars";
import LatestOrders from "../dashboard/LatestOrders";
import CountUp from "../motion/CountUp";

const none = () => Promise.resolve(null);

export default function Dashboard() {
  const me = useMe();
  const seesMetrics = me.can("finance.view") || me.can("metrics.view");
  const seesOrders = me.can("orders.view");
  const { data, error } = useLoad(() => adminApi("/summary"), []);
  const { data: settings } = useLoad(() => (me.can("store.manage") ? adminApi("/settings") : none()), []);
  const { data: provider } = useLoad(() => (me.can("provider.view") ? adminApi("/provider") : none()), []);
  // Hoy contra ayer y la semana (mismo endpoint de las métricas).
  const { data: today } = useLoad(() => (seesMetrics ? adminApi(`/finance/metrics?from=${arToday()}&to=${arToday()}`) : none()), []);
  const { data: week } = useLoad(() => (seesMetrics ? adminApi(`/finance/metrics?from=${arToday(-6)}&to=${arToday()}`) : none()), []);
  const { data: pending } = useLoad(() => (seesOrders ? adminApi("/orders/pending") : Promise.resolve([])), []);
  const { data: latest } = useLoad(() => (seesOrders ? adminApi("/orders?page=1") : none()), []);
  const others = data ? (me.can("reviews.manage") ? data.attention.heldReviews : 0) + (me.can("revocations.manage") ? data.attention.revocations : 0) : 0;
  const profit = today?.totals.profit;
  return (
    <>
      <PageHead title={`Hola, ${me.name.split(" ")[0]}`} sub={<span className="adm-cap">{longToday()}</span>}>
        <span className="adm-head-status">
          <StoreStatus />
        </span>
      </PageHead>
      <ErrorLine error={error} />
      {!data && !error && <DashboardSk />}
      <Alerts settings={settings} provider={provider} pending={pending?.length} toAttend={others} />
      {data && (
        <div className="adm-stats">
          <div className="adm-stat">
            <span>Vendido hoy</span>
            <strong className="mono">
              <CountUp>{money(data.salesToday)}</CountUp>
            </strong>
            {today && <Delta delta={today.totals.revenue.delta} vs="que ayer" />}
          </div>
          <div className="adm-stat">
            <span>Pedidos hoy</span>
            <strong className="mono">
              <CountUp>{data.ordersToday}</CountUp>
            </strong>
            {today && <Delta delta={today.totals.orders.delta} vs="que ayer" />}
          </div>
          {profit && (
            <div className="adm-stat">
              <span>Ganancia hoy</span>
              <strong className={`mono ${profit.value < 0 ? "is-neg" : ""}`}><CountUp>{money(profit.value)}</CountUp>
              </strong>
              <Delta delta={profit.delta} vs="que ayer" />
            </div>
          )}
          {provider && (
            <div className={`adm-stat ${provider.low ? "is-bad" : ""}`}>
              <span>Saldo en JADH</span>
              <strong className="mono">
                <CountUp>{usd(provider.balance)}</CountUp>
              </strong>
              <small>
                {provider.coversCheapest !== null ? `alcanza para ${provider.coversCheapest} recargas` : `libre ${usd(provider.free)}`}
                {provider.api.status !== "ok" && " · API con problemas"}
              </small>
            </div>
          )}
        </div>
      )}
      {data && (
        <div className={`adm-duo ${week ? "" : "is-single"}`}>
          <ToAttend pending={pending} attention={data.attention} can={me.can} />
          {week && <WeekBars days={week.days} />}
        </div>
      )}
      {latest?.rows.length > 0 && <LatestOrders rows={latest.rows.slice(0, 6)} />}
    </>
  );
}

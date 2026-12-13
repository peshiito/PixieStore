import { adminApi } from "../adminApi";
import { DashboardSk } from "../skeleton/pages";
import { useMe } from "../AdminApp";
import { ErrorLine, PageHead, useLoad } from "../ui";
import { arToday, longToday } from "../format";
import StoreStatus from "../components/StoreStatus";
import Alerts from "../dashboard/Alerts";
import ToAttend from "../dashboard/ToAttend";
import WeekBars from "../dashboard/WeekBars";
import LatestOrders from "../dashboard/LatestOrders";
import TodayCard from "../dashboard/TodayCard";
import ProviderCard from "../dashboard/ProviderCard";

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
  return (
    <>
      <PageHead title={`Hola, ${me.name.split(" ")[0]}`} sub={<span className="adm-cap">{longToday()}</span>}>
        <span className="adm-head-status">
          <StoreStatus />
        </span>
      </PageHead>
      <ErrorLine error={error} />
      {!data && !error && <DashboardSk />}
      <Alerts settings={settings} provider={provider} pending={pending?.length} toAttend={others} resellers={data?.resellers} />
      {data && (
        <div className={`adm-home ${provider ? "" : "no-prov"} ${week ? "" : "no-week"}`}>
          <div className="adm-home-today">
            <TodayCard summary={data} today={today} />
          </div>
          {provider && (
            <div className="adm-home-prov">
              <ProviderCard provider={provider} />
            </div>
          )}
          <div className="adm-home-attend">
            <ToAttend pending={pending} attention={data.attention} can={me.can} />
          </div>
          {week && (
            <div className="adm-home-week">
              <WeekBars days={week.days} />
            </div>
          )}
        </div>
      )}
      {latest?.rows.length > 0 && <LatestOrders rows={latest.rows.slice(0, 6)} />}
    </>
  );
}

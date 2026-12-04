import { useSearchParams } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";
import { Stat } from "../kit";
import Period, { PRESETS } from "../finance/Period";
import { TrendStat } from "../finance/metrics";
import { dayLabel } from "../finance/calc";
import TrendChart from "../finance/TrendChart";
import TopPackages from "../finance/TopPackages";
import HoursChart from "../finance/HoursChart";
import SplitBar from "../finance/SplitBar";
import PriceTable from "../finance/PriceTable";

/**
 * Finanzas: cómo viene el período contra el anterior (gráficos), más vendidos, horarios, clientes y,
 * con permiso de finanzas, costos, precios/stock y Excel. Con solo "Ver métricas" el servidor no
 * manda ganancia ni costos.
 */
export default function Finance() {
  const me = useMe();
  const full = me.can("finance.view");
  const [params, setParams] = useSearchParams();
  const def = PRESETS.find((p) => p.key === "mes").range();
  const from = params.get("from") || def.from;
  const to = params.get("to") || def.to;
  const range = `from=${from}&to=${to}`;
  const { data: m, error } = useLoad(() => adminApi(`/finance/metrics?${range}`), [range]);
  const { data: r } = useLoad(() => (full ? adminApi(`/finance/report?${range}`) : Promise.resolve(null)), [range, full]);
  const t = m?.totals;
  const spark = (k) => m?.days.map((d) => d[k]);
  const o = m?.outcomes;
  return (
    <>
      <PageHead title="Finanzas" sub={full ? "Cómo vienen las ventas y la ganancia de los pedidos pagados." : "Cómo vienen las ventas de los pedidos pagados."}>
        {full && (
          <a className="adm-btn adm-btn-primary" href={`/api/admin/finance/excel?${range}`} download>
            Descargar Excel
          </a>
        )}
      </PageHead>
      <Period from={from} to={to} onChange={(v) => setParams(v)} />
      <ErrorLine error={error} />
      {m && (
        <p className="adm-compare">
          Comparado con {m.prev.from === m.prev.to ? `el ${dayLabel(m.prev.from)}` : `del ${dayLabel(m.prev.from)} al ${dayLabel(m.prev.to)}`}
        </p>
      )}
      {t && (
        <div className="adm-stats adm-stats-trend">
          {full && (
            <TrendStat label="Ganancia" value={money(t.profit.value)} delta={t.profit.delta} spark={spark("profit")} tone={t.profit.value < 0 ? "bad" : undefined} />
          )}
          <TrendStat label="Vendido" value={money(t.revenue.value)} delta={t.revenue.delta} spark={spark("revenue")} />
          <TrendStat label="Pedidos" value={t.orders.value} delta={t.orders.delta} spark={spark("orders")} />
          <TrendStat label="Ticket promedio" value={money(t.avgTicket.value)} delta={t.avgTicket.delta} />
          {full ? (
            <TrendStat label="Margen" value={`${String(t.margin.value).replace(".", ",")} %`} delta={t.margin.delta} unit="pts" />
          ) : (
            <TrendStat label="Clientes nuevos" value={t.newCustomers.value} delta={t.newCustomers.delta} />
          )}
        </div>
      )}
      {m && (
        <Card title="Cómo vienen las ventas">
          <TrendChart days={m.days} full={full} />
        </Card>
      )}
      {m && (
        <div className="adm-grid adm-grid-2">
          <Card title="Más vendidos">
            <TopPackages packages={m.packages} />
          </Card>
          <Card title="¿Cuándo compran?">
            <HoursChart hours={m.hours} />
          </Card>
        </div>
      )}
      {m && (
        <div className="adm-grid adm-grid-2">
          <Card title="Clientes">
            <SplitBar
              label="Clientes del período"
              parts={[
                { key: "new", label: "Nuevos", value: m.customers.new, tone: "accent" },
                { key: "ret", label: "Volvieron a comprar", value: m.customers.returning, tone: "soft" },
              ]}
            />
            <h3 className="adm-subhead">Mejores clientes</h3>
            {!m.topPlayers.length && <Empty>Sin ventas.</Empty>}
            <ol className="adm-rank">
              {m.topPlayers.map((p) => (
                <li key={p.player}>
                  <span className="mono">{p.player}</span>
                  <span className="mono">{p.orders} ped.</span>
                  <span className="mono">{money(p.spent)}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card title="Cómo terminaron los pedidos">
            {o && o.delivered + o.inProgress + o.failed + o.refunded > 0 && (
              <p className="adm-big-line">
                <strong className="mono">{Math.round((o.delivered / (o.delivered + o.inProgress + o.failed + o.refunded)) * 100)} %</strong> entregados
              </p>
            )}
            <SplitBar
              label="Pedidos pagados del período"
              parts={[
                { key: "ok", label: "Entregados", value: o.delivered, tone: "good" },
                { key: "wip", label: "En curso o demorados", value: o.inProgress, tone: "accent" },
                { key: "bad", label: "Fallidos", value: o.failed, tone: "bad" },
                { key: "ref", label: "Devueltos", value: o.refunded, tone: "muted" },
              ]}
            />
          </Card>
        </div>
      )}
      {full && r && (
        <div className="adm-stats">
          <Stat label="Costo en JADH" value={money(r.totals.cost)} />
          <Stat label="Comisión Chytapay" value={money(r.totals.fee)} />
        </div>
      )}
      {full && r?.totals.incomplete > 0 && (
        <p className="adm-hint">
          {r.totals.incomplete} {r.totals.incomplete === 1 ? "pedido no tiene" : "pedidos no tienen"} el costo guardado (por ejemplo, cargados a mano sin costo): la ganancia es aproximada.
        </p>
      )}
      {full && (
        <Card title="Precios, costos y stock">
          <PriceTable />
        </Card>
      )}
    </>
  );
}

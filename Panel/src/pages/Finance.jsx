import { useSearchParams } from "react-router-dom";
import { FinanceSk } from "../skeleton/pages";
import { adminApi, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Card, ErrorLine, PageHead, useLoad } from "../ui";
import { Segmented, Stat } from "../kit";
import ChannelSplit from "../finance/ChannelSplit";
import Icon from "../components/Icon";
import Period, { PRESETS } from "../finance/Period";
import { TrendStat } from "../finance/metrics";
import { dayLabel } from "../finance/calc";
import TrendChart from "../finance/TrendChart";
import TopPackages from "../finance/TopPackages";
import HoursChart from "../finance/HoursChart";
import SplitBar from "../finance/SplitBar";
import TopPlayers from "../finance/TopPlayers";
import PriceTable from "../finance/PriceTable";

const pctText = (n) => `${String(n).replace(".", ",")} %`;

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
  const canal = params.get("canal") || "todo";
  const ch = { tienda: "&channel=STORE", revendedores: "&channel=RESELLER" }[canal] ?? "";
  const range = `from=${from}&to=${to}${ch}`;
  // Cambiar período no pierde el canal (y viceversa).
  const setQuery = (patch) => {
    const next = { from, to, canal, ...patch };
    if (next.canal === "todo") delete next.canal;
    setParams(next);
  };
  const { data: m, error } = useLoad(() => adminApi(`/finance/metrics?${range}`), [range]);
  const { data: r } = useLoad(() => (full ? adminApi(`/finance/report?${range}`) : Promise.resolve(null)), [range, full]);
  const t = m?.totals;
  const spark = (k) => m?.days.map((d) => d[k]);
  const o = m?.outcomes;
  const done = o ? o.delivered + o.inProgress + o.failed + o.refunded : 0;
  return (
    <>
      <PageHead title="Finanzas" sub={full ? "Cómo vienen las ventas y la ganancia de los pedidos pagados" : "Cómo vienen las ventas de los pedidos pagados"}>
        {full && (
          <a className="adm-btn adm-btn-ghost" href={`/api/admin/finance/excel?${range}`} download>
            <Icon name="download" size={16} /> Descargar Excel
          </a>
        )}
      </PageHead>
      <div className="adm-period-row">
        <div className="adm-period-line">
          <Period from={from} to={to} onChange={(v) => setQuery(v)} />
          <Segmented
            label="Canal"
            value={canal}
            onChange={(v) => setQuery({ canal: v })}
            options={[
              { value: "todo", label: "Todo" },
              { value: "tienda", label: "Tienda" },
              { value: "revendedores", label: "Revendedores" },
            ]}
          />
        </div>
        {m && (
          <p className="adm-compare">
            Comparado con {m.prev.from === m.prev.to ? `el ${dayLabel(m.prev.from)}` : `${dayLabel(m.prev.from)} – ${dayLabel(m.prev.to)}`}
          </p>
        )}
      </div>
      <ErrorLine error={error} />
      {!m && !error && <FinanceSk />}
      {t && (
        <div className="adm-stats adm-stats-4">
          {full && (
            <TrendStat
              label="Ganancia"
              value={money(t.profit.value)}
              delta={t.profit.delta}
              spark={spark("profit")}
              tone={t.profit.value < 0 ? "bad" : undefined}
              note={`margen ${pctText(t.margin.value)}`}
            />
          )}
          <TrendStat label="Vendido" value={money(t.revenue.value)} delta={t.revenue.delta} spark={spark("revenue")} />
          <TrendStat label="Pedidos" value={t.orders.value} delta={t.orders.delta} spark={spark("orders")} />
          <TrendStat label="Ticket promedio" value={money(t.avgTicket.value)} delta={t.avgTicket.delta} />
          {!full && <TrendStat label="Clientes nuevos" value={t.newCustomers.value} delta={t.newCustomers.delta} />}
        </div>
      )}
      {full && canal === "todo" && r?.channels && <ChannelSplit channels={r.channels} />}
      {m && <TrendChart days={m.days} full={full} />}
      {m && (
        <div className="adm-pair">
          <Card title="Más vendidos">
            <TopPackages packages={m.packages} />
          </Card>
          <Card title="¿Cuándo compran?" sub="Pedidos por hora del día (Argentina)">
            <HoursChart hours={m.hours} />
          </Card>
        </div>
      )}
      {m && (
        <div className="adm-pair">
          <Card title="Clientes" sub="Nuevos y los que vuelven a comprar">
            <SplitBar
              ends
              label="Clientes del período"
              parts={[
                { key: "new", label: "Nuevos", value: m.customers.new, tone: "accent" },
                { key: "ret", label: "Volvieron a comprar", value: m.customers.returning, tone: "soft" },
              ]}
            />
            <h3 className="adm-subhead">Mejores clientes</h3>
            <TopPlayers players={m.topPlayers} />
          </Card>
          <Card title="Cómo terminaron los pedidos" sub="Estado de los pedidos pagados del período">
            <SplitBar
              label="Pedidos pagados del período"
              parts={[
                { key: "ok", label: "Entregados", value: o.delivered, tone: "good" },
                { key: "wip", label: "En curso", value: o.inProgress, tone: "warn" },
                { key: "bad", label: "Fallidos", value: o.failed, tone: "bad" },
                { key: "ref", label: "Devueltos", value: o.refunded, tone: "muted" },
              ]}
            />
            {done > 0 && (
              <div className="adm-outcome">
                <strong className="mono">{Math.round((o.delivered / done) * 100)} %</strong>
                <span>
                  entregados
                  <small>
                    {o.delivered} de {done} pedidos pagados
                    {o.failed + o.refunded > 0 && ` · ${o.failed} fallidos, ${o.refunded} devueltos`}
                  </small>
                </span>
              </div>
            )}
          </Card>
        </div>
      )}
      {full && r && (
        <div className="adm-stats adm-stats-2">
          <Stat label="Costo en JADH del período" value={money(r.totals.cost)} />
          {canal !== "revendedores" && <Stat label="Comisión Chytapay del período" value={money(r.totals.fee)} />}
        </div>
      )}
      {full && r?.totals.incomplete > 0 && (
        <p className="adm-fine">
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

import { useSearchParams } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";
import { Stat } from "../kit";
import Period, { PRESETS } from "../finance/Period";
import BarChart from "../finance/BarChart";
import PriceTable from "../finance/PriceTable";

/** Finanzas: ganancias del período, más vendidos, mejores clientes, precios/costos/stock y Excel. */
export default function Finance() {
  const [params, setParams] = useSearchParams();
  const def = PRESETS[2].range(); // este mes
  const from = params.get("from") || def.from;
  const to = params.get("to") || def.to;
  const range = `from=${from}&to=${to}`;
  const { data: r, error } = useLoad(() => adminApi(`/finance/report?${range}`), [range]);
  const t = r?.totals;
  return (
    <>
      <PageHead title="Finanzas" sub="Ventas, costos y ganancia de los pedidos pagados en el período.">
        <a className="adm-btn adm-btn-primary" href={`/api/admin/finance/excel?${range}`} download>
          Descargar Excel
        </a>
      </PageHead>
      <Period from={from} to={to} onChange={(v) => setParams(v)} />
      <ErrorLine error={error} />
      {t && (
        <div className="adm-stats">
          <Stat label="Ganancia" value={money(t.profit)} tone={t.profit < 0 ? "bad" : undefined} hint={t.revenue ? `${Math.round((t.profit / t.revenue) * 100)}% de lo vendido` : null} />
          <Stat label="Vendido" value={money(t.revenue)} hint={`${t.orders} pedidos · ticket ${money(t.avgTicket)}`} />
          <Stat label="Costo en JADH" value={money(t.cost)} />
          <Stat label="Comisión Chytapay" value={money(t.fee)} />
          {t.refunds > 0 && <Stat label="Devueltos" value={t.refunds} tone="warn" />}
        </div>
      )}
      {t?.incomplete > 0 && (
        <p className="adm-hint">
          {t.incomplete} {t.incomplete === 1 ? "pedido no tiene" : "pedidos no tienen"} el costo guardado (por ejemplo, cargados a mano sin costo): la ganancia es aproximada.
        </p>
      )}
      {r && (
        <Card title="Por día">
          <BarChart days={r.days} />
        </Card>
      )}
      {r && (
        <div className="adm-grid adm-grid-2">
          <Card title="Más vendidos">
            {!r.packages.length && <Empty>Sin ventas.</Empty>}
            <ol className="adm-rank">
              {r.packages.map((p) => (
                <li key={p.id}>
                  <span className="mono">{p.id} 💎</span>
                  <span className="mono">{p.units} u.</span>
                  <span className="mono">{money(p.revenue)}</span>
                  <span className={`mono ${p.profit < 0 ? "is-neg" : ""}`}>{money(p.profit)}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card title="Mejores clientes">
            {!r.topPlayers.length && <Empty>Sin ventas.</Empty>}
            <ol className="adm-rank">
              {r.topPlayers.map((p) => (
                <li key={p.player}>
                  <span className="mono">{p.player}</span>
                  <span className="mono">{p.orders} ped.</span>
                  <span className="mono">{money(p.spent)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      )}
      <Card title="Precios, costos y stock">
        <PriceTable />
      </Card>
    </>
  );
}

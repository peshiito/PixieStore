import { money } from "../adminApi";
import { Card } from "../ui";
import SplitBar from "./SplitBar";

const ROWS = [
  { key: "STORE", label: "Tienda", tone: "accent", hint: "Compras en la tienda pública" },
  { key: "RESELLER", label: "Revendedores", tone: "soft", hint: "Pagado con su saldo" },
];

/** Con "Todo": cuánto vino de la tienda y cuánto de los revendedores (ventas, ganancia y pedidos). */
export default function ChannelSplit({ channels }) {
  return (
    <Card title="Por canal" sub="De dónde vinieron las ventas del período">
      <SplitBar
        ends
        label="Vendido por canal"
        parts={ROWS.map((r) => ({ key: r.key, label: r.label, value: channels[r.key].revenue, tone: r.tone }))}
      />
      <div className="adm-channels">
        {ROWS.map((r) => {
          const c = channels[r.key];
          const margin = c.revenue ? Math.round((c.profit / c.revenue) * 1000) / 10 : 0;
          return (
            <section key={r.key} className="adm-channel">
              <h3>
                <span className={`adm-channel-dot is-${r.tone}`} aria-hidden="true" />
                {r.label}
                <small>{r.hint}</small>
              </h3>
              <dl>
                <div>
                  <dt>Vendido</dt>
                  <dd className="mono">{money(c.revenue)}</dd>
                </div>
                <div>
                  <dt>Ganancia</dt>
                  <dd className="mono" data-tone={c.profit < 0 ? "bad" : undefined}>
                    {money(c.profit)}
                    <small> · {String(margin).replace(".", ",")} %</small>
                  </dd>
                </div>
                <div>
                  <dt>Pedidos</dt>
                  <dd className="mono">{c.orders}</dd>
                </div>
              </dl>
            </section>
          );
        })}
      </div>
    </Card>
  );
}

import { Link } from "react-router-dom";
import { adminApi, dateTime, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { Card, ErrorLine, PageHead, useLoad } from "../ui";
import { Banner } from "../kit";
import { arToday, usd } from "../format";
import { Delta } from "../finance/metrics";

// Lo que necesita a una persona: cada fila lleva a donde se resuelve.
const ATTENTION = [
  { key: "review", label: "Pagos en revisión", hint: "Parciales, de otro monto o tarde", to: "/panel/sin-entregar", perm: "orders.view" },
  { key: "failed", label: "Fallidos sin reembolsar", hint: "Devolver la plata, reintentar o cargar a mano", to: "/panel/sin-entregar", perm: "orders.view" },
  { key: "slow", label: "Entregas demoradas", hint: "Más de 15 min o el proveedor revisando", to: "/panel/sin-entregar", perm: "orders.view" },
  { key: "heldReviews", label: "Reseñas para moderar", hint: "1 a 3 estrellas o frenadas por el filtro", to: "/panel/resenas", perm: "reviews.manage" },
  { key: "revocations", label: "Arrepentimientos", hint: "Escribirle al comprador en 24 h", to: "/panel/arrepentimientos", perm: "revocations.manage" },
];
const API = { ok: "Responde", fallando: "Fallando", caida: "Caída", sin_datos: "Sin datos" };

/** Avisos importantes arriba, en orden de gravedad. */
function Alerts({ settings, provider, pending }) {
  const m = settings?.maintenance;
  const toStore = <Link to="/panel/tienda" className="adm-btn adm-btn-ghost">Ver</Link>;
  return (
    <>
      {m?.enabled && (
        <Banner tone="bad" title={m.auto ? "Tienda en mantenimiento automático" : "Tienda en mantenimiento"} action={toStore}>
          {m.auto ? `${m.reason === "chytapay_down" ? "Chytapay" : "JADH"} no responde; se apaga solo cuando vuelva.` : "No se toman pedidos hasta que lo apagues."}
        </Banner>
      )}
      {settings?.fulfillment.mode === "MANUAL" && (
        <Banner tone="warn" title="Cargas automáticas apagadas" action={<Link to="/panel/sin-entregar" className="adm-btn adm-btn-ghost">Cargar</Link>}>
          {pending ? `Hay ${pending} pedidos sin entregar: los que estén pagos se cargan a mano desde ahí.` : "Los pedidos pagos van a esperar en Sin entregar."}
        </Banner>
      )}
      {provider?.api.status === "caida" && <Banner tone="bad" title="JADH no responde">Desde {dateTime(provider.api.failingSince)}.</Banner>}
      {provider?.low ? (
        <Banner tone="bad" title="Sin saldo en JADH">Las recargas esperan hasta que cargues saldo.</Banner>
      ) : (
        provider?.lowStock && (
          <Banner tone="warn" title="Stock bajo">
            El saldo libre cubre {provider.top?.covers} recargas de {provider.top?.diamonds} 💎 (el más vendido).
          </Banner>
        )
      )}
    </>
  );
}

export default function Dashboard() {
  const me = useMe();
  const { data, error } = useLoad(() => adminApi("/summary"), []);
  const { data: settings } = useLoad(() => (me.can("store.manage") ? adminApi("/settings") : Promise.resolve(null)), []);
  const { data: provider } = useLoad(() => (me.can("provider.view") ? adminApi("/provider") : Promise.resolve(null)), []);
  // Hoy contra ayer (mismo endpoint de las métricas: un día se compara con el anterior).
  const seesMetrics = me.can("finance.view") || me.can("metrics.view");
  const { data: today } = useLoad(() => (seesMetrics ? adminApi(`/finance/metrics?from=${arToday()}&to=${arToday()}`) : Promise.resolve(null)), []);
  const { data: pending } = useLoad(() => (me.can("orders.view") ? adminApi("/orders/pending") : Promise.resolve([])), []);
  const items = ATTENTION.filter((a) => me.can(a.perm));
  const count = data ? items.reduce((s, a) => s + (data.attention[a.key] || 0), 0) : 0;
  return (
    <>
      <PageHead title={`Hola, ${me.name.split(" ")[0]}`} sub={data && (count ? `${count} cosas para atender` : "Todo al día")} />
      <ErrorLine error={error} />
      <Alerts settings={settings} provider={provider} pending={pending?.length} />
      {data && (
        <div className="adm-grid">
          <Card className="adm-metric">
            <span>Pedidos de hoy</span>
            <strong className="mono">{data.ordersToday}</strong>
            {today && <Delta delta={today.totals.orders.delta} vs="que ayer" />}
          </Card>
          <Card className="adm-metric">
            <span>Vendido hoy</span>
            <strong className="mono">{money(data.salesToday)}</strong>
            {today && <Delta delta={today.totals.revenue.delta} vs="que ayer" />}
            {today && (
              <small>
                {today.totals.profit && <>Ganancia {money(today.totals.profit.value)} · </>}
                <Link to="/panel/finanzas">Ver métricas</Link>
              </small>
            )}
          </Card>
          {provider && (
            <Card className={`adm-metric ${provider.low ? "is-bad" : ""}`}>
              <span>Saldo en JADH</span>
              <strong className="mono">{usd(provider.balance)}</strong>
              <small>
                Libre {usd(provider.free)}
                {provider.reserved > 0 && <> · reservado {usd(provider.reserved)}</>}
                {provider.coversCheapest !== null && <> · alcanza para {provider.coversCheapest} del más barato</>}
              </small>
              <small>
                API {API[provider.api.status]} · revisado {dateTime(provider.checkedAt)}
              </small>
            </Card>
          )}
        </div>
      )}
      {data && (
        <Card title="Para atender">
          <ul className="adm-list">
            {items.map((a) => (
              <li key={a.key}>
                <Link to={a.to} className="adm-row">
                  <span className="adm-row-main">
                    <strong>{a.label}</strong>
                    <small>{a.hint}</small>
                  </span>
                  <span className={`adm-count ${data.attention[a.key] ? "is-on" : ""}`}>{data.attention[a.key]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

import { Link } from "react-router-dom";
import { usd } from "../format";
import CountUp from "../motion/CountUp";

const API = { ok: ["ok", "API respondiendo"], fallando: ["warn", "La API está fallando"], caida: ["bad", "API caída"], sin_datos: ["muted", "Sin datos todavía"] };

/** Saldo en JADH: cuánto hay, cuánto está comprometido y si la API contesta. */
export default function ProviderCard({ provider }) {
  const [tone, label] = API[provider.api.status] ?? API.sin_datos;
  return (
    <section className={`adm-card adm-prov ${provider.low ? "is-low" : ""}`} aria-labelledby="prov-t">
      <h2 id="prov-t">Saldo en JADH</h2>
      <strong className="mono adm-prov-big">
        <CountUp>{usd(provider.balance)}</CountUp>
      </strong>
      <p className="adm-prov-sub">
        {provider.coversCheapest !== null ? `Alcanza para ${provider.coversCheapest.toLocaleString("es-AR")} recargas del paquete más barato` : "Todavía no hay costos para calcular cuánto alcanza"}
      </p>
      <dl className="adm-prov-rows">
        <div>
          <dt>Libre</dt>
          <dd className="mono">{usd(provider.free)}</dd>
        </div>
        <div>
          <dt>Comprometido en pedidos pagos</dt>
          <dd className="mono">{usd(provider.reserved)}</dd>
        </div>
      </dl>
      <p className={`adm-prov-api tone-dot-${tone}`}>
        <span aria-hidden="true" />
        {label}
        {provider.low && <strong> · saldo bajo</strong>}
      </p>
      <Link to="/finanzas" className="adm-link">
        Precios y stock →
      </Link>
    </section>
  );
}

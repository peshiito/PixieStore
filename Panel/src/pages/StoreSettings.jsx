import { useState } from "react";
import { adminApi, dateTime, money } from "../adminApi";
import { ActionButton, Card, ErrorLine, PageHead, useLoad } from "../ui";
import { Banner, NumberField, Segmented, Toggle } from "../kit";
import { ago } from "../format";
import { FeesForm, NumberSetting } from "./StoreSettingsForms";

const REASON = { jadh_down: "JADH no responde", chytapay_down: "Chytapay no responde" };
const patch = (path, body) => adminApi(`/settings/${path}`, { method: "PATCH", body });

/** Cómo funciona la tienda: cargas, mantenimiento, dólar, comisión y aviso de stock. */
export default function StoreSettings() {
  const { data: s, error, reload } = useLoad(() => adminApi("/settings"), []);
  const [ask, setAsk] = useState(null); // "fulfillment" | "maintenance": cambio que pide confirmar
  const [message, setMessage] = useState("");
  const [manualRate, setManualRate] = useState("");
  if (!s) return <ErrorLine error={error} />;
  const auto = s.fulfillment.mode === "AUTO";
  const m = s.maintenance;
  return (
    <>
      <PageHead title="Tienda" sub="Cada cambio queda registrado con tu nombre." />
      <ErrorLine error={error} />

      <Card title="Cargas automáticas">
        <Toggle
          label="Cargar los pedidos solos con JADH"
          hint={auto ? "Al pagarse, la recarga sale sola." : "Apagadas: los pedidos pagos esperan en Sin entregar para que los cargues a mano."}
          checked={auto}
          onChange={(on) => (on ? patch("fulfillment", { mode: "AUTO" }).then(reload) : setAsk("fulfillment"))}
        />
        {ask === "fulfillment" && (
          <div className="adm-confirm">
            <p>La tienda sigue vendiendo, pero nada se carga solo hasta que las vuelvas a prender. Los pedidos pagos quedan en Sin entregar con “Ya lo cargué”.</p>
            <ActionButton label="Apagar cargas automáticas" confirm="Sí, apagarlas" run={() => patch("fulfillment", { mode: "MANUAL" })} onDone={() => (setAsk(null), reload())} />
            <button className="adm-btn adm-btn-ghost" onClick={() => setAsk(null)}>Cancelar</button>
          </div>
        )}
      </Card>

      <Card title="Mantenimiento">
        {m.enabled && (
          <Banner tone="warn" title={m.auto ? `Automático: ${REASON[m.reason] ?? "proveedor caído"}` : "Puesto a mano"}>
            Desde {dateTime(m.since)} ({ago(m.since)}). {m.auto ? "Se apaga solo cuando vuelva a responder." : "La tienda no toma pedidos hasta que lo apagues."}
          </Banner>
        )}
        <Toggle
          label="Tienda en mantenimiento"
          hint="No se toman pedidos nuevos; lo ya pagado sigue su curso y el seguimiento funciona."
          checked={m.enabled}
          onChange={(on) => (on ? (setMessage(m.message || ""), setAsk("maintenance")) : patch("maintenance", { enabled: false }).then(reload))}
        />
        {ask === "maintenance" && (
          <div className="adm-confirm">
            <label className="adm-field">
              <span>Mensaje para los compradores (opcional)</span>
              <input value={message} maxLength={160} onChange={(e) => setMessage(e.target.value)} placeholder="Ej: Volvemos a las 20 h…" autoComplete="off" />
            </label>
            <ActionButton label="Poner en mantenimiento" confirm="Sí, cerrar la tienda" run={() => patch("maintenance", { enabled: true, message: message.trim() || null })} onDone={() => (setAsk(null), reload())} />
            <button className="adm-btn adm-btn-ghost" onClick={() => setAsk(null)}>Cancelar</button>
          </div>
        )}
        <NumberSetting
          label="Si JADH o Chytapay no responden, esperar"
          suffix="min"
          value={s.watch.downMinutes}
          hint="Después la tienda pasa sola a mantenimiento (1 a 10 minutos)."
          save={(n) => patch("watch", { downMinutes: n })}
          onDone={reload}
        />
      </Card>

      <Card title="Dólar">
        <p className="adm-hint">Para pasar a pesos lo que cobra JADH y calcular la ganancia. Cada recarga guarda el dólar del momento.</p>
        <Segmented
          label="De dónde sale el dólar"
          value={s.usdRate.mode}
          options={[{ value: "auto", label: "Automático" }, { value: "manual", label: "Manual" }]}
          onChange={(mode) => (mode === "auto" || s.usdRate.manual ? patch("usd-rate", { mode }).then(reload) : setManualRate(""))}
        />
        <p className="adm-hint">
          Automático (USDT en Binance P2P): {s.usdRate.auto ? <><strong className="mono">{money(s.usdRate.auto.value)}</strong> · {s.usdRate.auto.source} · {ago(s.usdRate.auto.at)}</> : "todavía sin datos"}
        </p>
        <form className="adm-inline-form" onSubmit={(e) => (e.preventDefault(), manualRate && patch("usd-rate", { mode: "manual", manual: Number(manualRate) }).then(reload))}>
          <NumberField label="Manual: a cuánto compraste" prefix="$" decimals value={manualRate || (s.usdRate.manual ?? "")} onChange={setManualRate} name="manualRate" />
          <button className="adm-btn adm-btn-primary" disabled={!manualRate}>Usar este valor</button>
        </form>
      </Card>

      <Card title="Comisión de Chytapay">
        <FeesForm fees={s.fees} save={(body) => patch("fees", body)} onDone={reload} />
      </Card>

      <Card title="Aviso de stock bajo">
        <NumberSetting
          label="Avisarme cuando el saldo cubra menos de"
          suffix="recargas"
          value={s.stock.lowStockRecharges}
          hint="Del paquete más vendido (últimos 30 días). 0 = sin aviso."
          save={(n) => patch("stock", { lowStockRecharges: n })}
          onDone={reload}
        />
      </Card>
    </>
  );
}

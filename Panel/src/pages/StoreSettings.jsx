import { useState } from "react";
import { SettingsSk } from "../skeleton/pages";
import { adminApi, dateTime, money } from "../adminApi";
import { ActionButton, ErrorLine, PageHead, useLoad } from "../ui";
import { NumberField, Segmented, SettingCard, Switch } from "../kit";
import Icon from "../components/Icon";
import { ago } from "../format";
import { FeesForm, NumberSetting } from "./StoreSettingsForms";
import { notify } from "../lib/notify";

const REASON = { jadh_down: "JADH no responde", chytapay_down: "Chytapay no responde" };
const patch = (path, body) => adminApi(`/settings/${path}`, { method: "PATCH", body });
/** Guarda un ajuste y avisa el resultado. */
const save = (path, body, ok, reload) =>
  patch(path, body)
    .then(() => notify.ok(ok))
    .catch((e) => notify.error(e.message))
    .then(reload);

/** Cómo funciona la tienda: mantenimiento, cargas, dólar, comisión y aviso de stock. */
export default function StoreSettings() {
  const { data: s, error, reload } = useLoad(() => adminApi("/settings"), []);
  const [ask, setAsk] = useState(null); // "fulfillment" | "maintenance": cambio que pide confirmar
  const [message, setMessage] = useState("");
  const [manualRate, setManualRate] = useState("");
  if (!s) return error ? <ErrorLine error={error} /> : <SettingsSk />;
  const auto = s.fulfillment.mode === "AUTO";
  const m = s.maintenance;
  const done = () => (setAsk(null), reload());
  return (
    <div className="adm-narrow">
      <PageHead title="Tienda" sub="Cómo funciona la tienda para los compradores. Cada cambio queda registrado con tu nombre." />
      <ErrorLine error={error} />

      <SettingCard
        title="Mantenimiento"
        sub="Cierra la tienda: no se toman pedidos nuevos; lo ya pagado sigue su curso y el seguimiento funciona."
        control={
          <span className="adm-setting-ctl">
            <span className={`adm-store-pill ${m.enabled ? "is-off" : ""}`}>
              <i aria-hidden="true" />
              {m.enabled ? `Cerrada ${ago(m.since)}` : "Abierta"}
            </span>
            <Switch label="Tienda en mantenimiento" checked={m.enabled || ask === "maintenance"} onChange={(on) => (on ? (setMessage(m.message || ""), setAsk("maintenance")) : ask ? setAsk(null) : save("maintenance", { enabled: false }, "Tienda abierta de nuevo", reload))} />
          </span>
        }
      >
        {m.enabled && (
          <p className="adm-reason tone-warn">
            <Icon name="alert" size={16} />
            <span>
              {m.auto ? `Automático: ${REASON[m.reason] ?? "proveedor caído"}. Se apaga solo cuando vuelva a responder.` : "Puesto a mano: la tienda no toma pedidos hasta que lo apagues."} Desde {dateTime(m.since)}.
              {m.message && <> Mensaje: “{m.message}”</>}
            </span>
          </p>
        )}
        {ask === "maintenance" && (
          <div className="adm-confirm2">
            <label className="adm-field">
              <span>Mensaje para los compradores (opcional)</span>
              <textarea rows={2} value={message} maxLength={160} onChange={(e) => setMessage(e.target.value)} placeholder="Ej: Volvemos a las 20 h…" autoComplete="off" />
            </label>
            <div className="adm-actions adm-actions-end">
              <button className="adm-btn adm-btn-ghost" onClick={() => setAsk(null)}>Cancelar</button>
              <ActionButton label="Cerrar la tienda" confirm="Sí, cerrarla" run={() => patch("maintenance", { enabled: true, message: message.trim() || null })} done="Tienda en mantenimiento" onDone={done} />
            </div>
          </div>
        )}
      </SettingCard>

      <SettingCard
        title="Cargas automáticas"
        sub={auto ? "Al pagarse un pedido, la recarga sale sola con JADH." : "Apagadas: los pedidos pagos esperan en Sin entregar para que los cargues a mano."}
        control={<Switch label="Cargar los pedidos solos con JADH" checked={auto && ask !== "fulfillment"} onChange={(on) => (on ? (ask ? setAsk(null) : save("fulfillment", { mode: "AUTO" }, "Cargas automáticas prendidas", reload)) : setAsk("fulfillment"))} />}
      >
        {ask === "fulfillment" && (
          <div className="adm-confirm2">
            <p>La tienda sigue vendiendo, pero nada se carga solo hasta que las vuelvas a prender. Los pedidos pagos quedan en Sin entregar con “Ya lo cargué”.</p>
            <div className="adm-actions adm-actions-end">
              <button className="adm-btn adm-btn-ghost" onClick={() => setAsk(null)}>Cancelar</button>
              <ActionButton label="Apagar cargas automáticas" confirm="Sí, apagarlas" run={() => patch("fulfillment", { mode: "MANUAL" })} done="Cargas automáticas apagadas" onDone={done} />
            </div>
          </div>
        )}
      </SettingCard>

      <SettingCard
        title="Si JADH o Chytapay no responden"
        sub="La tienda pasa sola a mantenimiento y vuelve sola cuando responden (1 a 10 minutos)."
        control={<NumberSetting label="Minutos de espera" before="Esperar" after="min" value={s.watch.downMinutes} save={(n) => patch("watch", { downMinutes: n })}
            done={(n) => `Espera guardada: ${n} min`} onDone={reload} />}
      />

      <SettingCard
        title="Dólar"
        sub="Para pasar a pesos lo que cobra JADH y calcular la ganancia. Cada recarga guarda el dólar del momento."
        control={
          <Segmented
            label="De dónde sale el dólar"
            value={s.usdRate.mode}
            options={[{ value: "auto", label: "Automático" }, { value: "manual", label: "Manual" }]}
            onChange={(mode) => (mode === "auto" || s.usdRate.manual ? save("usd-rate", { mode }, mode === "auto" ? "Dólar automático" : "Dólar manual", reload) : setManualRate(""))}
          />
        }
      >
        <p className="adm-rate">
          <Icon name="refresh" size={14} />
          {s.usdRate.auto ? (
            <>
              <strong className="mono">{money(s.usdRate.auto.value)}</strong> · USDT en {s.usdRate.auto.source} · {ago(s.usdRate.auto.at)}
            </>
          ) : (
            "Automático: todavía sin datos"
          )}
        </p>
        <form className="adm-inline-form" onSubmit={(e) => (e.preventDefault(), manualRate && save("usd-rate", { mode: "manual", manual: Number(manualRate) }, `Dólar manual: ${money(Number(manualRate))}`, reload))}>
          <NumberField label="Manual: a cuánto compraste" prefix="$" decimals value={manualRate || (s.usdRate.manual ?? "")} onChange={setManualRate} name="manualRate" />
          <button className="adm-btn adm-btn-primary" disabled={!manualRate}>Usar este valor</button>
        </form>
      </SettingCard>

      <SettingCard title="Comisión de Chytapay" sub="Lo que cobra Chytapay por cada pago, para calcular la ganancia real.">
        <FeesForm fees={s.fees} save={(body) => patch("fees", body)} onDone={reload} />
      </SettingCard>

      <SettingCard title="Aviso de stock bajo" sub="Un aviso en el Inicio cuando el saldo de JADH alcanza para poco. 0 = sin aviso.">
        <NumberSetting
          label="Recargas mínimas"
          before="Avisarme cuando el saldo alcance para menos de"
          after="recargas del más vendido"
          value={s.stock.lowStockRecharges}
          save={(n) => patch("stock", { lowStockRecharges: n })}
          done={(n) => (n ? `Aviso con menos de ${n} recargas` : "Aviso de stock apagado")}
          onDone={reload}
        />
      </SettingCard>
    </div>
  );
}

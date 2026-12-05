import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../adminApi";
import { ActionButton } from "../ui";
import Icon from "./Icon";

const post = (code, path, body = {}) => () => adminApi(`/orders/${code}/${path}`, { method: "POST", body });

/** "Ya lo cargué": abre una franja con el costo (opcional, si lo cargó con otro proveedor) y confirmar. */
export function ManualStrip({ code, onDone, onCancel }) {
  const [cost, setCost] = useState("");
  return (
    <div className="adm-strip">
      <label htmlFor={`cost-${code}`}>¿Lo cargaste por tu cuenta?</label>
      <span className="adm-strip-field">
        <span aria-hidden="true">$</span>
        <input
          id={`cost-${code}`}
          name="costArs"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Lo que te costó (opcional)"
          value={cost}
          onChange={(e) => setCost(e.target.value.replace(/\D/g, ""))}
        />
      </span>
      <ActionButton label="Confirmar" run={post(code, "manual-done", cost ? { costArs: Number(cost) } : {})} done="Marcado como cargado a mano" onDone={onDone} />
      <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  );
}

/** Los botones que corresponden según el motivo (why-pending del backend). */
export function ReasonActions({ code, action, onDone }) {
  const [manual, setManual] = useState(false);
  if (action === "esperar") {
    return (
      <Link to={`/pedidos/${code}`} className="adm-btn adm-btn-ghost">
        Ver detalle
      </Link>
    );
  }
  const canManual = action === "cargar_a_mano" || action === "reintentar_o_devolver";
  return (
    <>
      <div className="adm-actions">
        {action === "aprobar_o_devolver" && <ActionButton label="Aprobar igual" confirm="¿Entró completo? Aprobar" run={post(code, "approve")} done="Pago aprobado: la recarga sale ahora" onDone={onDone} />}
        {action === "reintentar_o_devolver" && <ActionButton label="Reintentar recarga" confirm="Sí, reintentar" run={post(code, "retry")} done="Recarga reintentada" onDone={onDone} />}
        {canManual && (
          <button type="button" className={`adm-btn ${action === "cargar_a_mano" ? "adm-btn-primary" : "adm-btn-ghost"}`} aria-expanded={manual} onClick={() => setManual((v) => !v)}>
            Ya lo cargué
          </button>
        )}
        {action !== "cargar_a_mano" && (
          <ActionButton label="Marcar reembolsado" confirm="Ya devolví la plata" run={post(code, "refunded")} done="Marcado como reembolsado" onDone={onDone} variant="ghost" />
        )}
      </div>
      {manual && <ManualStrip code={code} onDone={onDone} onCancel={() => setManual(false)} />}
    </>
  );
}

const REASON_TONE = { FALLIDO: "bad", REVISION: "warn", DEMORADO: "warn" };
const REASON_ICON = { bad: "xCircle", warn: "alert", info: "help" };

/** El motivo en su caja de color (rojo si falló, ámbar si hay que mirar, azul si solo hay que esperar). */
export function Reason({ status, text }) {
  const tone = REASON_TONE[status] || "info";
  return (
    <p className={`adm-reason tone-${tone}`}>
      <Icon name={REASON_ICON[tone]} size={16} />
      <span>{text}</span>
    </p>
  );
}

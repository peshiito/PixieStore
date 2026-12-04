import { useState } from "react";
import { adminApi } from "../adminApi";
import { ActionButton } from "../ui";
import { NumberField } from "../kit";

const post = (code, path, body = {}) => () => adminApi(`/orders/${code}/${path}`, { method: "POST", body });

/** "Ya lo cargué": marca el pedido entregado. El costo (si lo cargó con otro proveedor) es opcional. */
export function ManualDone({ code, onDone }) {
  const [cost, setCost] = useState("");
  return (
    <div className="adm-manual">
      <NumberField label="Lo que te costó (opcional)" prefix="$" value={cost} onChange={setCost} name="costArs" />
      <ActionButton
        label="Ya lo cargué"
        confirm="Sí, ya está cargado"
        run={post(code, "manual-done", cost ? { costArs: Number(cost) } : {})}
        onDone={onDone}
      />
    </div>
  );
}

/** Los botones que corresponden según el motivo (why-pending del backend). */
export function ReasonActions({ code, action, onDone }) {
  if (action === "esperar") return null;
  return (
    <div className="adm-actions">
      {action === "aprobar_o_devolver" && (
        <ActionButton label="Aprobar pago" confirm="¿Entró completo? Aprobar" run={post(code, "approve")} onDone={onDone} />
      )}
      {action === "reintentar_o_devolver" && (
        <ActionButton label="Reintentar recarga" confirm="Sí, reintentar" run={post(code, "retry")} onDone={onDone} />
      )}
      {(action === "cargar_a_mano" || action === "reintentar_o_devolver") && <ManualDone code={code} onDone={onDone} />}
      {action !== "cargar_a_mano" && (
        <ActionButton label="Marcar reembolsado" confirm="Ya devolví la plata" run={post(code, "refunded")} onDone={onDone} variant="ghost" />
      )}
    </div>
  );
}

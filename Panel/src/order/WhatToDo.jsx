import { adminApi } from "../adminApi";
import { ActionButton, Card } from "../ui";
import { Reason, ReasonActions, ManualStrip } from "../components/OrderActions";
import { useState } from "react";

/** "Qué pasó": por qué no se entregó y los botones que corresponden. Nada si está todo bien. */
export default function WhatToDo({ o, manage, reload }) {
  const [manual, setManual] = useState(false);
  const code = o.code;
  const waiting = manage && ["PENDIENTE", "DEMORADO"].includes(o.status) && o.pending?.action === "esperar";
  if (o.pending) {
    return (
      <Card title="Qué pasó">
        <div className="adm-stack">
          <Reason status={o.status} text={o.pending.text} />
          {manage && o.pending.action !== "esperar" && <ReasonActions code={code} action={o.pending.action} onDone={reload} />}
          {waiting && !manual && (
            <div className="adm-actions">
              <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setManual(true)}>
                Ya lo cargué
              </button>
            </div>
          )}
          {waiting && manual && <ManualStrip code={code} onDone={reload} onCancel={() => setManual(false)} />}
          {manage && <p className="adm-fine">Los botones piden un segundo toque para confirmar.</p>}
        </div>
      </Card>
    );
  }
  if (manage && o.status === "VENCIDO") {
    return (
      <Card title="Qué pasó">
        <div className="adm-stack">
          <Reason status="VENCIDO" text="No se pagó a tiempo. Si igual entró plata, devolvela y marcalo reembolsado." />
          <div className="adm-actions">
            <ActionButton label="Marcar reembolsado" confirm="Ya devolví la plata" run={() => adminApi(`/orders/${code}/refunded`, { method: "POST", body: {} })} done="Marcado como reembolsado" onDone={reload} variant="ghost" />
          </div>
        </div>
      </Card>
    );
  }
  return null;
}

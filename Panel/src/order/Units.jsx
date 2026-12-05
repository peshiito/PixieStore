import { Badge, Card } from "../ui";

const UNIT = {
  QUEUED: ["En cola", "muted", "clock"],
  SENDING: ["Enviando", "info", "refresh"],
  PROCESSING: ["En proceso", "info", "refresh"],
  REVIEW: ["En revisión", "warn", "hourglass"],
  COMPLETED: ["Entregada", "ok", "checkCircle"],
  FAILED: ["Fallida", "bad", "xCircle"],
  MANUAL: ["Cargada a mano", "ok", "check"],
};

/** Una fila por recarga mandada (o por mandar) a JADH. */
export default function Units({ units }) {
  return (
    <Card title="Recargas en JADH">
      {!units.length ? (
        <p className="adm-muted">Todavía no se mandó nada al proveedor.</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-dtable is-static">
            <thead>
              <tr>
                <th>Referencia</th>
                <th>Paquete</th>
                <th>Estado</th>
                <th className="num">Intentos</th>
              </tr>
            </thead>
            <tbody>
              {units.map((u) => {
                const [label, tone, icon] = UNIT[u.status] || [u.status, "muted"];
                return (
                  <tr key={u.id}>
                    <td className="mono">
                      {u.externalOrderId}
                      {u.jadhOrderId && <small>JADH {u.jadhOrderId}</small>}
                      {u.lastError && <small className="adm-err-text">{u.lastError}</small>}
                    </td>
                    <td>{Number(u.packageId).toLocaleString("es-AR")} diamantes</td>
                    <td><Badge tone={tone} icon={icon}>{label}</Badge></td>
                    <td className="num mono">{u.attempts}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

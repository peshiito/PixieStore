import { Link } from "react-router-dom";
import { dateTime } from "../adminApi";
import { Banner } from "../kit";

/** Avisos importantes arriba, en orden de gravedad. */
export default function Alerts({ settings, provider, pending, toAttend }) {
  const m = settings?.maintenance;
  const toStore = <Link to="/tienda" className="adm-btn adm-btn-ghost">Ver</Link>;
  return (
    <>
      {m?.enabled && (
        <Banner tone="bad" title={m.auto ? "Tienda en mantenimiento automático" : "Tienda en mantenimiento"} action={toStore}>
          {m.auto ? `${m.reason === "chytapay_down" ? "Chytapay" : "JADH"} no responde; se apaga solo cuando vuelva.` : "No se toman pedidos hasta que lo apagues."}
        </Banner>
      )}
      {provider?.api.status === "caida" && <Banner tone="bad" title="JADH no responde">Desde {dateTime(provider.api.failingSince)}.</Banner>}
      {provider?.low ? (
        <Banner tone="bad" title="Sin saldo en JADH">Las recargas esperan hasta que cargues saldo.</Banner>
      ) : (
        provider?.lowStock && (
          <Banner tone="warn" title="Stock bajo">
            El saldo libre cubre {provider.top?.covers} recargas de {provider.top?.diamonds} diamantes (el más vendido).
          </Banner>
        )
      )}
      {settings?.fulfillment.mode === "MANUAL" && (
        <Banner tone="warn" title="Cargas automáticas apagadas" action={<Link to="/tienda" className="adm-btn adm-btn-ghost">Prender</Link>}>
          Los pedidos pagos esperan en Sin entregar para que los cargues a mano.
        </Banner>
      )}
      {pending > 0 && (
        <Banner tone="warn" title={pending === 1 ? "1 pedido espera que lo revises" : `${pending} pedidos esperan que los revises`} action={<Link to="/sin-entregar" className="adm-btn">Atender</Link>} />
      )}
      {!pending && toAttend > 0 && <Banner tone="info" title={`${toAttend} ${toAttend === 1 ? "cosa" : "cosas"} para atender`} />}
    </>
  );
}

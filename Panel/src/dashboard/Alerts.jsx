import { Link } from "react-router-dom";
import { dateTime, money } from "../adminApi";
import { Banner } from "../kit";

/** Avisos importantes arriba, en orden de gravedad. */
export default function Alerts({ settings, provider, pending, toAttend, resellers }) {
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
      {(resellers?.short || resellers?.walletMismatches > 0) && (
        <Banner tone={resellers.walletMismatches > 0 ? "bad" : "warn"} title={resellers.walletMismatches > 0 ? "Diferencia en la billetera de un revendedor" : "El saldo de JADH no cubre lo que tienen cargado los revendedores"} action={<Link to="/revendedores" className="adm-btn adm-btn-ghost">Ver</Link>}>
          {resellers.walletMismatches > 0 ? "El control diario encontró un saldo que no coincide con sus movimientos." : `Tienen ${money(resellers.owedArs)} y JADH cubre ${money(resellers.coverArs)}.`}
        </Banner>
      )}
      {resellers?.topupsToReview > 0 && (
        <Banner tone="warn" title={resellers.topupsToReview === 1 ? "1 carga de saldo por Binance para revisar" : `${resellers.topupsToReview} cargas de saldo por Binance para revisar`} action={<Link to="/revendedores/cargas" className="adm-btn">Revisar</Link>}>
          No se acreditaron solas: otra cuenta, otro monto o todavía no aparecen en tu Binance.
        </Banner>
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

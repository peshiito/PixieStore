import { useState } from "react";
import { TbodySk } from "../skeleton/pages";
import { adminApi, money } from "../adminApi";
import { useMe } from "../AdminApp";
import { ActionButton, Badge, ErrorLine, useLoad } from "../ui";
import { Link } from "react-router-dom";
import { NumberField } from "../kit";
import { ago, usd } from "../format";

const WARN = {
  perdida: ["bad", "A pérdida"],
  margen_bajo: ["warn", "Deja poco"],
  sin_costo: ["muted", "Sin costo de JADH"],
};

/** Precios, costos, ganancia y stock por paquete, con calculadora de margen. */
export default function PriceTable() {
  const me = useMe();
  const [margin, setMargin] = useState("");
  const m = margin === "" ? null : Math.min(90, Number(margin));
  const { data, error, reload } = useLoad(() => adminApi(`/finance/packages${m !== null ? `?margin=${m}` : ""}`), [m]);
  const canEdit = me.can("packages.edit");
  return (
    <>
      <div className="adm-pricetools">
        <NumberField label="Margen que querés ganar" suffix="%" value={margin} onChange={setMargin} name="margin" hint="Te muestra a cuánto vender cada paquete (después de la comisión)." />
        {data && (
          <p className="adm-hint">
            Dólar: <strong className="mono">{data.rate ? money(data.rate.value) : "sin cotización"}</strong>
            {data.rate && <> · {data.rate.mode === "manual" ? "cargado a mano" : `${data.rate.source}, ${ago(data.rate.at)}`}</>}
            {me.can("store.manage") && <> · <Link to="/tienda">cambiar</Link></>}
            <br />
            Saldo libre en JADH: <strong className="mono">{usd(data.balance.free)}</strong>
            {data.balance.reserved > 0 && <> (reservado {usd(data.balance.reserved)} para pedidos pagos)</>}
            {!data.balance.limited && <> · cargas a mano: el saldo no limita la venta</>}
          </p>
        )}
      </div>
      <ErrorLine error={error} />
      <div className="adm-table-wrap">
        <table className="adm-table adm-prices">
          <thead>
            <tr>
              <th scope="col">Paquete</th>
              <th scope="col">Costo</th>
              <th scope="col">Precio</th>
              <th scope="col">Comisión</th>
              <th scope="col">Ganancia</th>
              <th scope="col">Stock</th>
              {m !== null && <th scope="col">Sugerido</th>}
            </tr>
          </thead>
          <tbody>
            {!data && !error && <TbodySk cols={m !== null ? [130, 70, 80, 60, 70, 50, 70] : [130, 70, 80, 60, 70, 50]} />}
            {data?.rows.map((r) => (
              <tr key={r.id} className={r.stock.onSale ? "" : "is-off"}>
                <th scope="row" className="mono">
                  {r.diamonds.toLocaleString("es-AR")} <span className="adm-unit">diamantes</span>
                </th>
                <td data-label="Costo" className="mono">
                  {r.costArs === null ? "—" : money(r.costArs)}
                  <small>{usd(r.costUsd)}</small>
                </td>
                <td data-label="Precio" className="mono">{money(r.priceArs)}</td>
                <td data-label="Comisión" className="mono">{money(r.fee)}</td>
                <td data-label="Ganancia" className={`mono ${r.profit < 0 ? "is-neg" : ""}`}>
                  {r.profit === null ? "—" : money(r.profit)}
                  {r.margin !== null && <small>{r.margin}%</small>}
                  {WARN[r.warning] && <Badge tone={WARN[r.warning][0]}>{WARN[r.warning][1]}</Badge>}
                </td>
                <td data-label="Stock" className="mono">
                  {!r.stock.active ? <Badge tone="muted">Pausado</Badge> : !r.stock.jadhAvailable ? <Badge tone="bad">JADH sin stock</Badge> : r.stock.byBalance === null ? "—" : r.stock.byBalance === 0 ? <Badge tone="bad">Sin saldo</Badge> : r.stock.byBalance}
                </td>
                {m !== null && (
                  <td data-label="Sugerido" className="mono">
                    {r.suggestedPrice === null ? "—" : money(r.suggestedPrice)}
                    {canEdit && r.suggestedPrice && r.suggestedPrice !== r.priceArs && (
                      <ActionButton
                        label="Usar"
                        confirm={`Cambiar a ${money(r.suggestedPrice)}`}
                        variant="ghost"
                        run={() => adminApi(`/packages/${r.id}`, { method: "PATCH", body: { priceArs: r.suggestedPrice } })}
                        done={`Precio cambiado a ${money(r.suggestedPrice)}`}
                        onDone={reload}
                      />
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="adm-hint">Stock = cuántas recargas de ese paquete paga el saldo libre (el saldo es uno solo para todos). En la tienda solo se ve “Sin stock”, nunca el número.</p>
    </>
  );
}

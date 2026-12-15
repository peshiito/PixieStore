import { InCardRowsSk } from "../skeleton/pages";
import { useState } from "react";
import { adminApi, money } from "../adminApi";
import { Card, ErrorLine, PageHead, useLoad } from "../ui";
import { useMe } from "../AdminApp";
import { notify } from "../lib/notify";
import MinTopup from "./MinTopup";

const nf = new Intl.NumberFormat("es-AR");
const digits = (v) => v.replace(/\D/g, "");

/** Precio de revendedor de cada paquete (vacío = no se vende a revendedores) y lo que deja. */
export default function Prices() {
  const me = useMe();
  const seeCost = me.can("finance.view");
  const { data, error, reload } = useLoad(
    () => Promise.all([adminApi("/packages"), seeCost ? adminApi("/finance/packages").catch(() => null) : null]),
    [seeCost],
  );
  const [packs, fin] = data ?? [];
  return (
    <>
      <PageHead title="Productos y precios" sub="Lo que paga un revendedor por cada paquete. Si lo dejás vacío, ese paquete no aparece en su portal." />
      {me.can("store.manage") && <MinTopup />}
      <ErrorLine error={error} />
      <Card title="Precios de revendedor" sub={seeCost ? "La ganancia descuenta el costo en JADH y la comisión del cobro." : undefined}>
        {!packs && !error && <InCardRowsSk rows={6} cols={[120, 110, 120, 80]} label="Cargando los precios…" />}
        <ul className="adm-list adm-rs-prices">
          {packs?.map((p) => (
            <PriceRow key={p.id} p={p} fin={fin} onSaved={reload} />
          ))}
        </ul>
      </Card>
    </>
  );
}

function PriceRow({ p, fin, onSaved }) {
  const [value, setValue] = useState(p.resellerPriceArs ? String(p.resellerPriceArs) : "");
  const [busy, setBusy] = useState(false);
  const row = fin?.rows.find((r) => r.id === p.id);
  const price = Number(value) || 0;
  const dirty = (p.resellerPriceArs ?? 0) !== price;
  const fee = fin ? Math.round((price * fin.fees.chytapayPercent) / 100 + fin.fees.chytapayFixedArs) : 0;
  const profit = row?.costArs != null && price ? price - fee - row.costArs : null;
  const margin = profit != null ? Math.round((profit / price) * 1000) / 10 : null;
  const tone = margin == null ? "" : margin < 0 ? "bad" : margin < 10 ? "warn" : "ok";
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminApi(`/packages/${p.id}`, { method: "PATCH", body: { resellerPriceArs: price || null } });
      notify.ok(price ? `${nf.format(p.diamonds)} diamantes: ${money(price)} para revendedores` : `${nf.format(p.diamonds)} diamantes ya no se vende a revendedores`);
      onSaved();
    } catch (err) {
      notify.error(err.code === "VALIDATION_ERROR" ? "El precio va de $ 100 para arriba." : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <li>
      <form className="adm-rs-price" onSubmit={save}>
        <span className="adm-rs-price-name">
          <strong>{nf.format(p.diamonds)} diamantes</strong>
          <small>Tienda {money(p.priceArs)}{!p.active ? " · pausado" : ""}</small>
        </span>
        <label className="adm-money adm-rs-price-in">
          <span>$</span>
          <input inputMode="numeric" autoComplete="off" aria-label={`Precio de revendedor de ${p.diamonds} diamantes`} placeholder="No se vende" value={value} onChange={(e) => setValue(digits(e.target.value))} />
        </label>
        {fin && (
          <span className="adm-rs-price-profit" data-tone={tone}>
            {profit == null ? (
              <small>{price ? "Sin costo guardado" : "—"}</small>
            ) : (
              <>
                <strong className="mono">{money(profit)}</strong>
                <small>{margin} % de margen{row?.costArs != null ? ` · costo ${money(row.costArs)}` : ""}</small>
              </>
            )}
          </span>
        )}
        <button className="adm-btn adm-btn-primary" disabled={!dirty || busy}>
          {busy ? "Guardando…" : "Guardar"}
        </button>
      </form>
    </li>
  );
}

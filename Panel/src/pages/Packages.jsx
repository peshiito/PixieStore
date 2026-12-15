import { useState } from "react";
import { useMe } from "../AdminApp";

import { TbodySk } from "../skeleton/pages";
import { adminApi, money } from "../adminApi";
import { Badge, ErrorLine, PageHead, useLoad } from "../ui";
import Icon from "../components/Icon";
import { notify } from "../lib/notify";
import { useReorder } from "../lib/useReorder";

const usd2 = (n) => `US$ ${n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function PackageRow({ p, fin, onSaved, sort }) {
  const [price, setPrice] = useState(String(p.priceArs));
  const [busy, setBusy] = useState(false);
  const name = `${p.diamonds.toLocaleString("es-AR")} diamantes`;
  const save = async (body, ok) => {
    setBusy(true);
    try {
      await adminApi(`/packages/${p.id}`, { method: "PATCH", body });
      notify.ok(ok);
      onSaved();
    } catch (e) {
      notify.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const changed = price !== "" && Number(price) !== p.priceArs;
  const off = !p.active || !p.jadhAvailable;
  return (
    <tr data-reorder-id={p.id} className={`${off ? "is-off" : ""} ${p.popular ? "is-hot" : ""} ${sort.dragging ? "is-dragging" : ""}`}>
      <td data-label="Orden" className="adm-sort">
        <span className="adm-sort-in">
        <button type="button" className="adm-sort-grip" aria-label={`Arrastrar ${name} para cambiar el orden`} title="Arrastrar para cambiar el orden" {...sort.handle}>
          <Icon name="grip" size={16} />
        </button>
        <span className="adm-sort-arrows">
          <button type="button" aria-label={`Subir ${name}`} disabled={sort.first} onClick={() => sort.step(-1)}>
            <Icon name="chevronUp" size={14} />
          </button>
          <button type="button" aria-label={`Bajar ${name}`} disabled={sort.last} onClick={() => sort.step(1)}>
            <Icon name="chevronDown" size={14} />
          </button>
        </span>
        </span>
      </td>
      <td data-label="Paquete">
        <span className="adm-pkg-name">
          <span className="adm-gem" aria-hidden="true">
            <Icon name="gem" size={15} />
          </span>
          <span>
            <strong>{p.diamonds.toLocaleString("es-AR")} diamantes</strong>
            <small className="mono">JADH {p.jadhProductId ?? "—"}/{p.jadhPackageId ?? "—"}</small>
          </span>
        </span>
      </td>
      <td data-label="Precio">
        <form
          className="adm-price"
          onSubmit={(e) => {
            e.preventDefault();
            if (changed) save({ priceArs: Number(price) }, `${name}: ahora ${money(Number(price))}`);
          }}
        >
          <span className="adm-strip-field">
            <span aria-hidden="true">$</span>
            <input inputMode="numeric" autoComplete="off" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} aria-label={`Precio de ${p.diamonds} diamantes`} />
          </span>
          {changed && (
            <button className="adm-btn adm-btn-primary adm-btn-sm" disabled={busy}>
              {busy ? "…" : "Guardar"}
            </button>
          )}
        </form>
        {changed && <small className="adm-was">antes {money(p.priceArs)}</small>}
      </td>
      {fin !== undefined && <Margin p={p} fin={fin} price={price === "" ? p.priceArs : Number(price)} />}
      <td data-label="Destacado">
        <button type="button" className={`adm-star ${p.popular ? "on" : ""}`} aria-pressed={p.popular} onClick={() => save({ popular: !p.popular }, p.popular ? `${name} ya no está destacado` : `${name}: “Más pedido”`)} disabled={busy}>
          <Icon name="star" size={15} />
          {p.popular ? "Más pedido" : "Destacar"}
        </button>
      </td>
      <td data-label="Estado">
        {!p.active ? <Badge tone="muted" icon="pause">Pausado</Badge> : !p.jadhAvailable ? <Badge tone="bad" icon="clock">Sin stock en JADH</Badge> : <Badge tone="ok" icon="checkCircle">Activo</Badge>}
      </td>
      <td data-label="Acción" className="num">
        <button className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => save({ active: !p.active }, p.active ? `${name} pausado: no se ve en la tienda` : `${name} de vuelta en la tienda`)} disabled={busy}>
          {p.active ? "Pausar" : "Reactivar"}
        </button>
      </td>
    </tr>
  );
}

/** Costo (US$ y pesos) y lo que deja cada venta. Si se está escribiendo un precio nuevo, muestra cómo quedaría. */
function Margin({ fin, price }) {
  const row = fin?.row;
  const rate = fin?.rate;
  if (!row || row.costArs === null || !rate) {
    return (
      <>
        <td data-label="Costo" className="num adm-muted-cell">—</td>
        <td data-label="Ganancia" className="num adm-muted-cell">sin costo o dólar</td>
      </>
    );
  }
  const fee = Math.round((price * fin.fees.chytapayPercent) / 100 + fin.fees.chytapayFixedArs);
  const profit = price - fee - row.costArs;
  const margin = price ? Math.round((profit / price) * 1000) / 10 : 0;
  const tone = profit < 0 ? "bad" : margin < 10 ? "warn" : "ok";
  return (
    <>
      <td data-label="Costo" className="num">
        <span className="adm-money2">
          <strong>{usd2(row.costUsd)}</strong>
          <small>{money(row.costArs)}</small>
        </span>
      </td>
      <td data-label="Ganancia" className="num">
        <span className="adm-money2 adm-profit" data-tone={tone}>
          <strong>{money(profit)}</strong>
          <small>
            {usd2(profit / rate)} · {margin.toLocaleString("es-AR")} %
          </small>
        </span>
      </td>
    </>
  );
}

export default function Packages() {
  const { can } = useMe();
  const seeCost = can("finance.view");
  const { data, error, reload } = useLoad(() => adminApi("/packages"), []);
  // Costos solo con permiso de finanzas (el resto del equipo ve la tabla como antes).
  const { data: finance } = useLoad(() => (seeCost ? adminApi("/finance/packages") : Promise.resolve(null)), [seeCost]);
  const sort = useReorder(data?.map((p) => p.id) ?? [], async (ids) => {
    try {
      await adminApi("/packages/order", { method: "PUT", body: { ids } });
      notify.ok("Orden guardado: así se ve en la tienda y en el portal", { id: "pkg-order" });
    } catch (e) {
      notify.error(e.message);
      throw e;
    }
  });
  const rows = data ? sort.order.map((id) => data.find((p) => p.id === id)).filter(Boolean) : null;
  const finOf = (id) => (seeCost ? { row: finance?.rows.find((r) => r.id === id), rate: finance?.rate?.value ?? null, fees: finance?.fees } : undefined);
  return (
    <>
      <PageHead title="Paquetes" sub="Los cambios de precio se ven en la tienda al instante; los pedidos ya creados mantienen el suyo. Pausar lo oculta de la tienda sin borrarlo. Arrastrá desde la manija (o usá las flechas) para cambiar el orden en que se ven." />
      <ErrorLine error={error} />
      <section className="adm-card adm-table-card2">
        <table className={`adm-dtable is-static adm-pkgs ${seeCost ? "has-cost" : ""}`}>
          <thead>
            <tr>
              <th aria-label="Orden" />
              <th>Paquete</th>
              <th>Precio</th>
              {seeCost && <th className="num">Costo</th>}
              {seeCost && <th className="num">Ganancia por venta</th>}
              <th>Destacado</th>
              <th>Estado</th>
              <th className="num">Acción</th>
            </tr>
          </thead>
          <tbody>{!data && !error && <TbodySk cols={seeCost ? [40, 150, 110, 70, 90, 60, 70, 80] : [40, 150, 110, 60, 70, 80]} />}{rows?.map((p, i) => (
              <PackageRow
                key={`${p.id}-${p.priceArs}`}
                p={p}
                fin={finOf(p.id)}
                onSaved={() => reload()}
                sort={{ handle: sort.handle(p.id), dragging: sort.dragging === p.id, step: (d) => sort.step(p.id, d), first: i === 0, last: i === rows.length - 1 }}
              />
            ))}</tbody>
        </table>
      </section>
      {data && (
        <p className="adm-fine-plain">
          Uno de cada paquete activo suma {money(data.filter((p) => p.active).reduce((s, p) => s + p.priceArs, 0))}.
          {seeCost && finance?.rate && ` Ganancia = precio − comisión de Chytapay − costo en JADH al dólar de ${money(Math.round(finance.rate.value))}. Al escribir un precio nuevo se ve cómo quedaría antes de guardar.`}
        </p>
      )}
    </>
  );
}

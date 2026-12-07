import { useState } from "react";
import { TbodySk } from "../skeleton/pages";
import { adminApi, money } from "../adminApi";
import { Badge, ErrorLine, PageHead, useLoad } from "../ui";
import Icon from "../components/Icon";
import { notify } from "../lib/notify";

function PackageRow({ p, onSaved }) {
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
    <tr className={`${off ? "is-off" : ""} ${p.popular ? "is-hot" : ""}`}>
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

export default function Packages() {
  const { data, error, reload } = useLoad(() => adminApi("/packages"), []);
  return (
    <>
      <PageHead title="Paquetes" sub="Los cambios de precio se ven en la tienda al instante. Los pedidos ya creados mantienen su precio. Pausar lo saca de la tienda." />
      <ErrorLine error={error} />
      <section className="adm-card adm-table-card2">
        <table className="adm-dtable is-static adm-pkgs">
          <thead>
            <tr>
              <th>Paquete</th>
              <th>Precio</th>
              <th>Destacado</th>
              <th>Estado</th>
              <th className="num">Acción</th>
            </tr>
          </thead>
          <tbody>{!data && !error && <TbodySk cols={[150, 110, 60, 70, 80]} />}{data?.map((p) => <PackageRow key={`${p.id}-${p.priceArs}`} p={p} onSaved={reload} />)}</tbody>
        </table>
      </section>
      {data && <p className="adm-fine-plain">Uno de cada paquete activo suma {money(data.filter((p) => p.active).reduce((s, p) => s + p.priceArs, 0))}.</p>}
    </>
  );
}

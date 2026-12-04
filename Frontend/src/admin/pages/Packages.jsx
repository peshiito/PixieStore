import { useState } from "react";
import { adminApi, money } from "../adminApi";
import { Badge, Card, ErrorLine, PageHead, useLoad } from "../ui";

function PackageRow({ p, onSaved }) {
  const [price, setPrice] = useState(String(p.priceArs));
  const [error, setError] = useState("");
  const save = async (body) => {
    setError("");
    try {
      await adminApi(`/packages/${p.id}`, { method: "PATCH", body });
      onSaved();
    } catch (e) {
      setError(e.message);
    }
  };
  const changed = Number(price) !== p.priceArs;
  return (
    <li className="adm-row static adm-pkg">
      <span className="adm-row-main">
        <strong className="mono">{p.diamonds} 💎</strong>
        <small>
          JADH {p.jadhProductId ?? "—"}/{p.jadhPackageId ?? "—"} {!p.jadhAvailable && <Badge tone="bad">Sin stock en JADH</Badge>}
        </small>
      </span>
      <form
        className="adm-inline"
        onSubmit={(e) => {
          e.preventDefault();
          if (changed) save({ priceArs: Number(price) });
        }}
      >
        <label className="adm-money">
          <span>$</span>
          <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} aria-label={`Precio de ${p.diamonds} diamantes`} />
        </label>
        {changed && <button className="adm-btn adm-btn-primary">Guardar</button>}
      </form>
      <span className="adm-actions">
        <button className={`adm-btn ${p.popular ? "adm-btn-primary" : "adm-btn-ghost"}`} onClick={() => save({ popular: !p.popular })} aria-pressed={p.popular}>
          Más pedido
        </button>
        <button className="adm-btn adm-btn-ghost" onClick={() => save({ active: !p.active })}>
          {p.active ? "Pausar" : "Reactivar"}
        </button>
      </span>
      {!p.active && <Badge tone="muted">Pausado</Badge>}
      <ErrorLine error={error} />
    </li>
  );
}

export default function Packages() {
  const { data, error, reload } = useLoad(() => adminApi("/packages"), []);
  return (
    <>
      <PageHead title="Paquetes" sub="Precio de venta en pesos (lo que paga el cliente). Pausar lo saca de la tienda al instante." />
      <ErrorLine error={error} />
      <Card>
        <ul className="adm-list">{data?.map((p) => <PackageRow key={`${p.id}-${p.priceArs}`} p={p} onSaved={reload} />)}</ul>
      </Card>
      {data && <p className="adm-hint">Total si alguien compra uno de cada: {money(data.filter((p) => p.active).reduce((s, p) => s + p.priceArs, 0))}</p>}
    </>
  );
}

import { Sk } from "../skeleton/Skeleton";
import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { arToday } from "../format";
import { Banner, Segmented } from "../kit";
import { Card, ErrorLine, PageHead, useLoad } from "../ui";
import { useMe } from "../AdminApp";
import Icon from "../components/Icon";
import Ranking from "./Ranking";

const PERIODS = [
  { value: "7d", label: "7 días", from: () => arToday(-6) },
  { value: "30d", label: "30 días", from: () => arToday(-29) },
  { value: "mes", label: "Este mes", from: () => `${arToday().slice(0, 7)}-01` },
];
const ABUSE = { same_id: "gamepad", store_ids: "store", invalid_ids: "alert" };

/** Resumen y control: si el saldo de JADH cubre lo que tienen cargado, quién vende más y avisos. */
export default function Overview() {
  const me = useMe();
  const [period, setPeriod] = useState("30d");
  const from = PERIODS.find((p) => p.value === period).from();
  const cov = useLoad(() => adminApi("/resellers/insights/coverage"), []);
  const abuse = useLoad(() => adminApi("/resellers/insights/abuse"), []);
  const rank = useLoad(() => adminApi(`/resellers/insights/ranking?from=${from}&to=${arToday()}`), [from]);
  const c = cov.data;
  return (
    <>
      <PageHead title="Revendedores" sub="Resumen y control: cuánto tienen cargado, quién vende más y qué conviene mirar." />
      <ErrorLine error={cov.error || abuse.error || rank.error} />
      {c?.short && (
        <Banner tone="warn" title="El saldo de JADH no alcanza para todo lo que tienen cargado">
          Los revendedores tienen {money(c.owedArs)} y JADH cubre {money(c.coverArs)}. Las compras se aceptan igual; conviene cargar saldo en JADH.
        </Banner>
      )}
      {c?.walletMismatches > 0 && (
        <Banner tone="bad" title="Hay una diferencia en la billetera de un revendedor">
          El control diario encontró {c.walletMismatches} {c.walletMismatches === 1 ? "cuenta" : "cuentas"} cuyo saldo no coincide con sus movimientos.
        </Banner>
      )}
      <div className="adm-rs-stats">
        <section className="adm-card adm-rs-stat">
          <h2>Saldo cargado por revendedores</h2>
          <strong className="mono">{c ? money(c.owedArs) : <Sk w={150} h={30} />}</strong>
          <p>Plata que ya entró y todavía no gastaron.</p>
        </section>
        <section className="adm-card adm-rs-stat">
          <h2>Lo que cubre el saldo de JADH</h2>
          <strong className={`mono ${c?.short ? "is-neg" : ""}`}>{c?.coverArs != null ? money(c.coverArs) : c ? "—" : <Sk w={150} h={30} />}</strong>
          <p>{c ? (c.short ? "No alcanza para todo lo cargado." : "Alcanza para todo lo cargado.") : " "}</p>
        </section>
      </div>
      <Card title="Quién vende más" actions={<Segmented light label="Período" value={period} options={PERIODS} onChange={setPeriod} />}>
        <Ranking data={rank.data} profit={me.can("finance.view")} />
      </Card>
      <Card title="Para mirar" sub="No bloquean nada: son patrones que conviene revisar.">
        {abuse.data && !abuse.data.flags.length && <p className="adm-empty-box">Nada raro en los últimos 30 días.</p>}
        <ul className="adm-list adm-rs-flags">
          {abuse.data?.flags.map((f, i) => (
            <li key={i}>
              <span className="adm-rs-flag-ic" aria-hidden="true">
                <Icon name={ABUSE[f.kind] ?? "alert"} size={16} />
              </span>
              <span>
                <strong>{f.name}</strong>
                <small>{f.text}</small>
              </span>
              <Link to={`/revendedores/cuentas/${f.resellerId}`} className="adm-link">
                Ver cuenta →
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

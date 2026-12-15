import { InCardRowsSk } from "../skeleton/pages";
import { useEffect, useState } from "react";
import { adminApi, dateTime, money } from "../adminApi";
import { Card } from "../ui";
import Icon from "../components/Icon";
import { MOVE } from "./common";

/** Movimientos de la billetera (nada se borra), con "Cargar más". */
export default function Movements({ id, refreshKey }) {
  const [data, setData] = useState(null);
  const [more, setMore] = useState(false);
  // De entrada, los últimos 8: el resto se abre a pedido (la lista puede ser larga).
  const [shown, setShown] = useState(8);
  useEffect(() => {
    adminApi(`/resellers/${id}/movements`).then(setData).catch(() => setData({ movements: [], next: null }));
  }, [id, refreshKey]);
  const loadMore = async () => {
    if (shown < (data?.movements.length ?? 0)) return setShown((n) => n + 30);
    setMore(true);
    const r = await adminApi(`/resellers/${id}/movements?before=${data.next}`).catch(() => null);
    if (r) setData((d) => ({ movements: [...d.movements, ...r.movements], next: r.next }));
    setShown((n) => n + 30);
    setMore(false);
  };
  return (
    <Card className="o-4" title="Movimientos" sub="Cada carga, compra, devolución y ajuste. Nada se borra.">
      {!data && <InCardRowsSk rows={4} cols={[28, 220, 80]} label="Cargando los movimientos…" />}
      {data && !data.movements.length && <p className="adm-empty-box">Todavía no tiene movimientos.</p>}
      <ul className="adm-list adm-rs-moves">
        {data?.movements.slice(0, shown).map((mv) => {
          const [icon, label] = MOVE[mv.type] ?? ["card", "Movimiento"];
          return (
            <li key={mv.id}>
              <span className={`adm-rs-mv-ic t-${mv.type}`} aria-hidden="true">
                <Icon name={icon} size={15} />
              </span>
              <span className="adm-rs-mv-body">
                <strong>{label}</strong>
                <small>
                  {dateTime(mv.createdAt)}
                  {mv.reason ? ` · ${mv.reason}` : ""}
                  {mv.by ? ` · ${mv.by}` : ""}
                </small>
              </span>
              <span className="adm-rs-mv-end">
                <strong className={`mono ${mv.amountArs < 0 ? "" : "is-pos"}`}>
                  {mv.amountArs < 0 ? "−" : "+"}
                  {money(Math.abs(mv.amountArs))}
                </strong>
                <small className="mono">{money(mv.balanceAfter)}</small>
              </span>
            </li>
          );
        })}
      </ul>
      {(data?.next || shown < (data?.movements.length ?? 0)) && (
        <button type="button" className="adm-btn adm-btn-ghost" onClick={loadMore} disabled={more}>
          {more ? "Cargando…" : "Cargar más"}
        </button>
      )}
    </Card>
  );
}

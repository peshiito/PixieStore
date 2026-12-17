import { Fragment, useEffect, useState } from "react";
import Icon from "../components/Icon";
import { money, revApi, usdtFmt } from "./revApi";
import { dayKey, dayLabel } from "./status";
import TopupList from "./TopupList";

const TYPE = {
  TOPUP: ["plus", "Carga de saldo"],
  PURCHASE: ["gem", "Compra"],
  REFUND: ["refresh", "Devolución"],
  ADJUSTMENT: ["wrench", "Ajuste"],
  WITHDRAWAL: ["arrow", "Retiro de saldo"],
};
const FILTERS = [
  ["", "Todo"],
  ["TOPUP", "Cargas"],
  ["PURCHASE", "Compras"],
  ["REFUND", "Devoluciones"],
];
// Ajustes y retiros los hace Ezequiel a mano: van junto con las cargas.
const matches = (f, type) => !f || type === f || (f === "TOPUP" && (type === "ADJUSTMENT" || type === "WITHDRAWAL"));
const hour = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });

// Movimientos de la billetera: cada peso que entró o salió, agrupado por día, con el saldo después.
export default function Movements() {
  const [data, setData] = useState(null);
  const [more, setMore] = useState(false);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    revApi("/wallet")
      .then(setData)
      .catch(() => setData({ movements: [], next: null, balanceArs: null }));
  }, []);

  async function loadMore() {
    setMore(true);
    const r = await revApi(`/wallet?before=${data.next}`).catch(() => null);
    if (r) setData((d) => ({ ...d, movements: [...d.movements, ...r.movements], next: r.next }));
    setMore(false);
  }

  const all = data?.movements ?? [];
  const list = all.filter((mv) => matches(filter, mv.type));
  return (
    <div className="rs-wrap rs-page rs-page-narrow">
      <header className="rs-page-head rs-in" style={{ "--i": 0 }}>
        <div>
          <h1 className="rs-page-t">Movimientos</h1>
          <p className="rs-muted">Cada carga, compra y devolución de tu saldo. Nada se borra.</p>
        </div>
        {data?.balanceArs != null && (
          <div className="rs-mini-balance">
            <span>Saldo actual</span>
            <strong>{money(data.balanceArs)}</strong>
            {data.usdt != null && <small>≈ {usdtFmt(data.usdt)} USDT</small>}
          </div>
        )}
      </header>

      <div className="rs-in" style={{ "--i": 1 }}>
        <TopupList onCredited={() => revApi("/wallet").then(setData).catch(() => {})} />
      </div>

      <div className="rs-chips rs-in" style={{ "--i": 1 }} role="group" aria-label="Mostrar">
        {FILTERS.map(([k, label]) => (
          <button key={k || "all"} type="button" className="rs-chip-f" aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {label}
          </button>
        ))}
      </div>

      <section className="rs-card rs-in" style={{ "--i": 2 }} aria-label="Movimientos">
        {data === null ? (
          <div className="rs-act-sk">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="rs-sk" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="rs-empty">
            <Icon name="card" size={26} />
            <p>{all.length ? "No hay movimientos de este tipo en lo que se cargó. Probá con “Cargar más” o con “Todo”." : "Todavía no hay movimientos. Cuando Ezequiel te cargue saldo, aparece acá."}</p>
          </div>
        ) : (
          <ul className="rs-mlist">
            {list.map((mv, i) => {
              const newDay = i === 0 || dayKey(mv.createdAt) !== dayKey(list[i - 1].createdAt);
              const [icon, label] = TYPE[mv.type] ?? ["card", "Movimiento"];
              const pos = mv.amountArs >= 0;
              return (
                <Fragment key={mv.id}>
                  {newDay && <li className="rs-mday">{dayLabel(mv.createdAt)}</li>}
                  <li className={`rs-mrow ${pos ? "pos" : "neg"}`}>
                    <span className={`rs-act-ic rs-mic t-${mv.type}`}>
                      <Icon name={icon} size={16} stroke={2.4} />
                    </span>
                    <div className="rs-act-body">
                      <p className="rs-act-main">{label}</p>
                      <p className="rs-act-sub">
                        {hour.format(new Date(mv.createdAt))}
                        {mv.reason ? ` · ${mv.reason}` : ""}
                      </p>
                    </div>
                    <div className="rs-act-end">
                      <strong className="rs-mamount">
                        {pos ? "+" : "−"}
                        {money(Math.abs(mv.amountArs))}
                      </strong>
                      <small className="rs-mafter">Saldo {money(mv.balanceAfter)}</small>
                    </div>
                  </li>
                </Fragment>
              );
            })}
          </ul>
        )}
        {data?.next && (
          <button className="rs-btn rs-btn-ghost rs-more" onClick={loadMore} disabled={more}>
            {more ? "Cargando…" : "Cargar más"}
          </button>
        )}
      </section>
    </div>
  );
}

import { useState } from "react";
import { TableSk } from "../skeleton/pages";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { STATUS, adminApi, dateTime, money } from "../adminApi";
import { Badge, ErrorLine, PageHead, useLoad } from "../ui";
import Icon from "../components/Icon";
import { arToday } from "../format";
import Highlight from "../motion/Highlight";

// Períodos rápidos del historial (días de Argentina).
const PERIODS = [
  { key: "", label: "Siempre" },
  { key: "hoy", label: "Hoy", from: () => arToday() },
  { key: "7d", label: "7 días", from: () => arToday(-6) },
  { key: "mes", label: "Este mes", from: () => `${arToday().slice(0, 7)}-01` },
];

/** Historial de pedidos. Con `reseller` muestra solo los de revendedores (Revendedores → Pedidos). */
export default function Orders({ reseller = false }) {
  const go = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page") || 1);
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const resellerId = params.get("resellerId") || "";
  const [text, setText] = useState(q);
  const who = useLoad(() => (reseller ? adminApi("/resellers") : Promise.resolve(null)), [reseller]);
  const { data, error, loading } = useLoad(
    () =>
      adminApi(
        `/orders?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...(from && { from }), ...(to && { to }), ...(reseller && { channel: "RESELLER" }), ...(reseller && resellerId && { resellerId }), page })}`,
      ),
    [status, q, page, from, to, reseller, resellerId],
  );
  const set = (patch) => setParams({ ...Object.fromEntries(params), page: "1", ...patch });
  return (
    <>
      <PageHead title={reseller ? "Pedidos de revendedores" : "Pedidos"} sub={data ? `${data.total.toLocaleString("es-AR")} ${data.total === 1 ? "pedido" : "pedidos"}${q || status || from ? " con este filtro" : " en total"}` : " "} />
      <section className="adm-card adm-filters">
        <div className="adm-filters-row">
          <form
            className="adm-searchbox"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              set({ q: text.trim() });
            }}
          >
            <Icon name="search" size={16} />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Código, ID o teléfono…" aria-label="Buscar pedido" name="q" autoComplete="off" spellCheck={false} />
          </form>
          <div className="adm-seg is-light" role="group" aria-label="Período">
            {PERIODS.map((p) => {
              const on = p.from ? from === p.from() && to === arToday() : !from && !to;
              return (
                <button key={p.key || "all"} type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => set(p.from ? { from: p.from(), to: arToday() } : { from: "", to: "" })}>
                  {on && <Highlight id="orders-period-hl" className="adm-seg-hl" />}
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
          <label className="adm-date-inline">
            <span className="sr-only">Desde</span>
            <input type="date" value={from} max={to || undefined} onChange={(e) => set({ from: e.target.value })} />
          </label>
          <span className="adm-date-sep" aria-hidden="true">—</span>
          <label className="adm-date-inline">
            <span className="sr-only">Hasta</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => set({ to: e.target.value })} />
          </label>
        </div>
        {reseller && who.data?.resellers.length > 0 && (
          <div className="adm-chips" role="group" aria-label="Filtrar por revendedor">
            {[{ id: "", name: "Todos los revendedores" }, ...who.data.resellers].map((r) => (
              <button key={r.id || "all"} type="button" className={`adm-chip ${resellerId === String(r.id) ? "on" : ""}`} aria-pressed={resellerId === String(r.id)} onClick={() => set({ resellerId: String(r.id) })}>
                {r.name}
              </button>
            ))}
          </div>
        )}
        <div className="adm-chips" role="group" aria-label="Filtrar por estado">
          {["", ...Object.keys(STATUS)].map((s) => (
            <button key={s || "all"} type="button" className={`adm-chip ${status === s ? "on" : ""}`} aria-pressed={status === s} onClick={() => set({ status: s })}>
              {s ? STATUS[s].label : "Todos"}
            </button>
          ))}
        </div>
      </section>
      <ErrorLine error={error} />
      <section className="adm-card adm-table-card2">
        {!data && !error && <TableSk label="Cargando los pedidos…" cols={[90, 110, 100, 90, 60, 70, 84]} />}
        {data && !data.rows.length && !loading && <p className="adm-empty-box">No hay pedidos con ese filtro.</p>}
        {data?.rows.length > 0 && (
          <table className="adm-dtable adm-orders">
            <thead>
              <tr>
                <th>Código</th>
                <th>Fecha y hora</th>
                <th>{reseller ? "Revendedor" : "Cliente"}</th>
                <th>ID de jugador</th>
                <th className="num">Diamantes</th>
                <th className="num">Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((o) => (
                <tr key={o.code} onClick={() => go(`/pedidos/${o.code}`)}>
                  <td data-label="Código">
                    <Link to={`/pedidos/${o.code}`} className="mono adm-code-link" onClick={(e) => e.stopPropagation()}>
                      {o.code}
                    </Link>
                    {o.isDemo && <em className="adm-tag">Muestra</em>}
                    {o._count?.notes > 0 && (
                      <span className="adm-has-notes" title={o._count.notes === 1 ? "Tiene una nota del equipo" : `Tiene ${o._count.notes} notas del equipo`}>
                        <Icon name="note" size={13} />
                        <span className="sr-hide">{o._count.notes} notas</span>
                      </span>
                    )}
                  </td>
                  <td data-label="Fecha" className="mono muted">{dateTime(o.createdAt)}</td>
                  <td data-label={reseller ? "Revendedor" : "Cliente"}>
                    {o.reseller?.name ?? o.name}
                    {!reseller && o.channel === "RESELLER" && <em className="adm-tag">Revendedor</em>}
                    {o.playerName && <small>{o.playerName}</small>}
                  </td>
                  <td data-label="ID" className="mono">{o.playerId}</td>
                  <td data-label="Diamantes" className="num mono">{o.diamonds.toLocaleString("es-AR")}</td>
                  <td data-label="Total" className="num mono adm-strong-cell">{money(o.totalArs)}</td>
                  <td data-label="Estado">{o.refundedAt ? <Badge tone="muted" icon="undo">Reembolsado</Badge> : <Badge status={o.status} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && data.pages > 1 && (
          <footer className="adm-pager2">
            <span>
              Página <strong>{page}</strong> de <strong>{data.pages}</strong>
            </span>
            <span className="adm-actions">
              <button className="adm-btn adm-btn-ghost" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>
                <Icon name="chevronL" size={16} /> Anterior
              </button>
              <button className="adm-btn adm-btn-ghost" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>
                Siguiente <Icon name="chevronR" size={16} />
              </button>
            </span>
          </footer>
        )}
      </section>
    </>
  );
}

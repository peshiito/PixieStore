import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { STATUS, adminApi, dateTime, money } from "../adminApi";
import { Badge, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";
import { arToday } from "../format";

// Períodos rápidos del historial (días de Argentina).
const PERIODS = [
  { key: "", label: "Siempre" },
  { key: "hoy", label: "Hoy", from: () => arToday() },
  { key: "7d", label: "7 días", from: () => arToday(-6) },
  { key: "mes", label: "Este mes", from: () => `${arToday().slice(0, 7)}-01` },
];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page") || 1);
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const [text, setText] = useState(q);
  const { data, error, loading } = useLoad(
    () => adminApi(`/orders?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...(from && { from }), ...(to && { to }), page })}`),
    [status, q, page, from, to],
  );
  const set = (patch) => setParams({ ...Object.fromEntries(params), page: "1", ...patch });
  return (
    <>
      <PageHead title="Pedidos" sub={data && `${data.total} en total`}>
        <form
          className="adm-search"
          onSubmit={(e) => {
            e.preventDefault();
            set({ q: text.trim() });
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Código, ID o teléfono" aria-label="Buscar pedido" />
        </form>
      </PageHead>
      <div className="adm-chips" role="group" aria-label="Filtrar por estado">
        {["", ...Object.keys(STATUS)].map((s) => (
          <button key={s || "all"} className={`adm-chip ${status === s ? "on" : ""}`} onClick={() => set({ status: s })}>
            {s ? STATUS[s].label : "Todos"}
          </button>
        ))}
      </div>
      <div className="adm-period" role="group" aria-label="Período">
        {PERIODS.map((p) => {
          const on = p.from ? from === p.from() && to === arToday() : !from && !to;
          return (
            <button key={p.key || "all"} className={`adm-chip ${on ? "on" : ""}`} onClick={() => set(p.from ? { from: p.from(), to: arToday() } : { from: "", to: "" })}>
              {p.label}
            </button>
          );
        })}
        <label className="adm-date">
          <span>Desde</span>
          <input type="date" value={from} max={to || undefined} onChange={(e) => set({ from: e.target.value })} />
        </label>
        <label className="adm-date">
          <span>Hasta</span>
          <input type="date" value={to} min={from || undefined} onChange={(e) => set({ to: e.target.value })} />
        </label>
      </div>
      <ErrorLine error={error} />
      <Card className="adm-table-card">
        {data && !data.rows.length && <Empty>{loading ? "Cargando…" : "No hay pedidos con ese filtro."}</Empty>}
        <ul className="adm-list">
          {data?.rows.map((o) => (
            <li key={o.code}>
              <Link to={`/panel/pedidos/${o.code}`} className="adm-row">
                <span className="adm-row-main">
                  <strong className="mono">
                    {o.code} {o.isDemo && <em className="adm-tag">muestra</em>}
                  </strong>
                  <small>
                    {o.name} · ID <span className="mono">{o.playerId}</span> · {o.diamonds} 💎 · {dateTime(o.createdAt)}
                  </small>
                </span>
                <span className="adm-row-side">
                  <span className="mono">{money(o.totalArs)}</span>
                  {o.refundedAt ? <Badge tone="muted">Reembolsado</Badge> : <Badge status={o.status} />}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {data && data.pages > 1 && (
        <div className="adm-pager">
          <button className="adm-btn adm-btn-ghost" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>
            Anteriores
          </button>
          <span className="mono">
            {page} / {data.pages}
          </span>
          <button className="adm-btn adm-btn-ghost" disabled={page >= data.pages} onClick={() => set({ page: String(page + 1) })}>
            Siguientes
          </button>
        </div>
      )}
    </>
  );
}

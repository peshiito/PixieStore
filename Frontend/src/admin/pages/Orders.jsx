import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { STATUS, adminApi, dateTime, money } from "../adminApi";
import { Badge, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page") || 1);
  const [text, setText] = useState(q);
  const { data, error, loading } = useLoad(
    () => adminApi(`/orders?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), page })}`),
    [status, q, page],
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

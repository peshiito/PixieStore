import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import OrderDetail from "./OrderDetail";
import { notify } from "../lib/notify";
import { money, PLAYER_ID, revApi } from "./revApi";
import { isLive, nf, STATUS, when } from "./status";

// Mis pedidos: todas sus compras, búsqueda por ID de jugador, estado en vivo y "Repetir".
export default function Orders() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [orders, setOrders] = useState(null);
  const [openCode, setOpenCode] = useState(null);
  const [next, setNext] = useState(null);
  const [more, setMore] = useState(false);

  // Filtra recién cuando el ID está completo (6 a 12 números), sin consultar por cada tecla.
  useEffect(() => {
    const id = q.trim();
    const t = setTimeout(() => setFilter(PLAYER_ID.test(id) ? id : ""), 400);
    return () => clearTimeout(t);
  }, [q]);

  const path = useCallback((before) => {
    const p = new URLSearchParams();
    if (filter) p.set("playerId", filter);
    if (before) p.set("before", before);
    return `/orders${p.size ? `?${p}` : ""}`;
  }, [filter]);

  useEffect(() => {
    let alive = true;
    let t;
    setOrders(null);
    const tick = async (first) => {
      const r = await revApi(path()).catch(() => null);
      if (!alive) return;
      if (r) {
        // Solo se refresca la primera página; las que ya se bajaron con "Cargar más" quedan.
        setOrders((prev) => {
          if (first || !prev) return r.orders;
          const fresh = new Set(r.orders.map((o) => o.code));
          return [...r.orders, ...prev.filter((o) => !fresh.has(o.code))];
        });
        if (first) setNext(r.next);
      } else if (first) setOrders([]);
      t = setTimeout(() => tick(false), r?.orders.some(isLive) ? 4000 : 30_000);
    };
    tick(true);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [path]);

  async function loadMore() {
    setMore(true);
    const r = await revApi(path(next)).catch(() => null);
    if (r) {
      setOrders((o) => [...o, ...r.orders]);
      setNext(r.next);
    }
    setMore(false);
  }

  const partial = q.trim() && !PLAYER_ID.test(q.trim());
  return (
    <div className="rs-wrap rs-page">
      <header className="rs-page-head rs-in" style={{ "--i": 0 }}>
        <div>
          <h1 className="rs-page-t">Mis pedidos</h1>
          <p className="rs-muted">Todas tus compras con su estado. Las que están en curso se actualizan solas.</p>
        </div>
        <label className="rs-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Buscar por ID de jugador</span>
          <input
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            placeholder="Buscar por ID de jugador…"
            value={q}
            onChange={(e) => setQ(e.target.value.replace(/\D/g, ""))}
          />
          {q && (
            <button type="button" aria-label="Borrar búsqueda" onClick={() => setQ("")}>
              <Icon name="x" size={16} />
            </button>
          )}
        </label>
      </header>
      {partial && <p className="rs-hint rs-in">Escribí el ID completo (6 a 12 números) para buscar.</p>}

      <section className="rs-card rs-orders rs-in" style={{ "--i": 1 }} aria-label="Compras">
        <div className="rs-orders-cols" aria-hidden="true">
          <span>Compra</span>
          <span>Jugador</span>
          <span>Fecha</span>
          <span className="r">Total</span>
          <span className="r">Estado</span>
          <span />
        </div>
        {orders === null ? (
          <div className="rs-act-sk">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="rs-sk" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rs-empty">
            <Icon name="package" size={26} />
            <p>{filter ? `No hay compras al ID ${filter}.` : "Todavía no compraste. Tus compras van a aparecer acá."}</p>
            {!filter && (
              <Link className="rs-btn rs-btn-ghost rs-small-btn" to="/revendedores/inicio">
                Hacer una compra
              </Link>
            )}
          </div>
        ) : (
          <ul className="rs-olist">
            <AnimatePresence initial={false}>
              {orders.map((o) => (
                <m.li key={o.code} layout="position" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={`rs-orow is-${o.status} ${openCode === o.code ? "is-open" : ""}`}>
                  <OrderRow o={o} open={openCode === o.code} onToggle={() => setOpenCode((c) => (c === o.code ? null : o.code))} />
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
        {next && (
          <button className="rs-btn rs-btn-ghost rs-more" onClick={loadMore} disabled={more}>
            {more ? "Cargando…" : "Cargar más"}
          </button>
        )}
      </section>
    </div>
  );
}

function OrderRow({ o, open, onToggle }) {
  const [icon, label] = STATUS[o.status] ?? STATUS.pendiente;
  const each = o.qty ? o.diamonds / o.qty : o.diamonds;
  const copy = () => navigator.clipboard?.writeText(o.playerId).then(() => notify.ok(`ID ${o.playerId} copiado`));
  const again = `/revendedores/inicio?${new URLSearchParams({ comprar: "1", id: o.playerId, ...(o.packageId && { pack: o.packageId }), qty: String(o.qty || 1) })}`;
  return (
    <>
      <div className="rs-oc rs-oc-main">
        <span className="rs-act-ic">
          <Icon name={icon} size={16} stroke={2.4} className={icon === "loader" ? "spin" : ""} />
        </span>
        <div>
          <strong>{nf.format(o.diamonds)} diamantes</strong>
          <small>
            {o.qty > 1 ? `${o.qty} × ${nf.format(each)} · ` : ""}
            <span className="rs-mono">{o.code}</span>
          </small>
        </div>
      </div>
      <div className="rs-oc rs-oc-player">
        <button className="rs-idcopy" onClick={copy} title="Copiar ID">
          <span translate="no">{o.playerId}</span> <Icon name="copy" size={13} />
        </button>
        {o.playerName && <small translate="no">{o.playerName}</small>}
      </div>
      <div className="rs-oc rs-oc-date">{when(o.createdAt)}</div>
      <div className="rs-oc rs-oc-total">{money(o.totalArs)}</div>
      <div className="rs-oc rs-oc-status">
        <span className="rs-status">{label}</span>
      </div>
      <div className="rs-oc-foot">
        {o.note && o.status !== "pendiente" ? <p className="rs-act-note">{o.note}</p> : <span />}
        <span className="rs-oc-btns">
          <Link className="rs-again" to={again}>
            <Icon name="refresh" size={14} stroke={2.4} /> Repetir
          </Link>
          <button type="button" className="rs-otoggle" aria-expanded={open} onClick={onToggle} aria-label={open ? "Cerrar detalle" : `Ver detalle de ${o.code}`}>
            <Icon name="chevronR" size={18} />
          </button>
        </span>
      </div>
      <AnimatePresence initial={false}>{open && <OrderDetail o={o} />}</AnimatePresence>
    </>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { HistorySk, OrderSk } from "../components/Skeleton";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { fmtAmount, money } from "../data/catalog";
import { api, shortDate } from "../lib/api";
import Icon, { Star } from "../components/Icon";
import { Seaweed } from "../components/Seaweed";
import Jelly from "../components/Jelly";
import { OrderIssue, OrderMissing, PayProblem, ServerError } from "./Errors";
import { notify } from "../lib/notify";
import { celebrate, markDone, staggerIn } from "../motion/anime";
import { reducedMotion } from "../motion/ease";
import { useStoreStatus } from "../lib/storeStatus";
import "./Flow.css";

function Medusa({ say, wink }) {
  return (
    <div className={`medusa-say ${wink ? "wink" : ""}`}>
      <p className="bubble" role="status">
        {say}
      </p>
      <Jelly width={92} height={128} diamond phase={1.3} />
    </div>
  );
}

// Estados que todavía pueden cambiar: mientras tanto se vuelve a consultar el pedido.
const LIVE = ["pago", "pendiente", "revision", "demorado"];

/** Trae el pedido del servidor. Con `poll`, lo vuelve a pedir cada 3 s mientras siga en curso. */
function useOrder({ poll = false } = {}) {
  const { code } = useParams();
  const [state, setState] = useState({ order: null, error: null, loading: true });
  const load = useCallback(
    () =>
      api(`/orders/${encodeURIComponent(code)}`)
        .then((order) => setState({ order, error: null, loading: false }))
        .catch((error) => setState((s) => ({ order: s.order, error, loading: false }))),
    [code],
  );
  useEffect(() => {
    load();
  }, [load]);
  const status = state.order?.status;
  useEffect(() => {
    if (!poll || !LIVE.includes(status)) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [poll, status, load]);
  return { ...state, reload: load };
}

/** Lo que se muestra mientras carga o si falla, antes de tener el pedido. */
function orderFallback({ order, error, loading }) {
  if (order) return null;
  if (loading) return <OrderSk />;
  if (error?.code === "NOT_FOUND" || error?.code === "VALIDATION_ERROR") return <OrderMissing />;
  return <ServerError />;
}

export function Pay() {
  // Accesos para probar otros resultados del pago: solo en desarrollo y en la demo.
  const { demo } = useStoreStatus();
  const testTools = import.meta.env.DEV || demo;
  const result = useOrder();
  const nav = useNavigate();
  const [paying, setPaying] = useState(false);
  const fallback = orderFallback(result);
  if (fallback) return fallback;
  const { order } = result;
  if (order.status === "vencido") return <PayProblem kind="vencido" code={order.code} />;
  if (order.status !== "pago") return <Navigate to={`/pedido/${order.code}`} replace />;
  const until = new Date(order.expiresAt).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  // Demo (Chytapay simulado): manda el mismo aviso firmado que mandaría Chytapay. No cobra nada.
  const simulate = async (kind, to) => {
    setPaying(true);
    try {
      await api("/dev/chytapay/simulate", { method: "POST", body: { code: order.code, kind } });
    } catch {
      /* el estado del pedido lo muestra igual */
    }
    nav(to);
  };
  const approve = () => simulate("total", `/pedido/${order.code}`);
  return (
    <main className="flow container flow-center">
      <div className="pay-ring" aria-hidden="true">
        <Jelly width={104} height={134} diamond bell={0.33} tentLen={1.9} />
      </div>
      <h1 className="flow-title">Preparando tu pago…</h1>
      <p className="flow-sub">
        Te llevamos a Chytapay para pagar <strong>{money(order.total)}</strong> desde tu banco o billetera. Cuando se confirme, volvés
        acá solo.
      </p>
      <p className="chip-code">
        Pedido <strong>{order.code}</strong>
      </p>
      <p className="flow-note">
        <Icon name="clock" size={13} /> Tenés hasta las {until} para pagar.
      </p>
      <button className="btn btn-primary flow-btn" onClick={approve} disabled={paying}>
        {paying ? "Confirmando…" : "Ya pagué"} <Icon name="arrow" size={18} />
      </button>
      <p className="flow-note">Demo: este botón simula que Chytapay aprobó el pago (no cobra nada).</p>
      {testTools && (
      <p className="flow-note">
        Simular otro resultado:{" "}
        <button className="link-btn" onClick={() => simulate("partial", `/pedido/${order.code}`)} disabled={paying}>
          pago parcial
        </button>{" "}
        ·{" "}
        <button className="link-btn" onClick={() => simulate("expired", `/pedido/${order.code}`)} disabled={paying}>
          vencido
        </button>{" "}
        · <Link to={`/pago/${order.code}/rechazado`}>rechazado</Link> · <Link to={`/pago/${order.code}/cancelado`}>cancelado</Link>
      </p>
      )}
    </main>
  );
}

const STEPS = [
  { key: "pago", title: "Pago en verificación", done: "Verificado por Chytapay" },
  { key: "pendiente", title: "Pedido pendiente", done: "Diamantes cargados en tu ID" },
  { key: "entregado", title: "Pedido entregado", done: "¡Listo! Ya están en tu cuenta" },
];
const ORDER = ["pago", "pendiente", "entregado"];

export function Status() {
  const result = useOrder({ poll: true });
  const [copied, setCopied] = useState(false);
  const listRef = useRef(null);
  const doneRef = useRef(null); // cuántos pasos estaban hechos la vez anterior
  const st = result.order?.status;
  const doneCount = st ? (st === "entregado" ? STEPS.length : Math.max(0, ORDER.indexOf(st))) : null;
  useEffect(() => {
    const list = listRef.current;
    if (!list || doneCount === null) return;
    const steps = list.querySelectorAll(".step");
    if (doneRef.current === null) staggerIn(steps);
    else for (let i = doneRef.current; i < doneCount; i++) markDone(steps[i]);
    doneRef.current = doneCount;
  }, [doneCount]);
  const fallback = orderFallback(result);
  if (fallback) return fallback;
  const { order } = result;
  const status = order.status;
  if (status === "vencido") return <PayProblem kind="vencido" code={order.code} />;
  if (status === "revision" || status === "demorado" || status === "fallido") return <OrderIssue order={order} />;
  const idx = ORDER.indexOf(status);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.code);
      notify.ok(`Copiaste el pedido ${order.code}`, { id: "copy" });
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* sin portapapeles */
    }
  };
  return (
    <main className="flow container">
      <h1 className="flow-title">Estado de tu compra</h1>
      <p className="code-row code-row-gap">
        Pedido <strong>{order.code}</strong>
        <button className="mini-pill" onClick={copy}>
          <Icon name="copy" size={13} /> {copied ? "Copiado" : "Copiar"}
        </button>
      </p>
      <div className="flow-card timeline-card">
        <ol className="timeline" ref={listRef}>
          {STEPS.map((s, i) => {
            const state = i < idx ? "done" : i === idx ? (status === "entregado" ? "done" : "now") : "todo";
            return (
              <li key={s.key} className={`step step-${state}`}>
                <span className="step-dot" aria-hidden="true">
                  <Icon name={state === "done" ? "check" : state === "now" ? "loader" : "gift"} size={17} />
                </span>
                <span className="step-txt">
                  <strong>{s.title}</strong>
                  <small>
                    {state === "done" ? s.done : state === "now" ? "Estamos en eso, suele tardar 1–3 min." : "Te avisamos por WhatsApp."}
                  </small>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <dl className="flow-details">
        <div>
          <dt>Diamantes</dt>
          <dd>{fmtAmount(order.amount)}</dd>
        </div>
        <div>
          <dt>ID de jugador</dt>
          <dd>{order.playerId}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{money(order.total)}</dd>
        </div>
      </dl>
      {status === "entregado" ? (
        <Link className="btn btn-primary flow-btn" to={`/entregado/${order.code}`}>
          Ver mi entrega <Icon name="arrow" size={18} />
        </Link>
      ) : (
        <Medusa say="¡Estoy cargando tus diamantes!" />
      )}
      <a className="flow-help" href="https://wa.me/" target="_blank" rel="noreferrer">
        <Icon name="chat" size={16} /> ¿Algún problema? Escribinos por WhatsApp
      </a>
    </main>
  );
}

export function Delivered() {
  const result = useOrder();
  const fallback = orderFallback(result);
  if (fallback) return fallback;
  return <DeliveredView order={result.order} />;
}

const GEMS = Array.from({ length: 8 }, (_, i) => i);

function DeliveredView({ order }) {
  const ref = useRef(null);
  useEffect(() => {
    celebrate(ref.current);
  }, []);
  return (
    <main className={`flow container delivered ${reducedMotion() ? "" : "is-anim"}`} ref={ref}>
      <div className="art-free">
        <span className="art-glow" aria-hidden="true" />
        <img className="art-echo" src="/personaje.webp" alt="" aria-hidden="true" width="1000" height="1007" />
        <img src="/personaje.webp" alt="El personaje de Pixie y Eze" width="1000" height="1007" />
        <img className="art-logo" src="/pixieshop.webp" alt="PixieShop Recargas" width="900" height="515" />
        <span className="burst" aria-hidden="true">
          {GEMS.map((i) => (
            <span key={i} className="burst-gem">
              <Icon name="gem" size={18} />
            </span>
          ))}
        </span>
        <span className="art-badge">
          <Icon name="check" size={14} stroke={3} /> Pedido entregado
        </span>
      </div>
      <div className="delivered-copy">
        <h1 className="flow-title">¡Gracias por confiar en Pixie y{"\u00a0"}Eze!</h1>
        <p className="flow-sub">
          Tus {fmtAmount(order.amount)} diamantes ya están en la cuenta {order.playerId}. Que los disfrutes, y cuando quieras volver,
          tus datos te esperan.
        </p>
        <Medusa say="¡Listo, ya son tuyos!" wink />
        <div className="flow-card review-cta">
          <p>
            <strong>¿Cómo fue tu compra?</strong>
          </p>
          <Link className="btn btn-dark flow-btn" to={`/resena/${order.code}`}>
            Dejar mi reseña
          </Link>
        </div>
        <Link className="flow-link" to="/">
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}

export function Review() {
  const result = useOrder();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [sent, setSent] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const fallback = orderFallback(result);
  if (fallback) return fallback;
  const { order } = result;
  const labels = ["", "Muy mal", "Mal", "Regular", "¡Muy bien!", "¡Excelente!"];
  const submit = async (e) => {
    e.preventDefault();
    if (!stars || sending) return;
    const form = new FormData();
    form.append("rating", String(stars));
    if (text.trim()) form.append("text", text.trim());
    if (file) form.append("photo", file);
    setSending(true);
    setError("");
    try {
      const r = await api(`/orders/${order.code}/review`, { method: "POST", body: form });
      notify.ok(r.published ? "Reseña publicada" : "Reseña enviada");
      setSent(r);
    } catch (err) {
      setError(
        err.code === "CONFLICT"
          ? "Ya dejaste tu reseña de este pedido. ¡Gracias!"
          : err.code === "INVALID_ORDER_STATE"
            ? "Podés opinar cuando la recarga ya se haya entregado."
            : err.code === "INVALID_FILE"
              ? err.message
              : "No pudimos guardar tu reseña. Probá de nuevo en unos segundos.",
      );
    } finally {
      setSending(false);
    }
  };
  if (sent)
    return (
      <main className="flow container flow-center">
        <Medusa say={sent.published ? "¡Tu reseña ya está publicada!" : "Gracias, la revisamos y te escribimos si hace falta."} wink={sent.published} />
        <h1 className="flow-title">{sent.published ? "¡Gracias por tu reseña!" : "Recibimos tu reseña"}</h1>
        <Link className="btn btn-primary flow-btn" to="/">
          Volver a la tienda
        </Link>
      </main>
    );
  return (
    <main className="flow container">
      <h1 className="flow-title">Tu reseña</h1>
      <p className="code-row">
        Pedido <strong>{order.code}</strong> · {fmtAmount(order.amount)} diamantes
      </p>
      <form className="flow-card review-form" onSubmit={submit}>
        <fieldset className="stars-pick">
          <legend className="sr-only">Calificación</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n}>
              <input type="radio" name="stars" value={n} checked={stars === n} onChange={() => setStars(n)} />
              <Star filled={n <= stars} size={40} />
              <span className="sr-only">{n} estrellas</span>
            </label>
          ))}
        </fieldset>
        <p className="stars-label" aria-live="polite">
          {labels[stars] || "Tocá las estrellas"}
        </p>
        <label className="field-label" htmlFor="rev-text">
          Contanos cómo te fue
        </label>
        <textarea id="rev-text" rows={4} maxLength={280} value={text} onChange={(e) => setText(e.target.value)} placeholder="Llegó rapidísimo…" />
        <label className="upload">
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <span className="upload-ic" aria-hidden="true">
            <Icon name="image" size={20} />
          </span>
          <span>
            <strong>{file ? file.name : "Agregar captura (opcional)"}</strong>
            <small>Mostrá tus diamantes en el juego.</small>
          </span>
        </label>
        {error && (
          <p className="sheet-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-dark flow-btn" type="submit" disabled={!stars || sending} aria-busy={sending}>
          {sending ? "Enviando…" : "Publicar reseña"}
        </button>
        <p className="flow-note dark">Las de 4 y 5 estrellas se publican al instante. Si algo salió mal, nos llega primero para ayudarte.</p>
      </form>
    </main>
  );
}

export function Track() {
  const [mode, setMode] = useState("id");
  const [q, setQ] = useState("");
  const [done, setDone] = useState(false);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const label = {
    pago: "En pago",
    pendiente: "Pendiente",
    entregado: "Entregado",
    revision: "En revisión",
    demorado: "Demorado",
    fallido: "Con problema",
    vencido: "Vencido",
  };
  const search = async () => {
    const value = q.trim();
    if (!value) return;
    setSearching(true);
    setFailed(false);
    try {
      const data =
        mode === "id"
          ? await api(`/orders?playerId=${encodeURIComponent(value)}`)
          : [await api(`/orders/${encodeURIComponent(value)}`)];
      setResults(data);
    } catch (err) {
      setResults([]);
      // "no existe" o un dato mal escrito es "sin resultados"; lo demás es un error de verdad
      setFailed(!["NOT_FOUND", "VALIDATION_ERROR"].includes(err.code));
    } finally {
      setSearching(false);
      setDone(true);
    }
  };
  return (
    <main className="flow container">
      <h1 className="flow-title">Seguí tu pedido</h1>
      <p className="flow-sub">Buscá con el número de pedido o con tu ID de jugador para ver todo tu historial.</p>
      <div className="segmented glass" role="tablist" aria-label="Buscar por">
        {[
          ["code", "N° de pedido"],
          ["id", "ID de jugador"],
        ].map(([k, t]) => (
          <button key={k} role="tab" aria-selected={mode === k} className={mode === k ? "on" : ""} onClick={() => (setMode(k), setDone(false))}>
            {t}
          </button>
        ))}
      </div>
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <label className="sr-only" htmlFor="q">
          {mode === "id" ? "ID de jugador" : "Número de pedido"}
        </label>
        <div className="field-box dark">
          <Icon name={mode === "id" ? "gamepad" : "package"} size={18} />
          <input
            id="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={mode === "id" ? "Ej: 1234567890" : "Ej: AB790-803"}
            inputMode={mode === "id" ? "numeric" : "text"}
          />
        </div>
        <button className="btn btn-primary btn-icon" aria-label="Buscar" disabled={searching}>
          <Icon name={searching ? "loader" : "search"} size={20} />
        </button>
      </form>
      {searching && <HistorySk />}
      {done && !searching && (
        <section aria-live="polite">
          <p className="eyebrow-note">
            {failed
              ? "No pudimos buscar ahora. Probá de nuevo en unos segundos."
              : results.length
                ? `${results.length} ${results.length === 1 ? "pedido" : "pedidos"}`
                : "No encontramos pedidos con ese dato."}
          </p>
          <ul className="history">
            {results.map((o) => {
              const row = (
                <>
                  <span className={`h-ic ${o.status !== "entregado" ? "live" : ""}`} aria-hidden="true">
                    <Icon name={o.status === "entregado" ? "check" : "loader"} size={18} />
                  </span>
                  <span className="h-txt">
                    <strong>{o.code || o.ref}</strong>
                    <small>
                      {fmtAmount(o.amount)} diamantes · {shortDate(o.createdAt)}
                    </small>
                  </span>
                  <span className={`h-pill ${o.status === "entregado" ? "" : "live"}`}>{label[o.status]}</span>
                </>
              );
              // Por ID de jugador el código viene enmascarado (el ID es público): no abre el pedido.
              return (
                <li key={o.code || `${o.ref}-${o.createdAt}`}>
                  {o.code ? (
                    <Link to={o.status === "entregado" ? `/entregado/${o.code}` : `/pedido/${o.code}`} className="history-row">
                      {row}
                      <Icon name="chevronR" size={18} />
                    </Link>
                  ) : (
                    <div className="history-row">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {mode === "id" && results.length > 0 && (
            <p className="flow-note">Por seguridad, para ver el detalle de un pedido buscalo con su número completo.</p>
          )}
        </section>
      )}
      <Seaweed side="right" height={190} className="flow-weed" />
    </main>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useStore } from "../state/store";
import { SAMPLE_ORDERS, fmtAmount, money } from "../data/catalog";
import Icon, { Star } from "../components/Icon";
import { Seaweed } from "../components/Seaweed";
import Jelly from "../components/Jelly";
import { OrderIssue, OrderMissing } from "./Errors";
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

function useOrder() {
  const { code } = useParams();
  const { orders } = useStore();
  return orders.find((o) => o.code === code) || SAMPLE_ORDERS.find((o) => o.code === code) || null;
}

export function Pay() {
  const order = useOrder();
  const { updateOrder } = useStore();
  const nav = useNavigate();
  if (!order) return <OrderMissing />;
  const approve = () => {
    updateOrder(order.code, { status: "pendiente" });
    nav(`/pedido/${order.code}`);
  };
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
      <button className="btn btn-primary flow-btn" onClick={approve}>
        Ya pagué <Icon name="arrow" size={18} />
      </button>
      <p className="flow-note">Demo: este botón simula que Chytapay aprobó el pago.</p>
      <p className="flow-note">
        Simular otro resultado: <Link to={`/pago/${order.code}/rechazado`}>rechazado</Link> ·{" "}
        <Link to={`/pago/${order.code}/cancelado`}>cancelado</Link> · <Link to={`/pago/${order.code}/vencido`}>vencido</Link>
      </p>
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
  const order = useOrder();
  const { updateOrder } = useStore();
  const [copied, setCopied] = useState(false);
  const status = order?.status;

  useEffect(() => {
    if (!order || !ORDER.includes(status) || status === "entregado") return;
    const next = ORDER[ORDER.indexOf(status) + 1];
    const t = setTimeout(() => updateOrder(order.code, { status: next }), status === "pago" ? 1800 : 4200);
    return () => clearTimeout(t);
  }, [order, status, updateOrder]);

  if (!order) return <OrderMissing />;
  if (status === "revision" || status === "demorado") return <OrderIssue order={order} />;
  const idx = ORDER.indexOf(status);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.code);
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
        <ol className="timeline">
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
  const order = useOrder();
  if (!order) return <OrderMissing />;
  return (
    <main className="flow container delivered">
      <div className="art-free">
        <span className="art-glow" aria-hidden="true" />
        <img className="art-echo" src="/personaje.webp" alt="" aria-hidden="true" width="1000" height="1007" />
        <img src="/personaje.webp" alt="El personaje de Pixie y Eze" width="1000" height="1007" />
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
  const order = useOrder();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [sent, setSent] = useState(false);
  if (!order) return <OrderMissing />;
  const labels = ["", "Muy mal", "Mal", "Regular", "¡Muy bien!", "¡Excelente!"];
  if (sent)
    return (
      <main className="flow container flow-center">
        <Medusa say={stars >= 4 ? "¡Tu reseña ya está publicada!" : "Gracias, la revisamos y te escribimos para ayudarte."} wink={stars >= 4} />
        <h1 className="flow-title">{stars >= 4 ? "¡Gracias por tu reseña!" : "Recibimos tu reseña"}</h1>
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
      <form
        className="flow-card review-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (stars) setSent(true);
        }}
      >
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
        <textarea id="rev-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Llegó rapidísimo…" />
        <label className="upload">
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <span className="upload-ic" aria-hidden="true">
            <Icon name="image" size={20} />
          </span>
          <span>
            <strong>{file ? file.name : "Agregar captura (opcional)"}</strong>
            <small>Mostrá tus diamantes en el juego.</small>
          </span>
        </label>
        <button className="btn btn-dark flow-btn" type="submit" disabled={!stars}>
          Publicar reseña
        </button>
        <p className="flow-note dark">Las de 4 y 5 estrellas se publican al instante. Si algo salió mal, nos llega primero para ayudarte.</p>
      </form>
    </main>
  );
}

export function Track() {
  const { orders } = useStore();
  const [mode, setMode] = useState("id");
  const [q, setQ] = useState("");
  const [done, setDone] = useState(false);
  const all = [...orders, ...SAMPLE_ORDERS];
  const results = done
    ? all.filter((o) => (mode === "id" ? o.playerId === q.trim() : o.code.toLowerCase() === q.trim().toLowerCase()))
    : [];
  const label = { pago: "En pago", pendiente: "Pendiente", entregado: "Entregado", revision: "En revisión", demorado: "Demorado" };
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
          setDone(true);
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
        <button className="btn btn-primary btn-icon" aria-label="Buscar">
          <Icon name="search" size={20} />
        </button>
      </form>
      {done && (
        <section aria-live="polite">
          <p className="eyebrow-note">
            {results.length ? `${results.length} ${results.length === 1 ? "pedido" : "pedidos"}` : "No encontramos pedidos con ese dato."}
          </p>
          <ul className="history">
            {results.map((o) => (
              <li key={o.code}>
                <Link to={o.status === "entregado" ? `/entregado/${o.code}` : `/pedido/${o.code}`} className="history-row">
                  <span className={`h-ic ${o.status !== "entregado" ? "live" : ""}`} aria-hidden="true">
                    <Icon name={o.status === "entregado" ? "check" : "loader"} size={18} />
                  </span>
                  <span className="h-txt">
                    <strong>{o.code}</strong>
                    <small>
                      {fmtAmount(o.amount)} diamantes · {o.date}
                    </small>
                  </span>
                  <span className={`h-pill ${o.status === "entregado" ? "" : "live"}`}>{label[o.status]}</span>
                  <Icon name="chevronR" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Seaweed side="right" height={190} className="flow-weed" />
    </main>
  );
}

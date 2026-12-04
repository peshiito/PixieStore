import { Component, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ErrorScreen from "../components/ErrorScreen";
import Icon from "../components/Icon";
import { money } from "../data/catalog";

/* ───────── 404: la dirección no existe ───────── */
export function NotFound() {
  return (
    <ErrorScreen
      icon="compass"
      label="Error 404"
      title="Esta página se fue a la deriva"
      text="La dirección no existe o cambió. Volvé a la tienda y seguí desde ahí."
      actions={
        <>
          <Link className="btn btn-primary" to="/">
            Volver a la tienda
          </Link>
          <Link className="btn btn-ghost" to="/ayuda">
            <Icon name="help" size={18} /> Centro de ayuda
          </Link>
        </>
      }
      help={false}
    />
  );
}

/* ───────── Pedido que no existe (link mal copiado, número equivocado) ───────── */
export function OrderMissing() {
  const { code } = useParams();
  return (
    <ErrorScreen
      icon="search"
      label="Pedido no encontrado"
      title="No encontramos ese pedido"
      text="Puede que el número tenga un error. Buscalo de nuevo o mirá tu historial con tu ID de jugador."
      actions={
        <Link className="btn btn-primary" to="/seguir">
          <Icon name="search" size={18} /> Buscar mi pedido
        </Link>
      }
    >
      {code && (
        <p className="err-chip">
          Buscaste <strong>{code}</strong>
        </p>
      )}
    </ErrorScreen>
  );
}

/* ───────── Pago rechazado, cancelado o vencido ───────── */
const PAY = {
  rechazado: {
    icon: "card",
    label: "Pago rechazado",
    title: "El pago no se aprobó",
    text: "Tu banco o billetera no aprobó el pago, así que no te cobramos nada. Podés intentar de nuevo.",
    why: ["No había saldo suficiente.", "Algún dato de la tarjeta o cuenta no coincidía.", "Tu banco bloqueó el pago por seguridad: a veces hay que autorizarlo en su app."],
  },
  cancelado: {
    icon: "x",
    label: "Pago cancelado",
    title: "Cancelaste el pago",
    text: "No te cobramos nada. Tu pedido sigue guardado por si querés pagarlo ahora.",
  },
  vencido: {
    icon: "clock",
    label: "Pago vencido",
    title: "Se venció el tiempo para pagar",
    text: "El pago dura un rato por seguridad y ya expiró. No te cobramos nada: armá el pedido de nuevo y listo.",
    // Un pedido vencido no se puede pagar: se hace uno nuevo.
    retry: { to: "/#paquetes", label: "Hacer el pedido de nuevo" },
  },
};

export function PayProblem({ kind, code: codeProp }) {
  const params = useParams();
  const code = codeProp || params.code;
  const c = PAY[kind];
  const retry = c.retry || { to: code ? `/pago/${code}` : "/", label: "Intentar de nuevo" };
  return (
    <ErrorScreen
      icon={c.icon}
      label={c.label}
      title={c.title}
      text={c.text}
      actions={
        <>
          <Link className="btn btn-primary" to={retry.to}>
            <Icon name="refresh" size={18} /> {retry.label}
          </Link>
          <Link className="btn btn-ghost" to="/">
            Volver a la tienda
          </Link>
        </>
      }
    >
      {code && (
        <p className="err-chip">
          Pedido <strong>{code}</strong>
        </p>
      )}
      {c.why && (
        <div className="err-box">
          <h2>Qué pudo pasar</h2>
          <ul>
            {c.why.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </ErrorScreen>
  );
}

/* ───────── Problemas con un pedido ya pagado (se muestran en "Estado de tu compra") ───────── */
const ISSUE = {
  revision: {
    icon: "shield",
    label: "Pago en revisión",
    title: "Estamos revisando tu pago",
    text: "Chytapay no nos confirmó el pago de forma automática, así que lo revisamos a mano. Te escribimos por WhatsApp apenas esté.",
    box: "Qué tenés que hacer",
    tips: ["Nada: no pagues de nuevo, así no se cobra dos veces.", "Si tenés el comprobante, mandalo por WhatsApp y lo resolvemos más rápido."],
  },
  demorado: {
    icon: "clock",
    label: "Entrega demorada",
    title: "Tu recarga está tardando más de lo normal",
    text: "El pago está confirmado, pero el juego o el proveedor está demorando la entrega. Seguimos intentando; si no se acredita, te devolvemos la plata.",
    box: "Mientras tanto",
    tips: ["No hace falta que vuelvas a comprar.", "Esta pantalla se actualiza sola: cuando llegue, lo vas a ver acá."],
  },
  fallido: {
    icon: "alert",
    label: "Recarga no realizada",
    title: "No pudimos hacer tu recarga",
    text: "El proveedor no pudo acreditar los diamantes. No perdés nada: te devolvemos el dinero.",
    box: "Qué sigue",
    tips: ["Escribinos por WhatsApp con tu número de pedido para coordinar la devolución.", "Si querés, después podés volver a comprar."],
  },
};

export function OrderIssue({ order }) {
  const c = ISSUE[order.status] || ISSUE.demorado;
  return (
    <ErrorScreen
      icon={c.icon}
      label={c.label}
      title={c.title}
      text={c.text}
      actions={
        <Link className="btn btn-primary" to="/seguir">
          <Icon name="search" size={18} /> Ver mis pedidos
        </Link>
      }
    >
      <p className="err-chip">
        Pedido <strong>{order.code}</strong> · {money(order.total)}
      </p>
      <div className="err-box">
        <h2>{c.box}</h2>
        <ul>
          {c.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </ErrorScreen>
  );
}

/* ───────── Mantenimiento y error del servidor (los va a usar el backend, Etapa 3) ───────── */
export function Maintenance({ message }) {
  return (
    <ErrorScreen
      icon="wrench"
      label="Mantenimiento"
      title="Estamos acomodando la tienda"
      text={`${message ? `${/[.!?…]$/.test(message) ? message : `${message}.`} ` : "Volvé en un ratito. "}Los pedidos que ya pagaste se entregan igual y podés seguirlos desde “Pedidos”.`}
      actions={
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          <Icon name="refresh" size={18} /> Probar de nuevo
        </button>
      }
    />
  );
}

export function ServerError() {
  return (
    <ErrorScreen
      icon="alert"
      label="Error 500"
      title="Algo falló de nuestro lado"
      text="No es tu culpa ni de tu conexión. Probá de nuevo en unos segundos; si pagaste, tu pedido no se pierde."
      actions={
        <>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            <Icon name="refresh" size={18} /> Probar de nuevo
          </button>
          <Link className="btn btn-ghost" to="/seguir">
            Seguir mi pedido
          </Link>
        </>
      }
    />
  );
}

/* ───────── Error inesperado: si una pantalla se rompe, en vez de quedar en blanco ───────── */
export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error("Pantalla rota:", error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <ErrorScreen
        icon="alert"
        label="Error inesperado"
        title="Uy, algo se rompió"
        text="Esta pantalla tuvo un problema. Recargá la página; si estabas pagando, tu pedido no se pierde: lo podés ver con su número."
        actions={
          <>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              <Icon name="refresh" size={18} /> Recargar la página
            </button>
            <a className="btn btn-ghost" href="/">
              Volver a la tienda
            </a>
          </>
        }
      />
    );
  }
}

/* ───────── Sin conexión: aviso arriba mientras no hay internet ───────── */
export function NetworkToast() {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [back, setBack] = useState(false);
  useEffect(() => {
    let t = 0;
    const up = () => {
      setOnline(true);
      setBack(true);
      clearTimeout(t);
      t = setTimeout(() => setBack(false), 2600);
    };
    const down = () => {
      setOnline(false);
      setBack(false);
    };
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      clearTimeout(t);
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  if (online && !back) return null;
  return (
    <div className="net-toast" role="status" aria-live="polite">
      <Icon name={online ? "check" : "wifiOff"} size={18} stroke={2.4} />
      {online ? (
        <span>Volviste a tener conexión</span>
      ) : (
        <span>
          Sin conexión <small>· revisá tu internet; tu carrito no se pierde</small>
        </span>
      )}
    </div>
  );
}

/* ───────── Muestra de todas las pantallas (para revisarlas con el cliente; sacar antes de publicar) ───────── */
const GALLERY = [
  ["compass", "Página que no existe (404)", "Una dirección mal escrita", "/esto-no-existe"],
  ["search", "Pedido no encontrado", "Número de pedido equivocado", "/pedido/ZZ000-000"],
  ["card", "Pago rechazado", "El banco no aprobó el pago", "/pago/AB771-244/rechazado"],
  ["x", "Pago cancelado", "La persona canceló en Chytapay", "/pago/AB771-244/cancelado"],
  ["clock", "Pago vencido", "Se venció el link de pago", "/pago/AB771-244/vencido"],
  ["shield", "Pago en revisión manual", "Chytapay no confirmó solo", "/pedido/AB805-331"],
  ["clock", "Entrega demorada", "El juego o el proveedor tarda", "/pedido/AB806-412"],
  ["wrench", "Mantenimiento", "La tienda está en pausa", "/mantenimiento"],
  ["alert", "Error del servidor (500)", "Falla de nuestro lado", "/error"],
  ["alert", "Error inesperado", "Una pantalla se rompe", "/errores/romper"],
];

export function ErrorGallery() {
  return (
    <main className="container err-gallery">
      <h1>Pantallas de error</h1>
      <p>Muestra para revisar. El aviso de «Sin conexión» aparece solo cuando el teléfono se queda sin internet.</p>
      <ul className="err-list">
        {GALLERY.map(([ic, t, d, to]) => (
          <li key={to}>
            <Link to={to}>
              <span className="e-ic">
                <Icon name={ic} size={20} />
              </span>
              <span>
                <strong>{t}</strong>
                <small>{d}</small>
              </span>
              <Icon name="chevronR" size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function Crash() {
  throw new Error("Prueba de pantalla rota");
}

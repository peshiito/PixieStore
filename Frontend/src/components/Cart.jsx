import { Suspense, lazy, useEffect, useRef, useState } from "react";

// El marco con React Spring + use-gesture se baja recién al abrir el carrito.
const SheetFrame = lazy(() => import("./SheetFrame"));
export const preloadSheet = () => import("./SheetFrame");
import Jelly from "./Jelly";
import { api } from "../lib/api";
import { useLocation, useNavigate } from "react-router-dom";
import { MAX_QTY, useStore } from "../state/store";
import { fmtAmount, money } from "../data/catalog";
import Icon from "./Icon";
import SlidingNumber from "../motion/SlidingNumber";
import { AnimatePresence, m } from "motion/react";
import { EASE_OUT } from "../motion/ease";
import "./Cart.css";

export function CartBar() {
  const { count, total, setCartOpen, cartOpen, soldOut } = useStore();
  const { pathname } = useLocation();
  // Con algo en el carrito, bajar ya el marco animado para que abra sin espera.
  useEffect(() => {
    if (count) preloadSheet();
  }, [count]);
  if (!count || cartOpen || pathname !== "/") return null;
  return (
    <div className="cartbar-wrap">
      <button className={`cartbar ${soldOut.length ? "has-issue" : ""}`} onClick={() => setCartOpen(true)}>
        <span className="cartbar-sum">
          <small>
            {soldOut.length ? (
              <>
                <Icon name="alert" size={13} stroke={2.6} /> {soldOut.length === 1 ? "1 sin stock" : `${soldOut.length} sin stock`}
              </>
            ) : (
              <>
                {count} {count === 1 ? "paquete" : "paquetes"}
              </>
            )}
          </small>
          <strong>
            <SlidingNumber value={total} format={money} />
          </strong>
        </span>
        <span className="cartbar-go">
          Ver carrito <Icon name="arrow" size={17} />
        </span>
      </button>
    </div>
  );
}

const PLAYER_ID = /^\d{6,12}$/;

export function CartSheet() {
  const { items, total, add, remove, cartOpen, setCartOpen, buyer, rememberBuyer, placeOrder, refreshPacks, drop, soldOut } = useStore();
  const [form, setForm] = useState({ name: "", phone: "", playerId: "" });
  const [remember, setRemember] = useState(true);
  // Si el proveedor no puede verificar el ID (Free Fire en JADH), el comprador confirma que lo revisó.
  const [idChecked, setIdChecked] = useState(false);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  // El error del último intento queda atado al carrito de ese momento: si cambia, ya no aplica.
  const [failed, setFailed] = useState({ msg: "", key: "" });
  const cartKey = items.map((i) => `${i.id}:${i.qty}`).join();
  const sendError = failed.key === cartKey ? failed.msg : "";
  const setSendError = (msg) => setFailed({ msg, key: cartKey });
  // Verificación del ID con el proveedor: idle | checking | valid | invalid | unverifiable | unavailable
  const [player, setPlayer] = useState({ status: "idle", name: null });
  const sheetRef = useRef(null);
  const closeRef = useRef(null); // cierre animado (lo pone SheetFrame)
  const nav = useNavigate();

  useEffect(() => {
    if (cartOpen && buyer) setForm(buyer);
  }, [cartOpen, buyer]);

  useEffect(() => {
    if (!cartOpen) return;
    const prev = document.activeElement;
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && (closeRef.current ? closeRef.current() : setCartOpen(false));
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [cartOpen, setCartOpen]);

  const playerId = form.playerId.trim();
  // No se pudo confirmar la cuenta (Free Fire en JADH no verifica): el comprador confirma su ID.
  const unverified = player.status === "unverifiable" || player.status === "unavailable";
  useEffect(() => setIdChecked(false), [playerId]);
  useEffect(() => {
    if (!cartOpen || !PLAYER_ID.test(playerId)) {
      setPlayer({ status: "idle", name: null });
      return;
    }
    let alive = true;
    setPlayer({ status: "checking", name: null });
    // Espera a que se deje de escribir para no consultar por cada número.
    const t = setTimeout(() => {
      api("/players/verify", { method: "POST", body: { playerId } })
        .then((r) => alive && setPlayer({ status: r.status, name: r.name ?? null }))
        .catch(() => alive && setPlayer({ status: "unavailable", name: null }));
    }, 600);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [cartOpen, playerId]);

  if (!cartOpen) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const err = {};
    if (!form.name.trim()) err.name = "Escribí tu nombre.";
    if (form.phone.replace(/\D/g, "").length < 8) err.phone = "Revisá el teléfono: faltan números.";
    if (!PLAYER_ID.test(form.playerId.trim())) err.playerId = "El ID de jugador tiene solo números (entre 6 y 12).";
    else if (player.status === "invalid") err.playerId = "No encontramos ese ID. Revisalo en tu perfil de Free Fire.";
    else if (unverified && !idChecked) err.idChecked = "Confirmá que revisaste tu ID.";
    setErrors(err);
    if (Object.keys(err).length) return;
    rememberBuyer(form, remember);
    setSending(true);
    setSendError("");
    try {
      const order = await placeOrder(form);
      setCartOpen(false);
      nav(`/pago/${order.code}`);
    } catch (err) {
      if (err.code === "MAINTENANCE") {
        setCartOpen(false);
        return nav("/mantenimiento");
      }
      if (err.code === "PACKAGE_UNAVAILABLE") {
        // Con la lista nueva, el paquete agotado queda marcado y el aviso de arriba de "Pagar" explica
        // qué hacer. Si sigue a la venta, lo que no alcanza es la cantidad.
        const fresh = await refreshPacks();
        const id = err.details?.packageId;
        const line = items.find((i) => i.id === id);
        const still = fresh?.find((p) => p.id === id)?.available;
        return setSendError(
          still && line?.qty > 1
            ? `No hay stock para ${line.qty} paquetes de ${fmtAmount(line.amount)} diamantes. Bajá la cantidad y probá de nuevo.`
            : still === false
              ? ""
              : "Uno de los paquetes se quedó sin stock. Revisá el carrito y probá de nuevo.",
        );
      }
      setSendError(
        err.code === "NETWORK"
          ? "No pudimos conectarnos. Revisá tu internet y probá de nuevo."
          : err.code === "PLAYER_NOT_FOUND"
            ? "No encontramos ese ID de jugador. Revisalo en tu perfil de Free Fire."
            : err.code === "RATE_LIMITED"
              ? "Hiciste muchos pedidos seguidos. Esperá un minuto y probá de nuevo."
              : "No pudimos crear el pedido. Probá de nuevo en unos segundos.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Suspense fallback={null}>
    <SheetFrame sheetRef={sheetRef} closeRef={closeRef} onClosed={() => setCartOpen(false)}>
      {({ close, bind }) => (
      <>
        <div className="sheet-drag" {...bind()}>
          <div className="sheet-grab" aria-hidden="true" />
          <div className="sheet-head">
            <h2 id="cart-title">Tu carrito</h2>
            <button className="round-btn" onClick={() => close()} aria-label="Cerrar">
              <Icon name="x" size={18} />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="sheet-empty">
            <span className="sheet-jelly">
              <Jelly width={96} height={120} tentLen={1.9} />
            </span>
            <p>Todavía no elegiste ningún paquete.</p>
            <button className="btn btn-dark" onClick={() => setCartOpen(false)}>
              Ver paquetes
            </button>
          </div>
        ) : (
          <form className="sheet-form" onSubmit={submit} noValidate>
            <ul className="sheet-items">
              <AnimatePresence initial={false}>
              {items.map((i) => (
                <m.li
                  key={i.id}
                  layout
                  className={`sheet-item ${i.available === false ? "is-out" : ""}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -24, transition: { duration: 0.16 } }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                >
                  <img className="sheet-thumb" src="/diamantes.webp" alt="" width="52" height="52" decoding="async" />
                  <span className="sheet-item-txt">
                    <strong>{fmtAmount(i.amount)} diamantes</strong>
                    {i.available === false ? <small className="sheet-nostock">Se quedó sin stock</small> : <small>{money(i.price)} c/u</small>}
                  </span>
                  {i.available === false ? (
                    <button type="button" className="sheet-drop" onClick={() => drop(i.id)}>
                      Sacar
                    </button>
                  ) : (
                  <span className="stepper">
                    <button type="button" onClick={() => remove(i.id)} aria-label={`Quitar uno de ${fmtAmount(i.amount)}`}>
                      <Icon name="minus" size={16} />
                    </button>
                    <span aria-live="polite">
                      <SlidingNumber value={i.qty} />
                    </span>
                    <button type="button" onClick={() => add(i.id)} disabled={i.qty >= MAX_QTY} aria-label={i.qty >= MAX_QTY ? `Máximo ${MAX_QTY} de ${fmtAmount(i.amount)} por pedido` : `Sumar uno de ${fmtAmount(i.amount)}`}>
                      <Icon name="plus" size={16} />
                    </button>
                  </span>
                  )}
                </m.li>
              ))}
              </AnimatePresence>
            </ul>

            <div className="sheet-who">
              <h3>¿A quién se lo cargamos?</h3>
              <p>No hace falta crear cuenta.</p>
            </div>
            <Field id="name" label="Nombre" icon="user" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
            <Field
              id="phone"
              label="Teléfono (WhatsApp)"
              icon="phone"
              value={form.phone}
              onChange={set("phone")}
              error={errors.phone}
              type="tel"
              autoComplete="tel"
              placeholder="+54 9 11 5555-0123"
            />
            <Field
              id="playerId"
              label="ID de jugador"
              icon="gamepad"
              value={form.playerId}
              onChange={set("playerId")}
              error={errors.playerId || (player.status === "invalid" ? "No encontramos ese ID. Revisalo en tu perfil de Free Fire." : "")}
              ok={player.status === "valid" ? player.name || "ID verificado" : null}
              checking={player.status === "checking"}
              inputMode="numeric"
              placeholder="Ej: 1234567890"
              hint="Lo ves en tu perfil de Free Fire, debajo de tu nombre."
            />
            {unverified && (
              <label className={`check check-id ${errors.idChecked ? "check-err" : ""}`}>
                <input type="checkbox" checked={idChecked} onChange={(e) => setIdChecked(e.target.checked)} />
                <span className="check-box" aria-hidden="true">
                  <Icon name="check" size={15} stroke={3} />
                </span>
                <span>
                  <strong>Revisé mi ID: {form.playerId.trim()}</strong>
                  <small>La recarga va a ese número y no se puede deshacer.</small>
                  {errors.idChecked && <small className="field-error">{errors.idChecked}</small>}
                </span>
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span className="check-box" aria-hidden="true">
                <Icon name="check" size={15} stroke={3} />
              </span>
              <span>
                <strong>Recordar mis datos</strong>
                <small>La próxima compra es en un toque.</small>
              </span>
            </label>

            <div className="sheet-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            <div aria-live="polite">
              {soldOut.length > 0 ? (
                <div className="sheet-notice">
                  <Icon name="alert" size={18} />
                  <p>
                    <strong>
                      {soldOut.length === 1
                        ? `El de ${fmtAmount(soldOut[0].amount)} diamantes se quedó sin stock`
                        : `${soldOut.length} paquetes se quedaron sin stock`}
                    </strong>
                    Sacalo para pagar el resto. Vuelve apenas haya stock.
                  </p>
                  <button type="button" className="sheet-drop" onClick={() => soldOut.forEach((i) => drop(i.id))}>
                    Sacar
                  </button>
                </div>
              ) : (
                sendError && (
                  <p className="sheet-error" role="alert">
                    <Icon name="alert" size={18} />
                    <span>{sendError}</span>
                  </p>
                )
              )}
            </div>
            <button className="btn btn-dark sheet-pay" type="submit" disabled={sending || soldOut.length > 0} aria-busy={sending}>
              <Icon name={sending ? "loader" : "lock"} size={17} /> {sending ? (
                "Creando tu pedido…"
              ) : (
                <>
                  Pagar <SlidingNumber value={total} format={money} />
                </>
              )}
            </button>
            <p className="sheet-safe">
              <Icon name="shield" size={14} /> Pago seguro con Chytapay
            </p>
          </form>
        )}
      </>
      )}
    </SheetFrame>
    </Suspense>
  );
}

function Field({ id, label, icon, error, hint, ok, checking, ...rest }) {
  if (ok || checking)
    hint = ok ? (
      <span className="field-ok">
        <Icon name="check" size={14} stroke={3} /> Cuenta: <strong>{ok}</strong>
      </span>
    ) : (
      "Buscando la cuenta…"
    );
  return (
    <div className={`field ${error ? "field-err" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <Icon name={icon} size={18} />
        <input id={id} name={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-msg` : undefined} {...rest} />
      </div>
      {(error || hint) && (
        <p id={`${id}-msg`} className={error ? "field-error" : "field-hint"} aria-live="polite">
          {error || hint}
        </p>
      )}
    </div>
  );
}

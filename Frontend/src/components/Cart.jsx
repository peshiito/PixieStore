import { useEffect, useRef, useState } from "react";
import Jelly from "./Jelly";
import { useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../state/store";
import { fmtAmount, money } from "../data/catalog";
import Icon from "./Icon";
import "./Cart.css";

export function CartBar() {
  const { count, total, setCartOpen, cartOpen } = useStore();
  const { pathname } = useLocation();
  if (!count || cartOpen || pathname !== "/") return null;
  return (
    <div className="cartbar-wrap">
      <button className="cartbar" onClick={() => setCartOpen(true)}>
        <span className="cartbar-sum">
          <small>
            {count} {count === 1 ? "paquete" : "paquetes"}
          </small>
          <strong>{money(total)}</strong>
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
  const { items, total, add, remove, cartOpen, setCartOpen, buyer, rememberBuyer, placeOrder } = useStore();
  const [form, setForm] = useState({ name: "", phone: "", playerId: "" });
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const sheetRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    if (cartOpen && buyer) setForm(buyer);
  }, [cartOpen, buyer]);

  useEffect(() => {
    if (!cartOpen) return;
    const prev = document.activeElement;
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const err = {};
    if (!form.name.trim()) err.name = "Escribí tu nombre.";
    if (form.phone.replace(/\D/g, "").length < 8) err.phone = "Revisá el teléfono: faltan números.";
    if (!PLAYER_ID.test(form.playerId.trim())) err.playerId = "El ID de jugador tiene solo números (entre 6 y 12).";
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
      setSendError(
        err.code === "NETWORK"
          ? "No pudimos conectarnos. Revisá tu internet y probá de nuevo."
          : err.code === "PACKAGE_UNAVAILABLE"
            ? "Uno de los paquetes se quedó sin stock. Sacalo del carrito y probá de nuevo."
            : err.code === "RATE_LIMITED"
              ? "Hiciste muchos pedidos seguidos. Esperá un minuto y probá de nuevo."
              : "No pudimos crear el pedido. Probá de nuevo en unos segundos.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="sheet-layer" role="presentation">
      <button className="sheet-scrim" aria-label="Cerrar carrito" onClick={() => setCartOpen(false)} />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabIndex={-1}
        ref={sheetRef}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id="cart-title">Tu carrito</h2>
          <button className="round-btn" onClick={() => setCartOpen(false)} aria-label="Cerrar">
            <Icon name="x" size={18} />
          </button>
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
              {items.map((i) => (
                <li key={i.id} className="sheet-item">
                  <span className="sheet-thumb" aria-hidden="true">
                    <Icon name="gem" size={22} />
                  </span>
                  <span className="sheet-item-txt">
                    <strong>{fmtAmount(i.amount)} diamantes</strong>
                    <small>{money(i.price)} c/u</small>
                  </span>
                  <span className="stepper">
                    <button type="button" onClick={() => remove(i.id)} aria-label={`Quitar uno de ${fmtAmount(i.amount)}`}>
                      <Icon name="minus" size={16} />
                    </button>
                    <span aria-live="polite">{i.qty}</span>
                    <button type="button" onClick={() => add(i.id)} aria-label={`Sumar uno de ${fmtAmount(i.amount)}`}>
                      <Icon name="plus" size={16} />
                    </button>
                  </span>
                </li>
              ))}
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
              error={errors.playerId}
              inputMode="numeric"
              placeholder="Ej: 1234567890"
              hint="Lo ves en tu perfil de Free Fire, debajo de tu nombre."
            />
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
            {sendError && (
              <p className="sheet-error" role="alert">
                {sendError}
              </p>
            )}
            <button className="btn btn-dark sheet-pay" type="submit" disabled={sending} aria-busy={sending}>
              <Icon name={sending ? "loader" : "lock"} size={17} /> {sending ? "Creando tu pedido…" : `Pagar ${money(total)}`}
            </button>
            <p className="sheet-safe">
              <Icon name="shield" size={14} /> Pago seguro con Chytapay
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ id, label, icon, error, hint, ...rest }) {
  return (
    <div className={`field ${error ? "field-err" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <Icon name={icon} size={18} />
        <input id={id} name={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-msg` : undefined} {...rest} />
      </div>
      {(error || hint) && (
        <p id={`${id}-msg`} className={error ? "field-error" : "field-hint"}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

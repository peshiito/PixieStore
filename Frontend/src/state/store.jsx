import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { PACKS } from "../data/catalog";
import { api } from "../lib/api";

const StoreContext = createContext(null);

/** Tope por paquete en un pedido (el servidor tiene el mismo). */
export const MAX_QTY = 10;

const safeRead = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const safeWrite = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible: seguimos sin recordar */
  }
};

function cartReducer(state, action) {
  switch (action.type) {
    case "add": {
      const qty = (state[action.id] || 0) + 1;
      return { ...state, [action.id]: qty };
    }
    case "remove": {
      const qty = (state[action.id] || 0) - 1;
      const next = { ...state };
      if (qty <= 0) delete next[action.id];
      else next[action.id] = qty;
      return next;
    }
    case "drop": {
      const next = { ...state };
      delete next[action.id];
      return next;
    }
    case "clear":
      return {};
    default:
      return state;
  }
}

export function StoreProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, {});
  const [cartOpen, setCartOpen] = useState(false);
  const [buyer, setBuyerState] = useState(() => safeRead("pixie.buyer", null));
  // Paquetes y precios del servidor; los de catalog.js son solo el respaldo mientras cargan.
  const [packs, setPacks] = useState(PACKS);

  /** Vuelve a pedir paquetes y stock; devuelve la lista nueva (o null si no hay conexión). */
  const refreshPacks = () =>
    api("/packages")
      .then((list) => {
        setPacks(list);
        return list;
      })
      .catch(() => null);
  useEffect(() => {
    refreshPacks();
    // Al volver a la pestaña se actualiza el stock, para no vender algo que ya no hay.
    const onVisible = () => document.visibilityState === "visible" && refreshPacks();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Aviso corto cuando no se puede sumar (tope o falta de stock). `id` cambia en cada aviso.
  const [cartNotice, setCartNotice] = useState(null);
  const say = (text) => setCartNotice({ text, id: Date.now() });
  useEffect(() => {
    if (!cartNotice) return;
    const t = setTimeout(() => setCartNotice(null), 3800);
    return () => clearTimeout(t);
  }, [cartNotice]);

  // Antes de sumar uno, el servidor confirma que el saldo alcanza para TODO el carrito así. Los toques
  // seguidos se encolan para que cada uno pregunte con el carrito ya actualizado.
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const queue = useRef(Promise.resolve());
  const tryAdd = (id) => {
    queue.current = queue.current.then(async () => {
      const pack = packs.find((p) => p.id === id);
      const name = pack ? `${pack.amount.toLocaleString("es-AR")} diamantes` : "ese paquete";
      const qty = (cartRef.current[id] || 0) + 1;
      if (qty > MAX_QTY) return say(`Podés llevar hasta ${MAX_QTY} de ${name} por pedido.`);
      const next = { ...cartRef.current, [id]: qty };
      const check = await api("/orders/check", {
        method: "POST",
        body: { items: Object.entries(next).map(([pid, q]) => ({ id: pid, qty: q })) },
      }).catch(() => ({ ok: true })); // sin respuesta no se frena: al pagar se vuelve a chequear
      if (!check.ok) {
        refreshPacks();
        return say(qty === 1 ? `${name}: se quedó sin stock.` : `No hay stock para sumar otro de ${name}.`);
      }
      cartRef.current = next;
      dispatch({ type: "add", id });
    });
    return queue.current;
  };

  const items = useMemo(
    () =>
      Object.entries(cart).map(([id, qty]) => {
        const pack = packs.find((p) => p.id === id);
        return pack ? { ...pack, qty } : null;
      }).filter(Boolean),
    [cart, packs],
  );
  const count = items.reduce((s, i) => s + i.qty, 0);
  // Paquetes del carrito que se quedaron sin stock mientras el comprador elegía.
  const soldOut = items.filter((i) => i.available === false);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  const diamonds = items.reduce((s, i) => s + i.qty * i.amount, 0);

  const rememberBuyer = (data, remember) => {
    setBuyerState(remember ? data : null);
    safeWrite("pixie.buyer", remember ? data : null);
  };

  /** Crea el pedido en el servidor (que calcula el precio) y vacía el carrito. */
  const placeOrder = async (data) => {
    const order = await api("/orders", {
      method: "POST",
      body: { ...data, items: items.map(({ id, qty }) => ({ id, qty })) },
    });
    dispatch({ type: "clear" });
    return order;
  };

  const value = {
    items,
    count,
    total,
    diamonds,
    add: tryAdd,
    cartNotice,
    remove: (id) => dispatch({ type: "remove", id }),
    drop: (id) => dispatch({ type: "drop", id }),
    soldOut,
    cartOpen,
    setCartOpen,
    buyer,
    rememberBuyer,
    packs,
    refreshPacks,
    placeOrder,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);

import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { PACKS } from "../data/catalog";

const StoreContext = createContext(null);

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
    case "clear":
      return {};
    default:
      return state;
  }
}

const newOrderCode = () => {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const pick = () => L[Math.floor(Math.random() * L.length)];
  const n = (d) => String(Math.floor(Math.random() * 10 ** d)).padStart(d, "0");
  return `${pick()}${pick()}${n(3)}-${n(3)}`;
};

export function StoreProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, {});
  const [cartOpen, setCartOpen] = useState(false);
  const [buyer, setBuyerState] = useState(() => safeRead("pixie.buyer", null));
  const [orders, setOrders] = useState(() => safeRead("pixie.orders", []));

  useEffect(() => safeWrite("pixie.orders", orders), [orders]);

  const items = useMemo(
    () =>
      Object.entries(cart).map(([id, qty]) => {
        const pack = PACKS.find((p) => p.id === id);
        return { ...pack, qty };
      }),
    [cart],
  );
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  const diamonds = items.reduce((s, i) => s + i.qty * i.amount, 0);

  const rememberBuyer = (data, remember) => {
    setBuyerState(remember ? data : null);
    safeWrite("pixie.buyer", remember ? data : null);
  };

  const placeOrder = (data) => {
    const order = {
      code: newOrderCode(),
      playerId: data.playerId,
      name: data.name,
      amount: diamonds,
      total,
      items: items.map(({ id, amount, qty }) => ({ id, amount, qty })),
      date: "Hoy",
      status: "pago",
    };
    setOrders((o) => [order, ...o]);
    dispatch({ type: "clear" });
    return order;
  };

  const updateOrder = (code, patch) => setOrders((o) => o.map((x) => (x.code === code ? { ...x, ...patch } : x)));

  const value = {
    items,
    count,
    total,
    diamonds,
    add: (id) => dispatch({ type: "add", id }),
    remove: (id) => dispatch({ type: "remove", id }),
    cartOpen,
    setCartOpen,
    buyer,
    rememberBuyer,
    orders,
    placeOrder,
    updateOrder,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);

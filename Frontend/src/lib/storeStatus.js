// Estado de la tienda (mantenimiento) compartido por toda la app. Se consulta al abrir, cada 60 s y
// cuando la pestaña vuelve a estar visible; además `api()` lo prende si el servidor contesta 503.
import { useSyncExternalStore } from "react";

let state = { on: false, message: null, demo: false };
const listeners = new Set();
let timer = null;

export function setMaintenance(on, message = null) {
  if (state.on === on && state.message === message) return;
  state = { ...state, on, message };
  listeners.forEach((l) => l());
}

async function check() {
  try {
    const res = await fetch("/api/store/status");
    const json = await res.json();
    if (!json?.success) return;
    if (Boolean(json.data.demo) !== state.demo) state = { ...state, demo: Boolean(json.data.demo) };
    setMaintenance(Boolean(json.data.maintenance.on), json.data.maintenance.message ?? null);
    listeners.forEach((l) => l());
  } catch {
    /* sin conexión: no se cambia nada (el aviso de red lo muestra useNetworkNotice en lib/notify) */
  }
}

const onVisible = () => document.visibilityState === "visible" && check();

function subscribe(listener) {
  listeners.add(listener);
  if (!timer) {
    check();
    timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      timer = null;
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

/** `{ on, message, demo }`: mantenimiento, el mensaje de Ezequiel y si es la demo pública. */
export const useStoreStatus = () => useSyncExternalStore(subscribe, () => state);

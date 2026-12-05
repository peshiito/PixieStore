// Estado de la tienda (mantenimiento) compartido por toda la app. Se consulta al abrir, cada 60 s y
// cuando la pestaña vuelve a estar visible; además `api()` lo prende si el servidor contesta 503.
import { useSyncExternalStore } from "react";

let state = { on: false, message: null };
const listeners = new Set();
let timer = null;

export function setMaintenance(on, message = null) {
  if (state.on === on && state.message === message) return;
  state = { on, message };
  listeners.forEach((l) => l());
}

async function check() {
  try {
    const res = await fetch("/api/store/status");
    const json = await res.json();
    if (json?.success) setMaintenance(Boolean(json.data.maintenance.on), json.data.maintenance.message ?? null);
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

/** `{ on, message }`: si la tienda está en mantenimiento y el mensaje de Ezequiel. */
export const useStoreStatus = () => useSyncExternalStore(subscribe, () => state);

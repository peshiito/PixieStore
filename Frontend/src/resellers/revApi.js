// Cliente de /api/resellers: misma forma que api() de la tienda, más la cabecera anti-CSRF
// que el backend exige en todo lo que modifica y el aviso de sesión vencida.
import { ApiError } from "../lib/api";
import { setMaintenance } from "../lib/storeStatus";
import { BUSINESS } from "../data/business";

export async function revApi(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`/api/resellers${path}`, {
      method,
      credentials: "same-origin",
      headers: { "X-Requested-With": "PixieEze", ...(body && { "Content-Type": "application/json" }) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Sin conexión. Revisá internet y probá de nuevo.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const code = json?.code || "INTERNAL_ERROR";
    if (code === "MAINTENANCE") setMaintenance(true, json?.details?.message ?? null);
    // La sesión se cerró (venció, la pausaron o cambió la clave en otro lado): vuelve a la entrada.
    if (res.status === 401 && path !== "/auth/login") window.dispatchEvent(new Event("rev:expired"));
    if (code === "PASSWORD_CHANGE_REQUIRED") window.dispatchEvent(new Event("rev:must-change"));
    throw new ApiError(res.status, code, json?.error || "Algo falló. Probá de nuevo.", json?.details);
  }
  return json.data;
}

const ars = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const usdt = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "$ 45.300" */
export const money = (n) => ars.format(n ?? 0);
/** "37,20" */
export const usdtFmt = (n) => usdt.format(n ?? 0);

export const PLAYER_ID = /^\d{6,12}$/;

/** WhatsApp a Ezequiel con el mensaje ya escrito. */
export const waLink = (text) => `${BUSINESS.whatsappUrl}?text=${encodeURIComponent(text)}`;

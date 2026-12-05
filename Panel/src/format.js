// Formatos del panel (fechas relativas, día de Argentina, dólares).

/** "hace 5 min" / "hace 2 h" (para "pagado hace…"). */
export function ago(iso) {
  if (!iso) return "—";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat("es-AR", { numeric: "auto" });
  if (min < 60) return rtf.format(-min, "minute");
  if (min < 48 * 60) return rtf.format(-Math.round(min / 60), "hour");
  return rtf.format(-Math.round(min / 1440), "day");
}

/** Día de hoy en Argentina (YYYY-MM-DD), como lo espera el backend. */
export const arToday = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

export const usd = (n) =>
  n === null || n === undefined ? "—" : `US$ ${Number(n).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

/** ID de jugador tapado: 82•••123. */
export const maskId = (id) => (id && String(id).length > 6 ? `${String(id).slice(0, 2)}•••${String(id).slice(-3)}` : id || "—");

/** 14:32 (hora de Argentina). */
export const hhmm = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }) : "—";

/** Minutos desde una fecha. */
export const minutesSince = (iso) => (iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)) : 0);

/** "hace 6 min" / "hace 2 h" corto, para listas. */
export function agoShort(iso) {
  const m = minutesSince(iso);
  if (m < 1) return "recién";
  if (m < 60) return `hace ${m} min`;
  if (m < 48 * 60) return `hace ${Math.round(m / 60)} h`;
  return `hace ${Math.round(m / 1440)} d`;
}

/** sábado 5 de diciembre */
export const longToday = () =>
  new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });

/** Horas que faltan para que pasen `h` horas desde una fecha (negativo = ya pasaron). */
export const hoursLeft = (iso, h) => Math.round((new Date(iso).getTime() + h * 3600_000 - Date.now()) / 3600_000);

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

// Estados de una compra tal como los ve el revendedor (ícono, texto).
export const STATUS = {
  pendiente: ["loader", "Cargando"],
  demorado: ["clock", "Demorada"],
  entregado: ["check", "Entregada"],
  fallido: ["alert", "No se cargó"],
};
/** Sigue en curso: hay que volver a consultar (también si falló y falta devolver el saldo). */
export const isLive = (o) => o.status === "pendiente" || o.status === "demorado" || (o.status === "fallido" && !o.refunded);

export const nf = new Intl.NumberFormat("es-AR");
const dt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" });
const day = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });
const key = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

/** "10 dic, 21:40" */
export const when = (iso) => dt.format(new Date(iso)).replace(".", "");
/** Encabezado de día: "Hoy", "Ayer" o "lunes 8 de diciembre". */
export function dayLabel(iso) {
  const k = key.format(new Date(iso));
  if (k === key.format(new Date())) return "Hoy";
  if (k === key.format(new Date(Date.now() - 86_400_000))) return "Ayer";
  const t = day.format(new Date(iso));
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export const dayKey = (iso) => key.format(new Date(iso));

// Piezas compartidas de las pantallas de revendedores.

/** Estado de una cuenta en pocas palabras (para la pastilla). */
export function accountState(r) {
  if (!r.active) return { tone: "muted", icon: "pause", label: "Pausada" };
  if (r.locked) return { tone: "bad", icon: "lock", label: "Bloqueada" };
  if (r.mustChangePassword) return { tone: "warn", icon: "hourglass", label: "Clave temporal" };
  return { tone: "ok", icon: "checkCircle", label: "Activa" };
}

/** Dirección de la tienda para armar el mensaje (en producción, la del dominio de la tienda). */
export const STORE_URL = (import.meta.env.VITE_STORE_URL || "").replace(/\/$/, "");

/** Link de WhatsApp a un número argentino guardado como "11 5555-0000" o "+54 9 11…". */
export function waTo(phone, text) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.length === 10) d = `549${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

/** Mensaje con el usuario y la contraseña temporal, listo para mandar. */
export function welcomeText(r, password) {
  const where = STORE_URL ? `${STORE_URL}/revendedores` : "la tienda, en la sección Revendedores";
  return `¡Hola ${r.name.split(" ")[0]}! Ya tenés tu cuenta de revendedor de Pixie y Eze Recargas.\n\nEntrá en ${where}\nUsuario: ${r.username}\nContraseña temporal: ${password}\n\nAl entrar te pide elegir una contraseña nueva.`;
}

export const MOVE = {
  TOPUP: ["plus", "Carga de saldo"],
  PURCHASE: ["gem", "Compra"],
  REFUND: ["refresh", "Devolución"],
  ADJUSTMENT: ["wrench", "Ajuste"],
  WITHDRAWAL: ["arrow", "Retiro de saldo"],
};

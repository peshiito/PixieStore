// Cargas de saldo por Binance: textos por estado y cálculos (los mismos que hace el servidor).
import { money, usdtFmt } from "./revApi";

/** USDT para conseguir esos pesos (para arriba, con centavos), igual que el backend. */
export const usdtFor = (ars, rate) => Math.ceil((ars / rate) * 100) / 100;
export const arsFor = (usdt, rate) => Math.round(usdt * rate);

/** [ícono, título, tono] de cada estado, para el revendedor. */
export const TOPUP_STATE = {
  PENDING: ["loader", "Buscando tu pago", "live"],
  NOT_FOUND: ["clock", "Todavía no aparece", "warn"],
  REVIEW: ["alert", "La revisa Ezequiel", "warn"],
  CREDITED: ["check", "Acreditada", "ok"],
  REJECTED: ["x", "No se acreditó", "bad"],
};

/** Una línea que explica qué pasa con la carga y qué hacer. */
export function topupLine(t) {
  if (t.status === "CREDITED") return `Se sumaron ${money(t.creditedArs)} a tu saldo.`;
  if (t.status === "PENDING") return "La estamos buscando en Binance. Suele tardar menos de un minuto.";
  if (t.status === "NOT_FOUND") return "Seguimos buscándola 24 h. Revisá que el número sea el de la operación.";
  if (t.status === "REVIEW") return `${t.reason ?? "Algo no coincide"}. Ezequiel la revisa y te la acredita a mano.`;
  return t.reason ? `${t.reason}.` : "Escribile a Ezequiel si creés que es un error.";
}

export const topupAmount = (t) =>
  t.status === "CREDITED" ? money(t.creditedArs) : `${usdtFmt(t.receivedUsdt ?? t.usdt)} USDT`;

/** Abre la hoja de carga desde cualquier lado (inicio, aviso de saldo insuficiente). */
export const openTopup = (ars) => window.dispatchEvent(new CustomEvent("rev:topup", { detail: { ars } }));

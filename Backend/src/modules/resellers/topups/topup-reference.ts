/** Solo letras y números, en mayúsculas: "m_p_7150 5104" y "M_P_71505104" son lo mismo. */
export const normalizeReference = (raw: string) => raw.replace(/[^a-z0-9]/gi, '').toUpperCase();

/**
 * El número de Binance dentro de lo que pegó el revendedor: a veces copia con texto alrededor
 * ("ID de orden: 3456…") o con espacios en el medio ("7150510426778 8288"). Se corta solo por
 * signos (dos puntos, comas, saltos de línea) y se queda con el pedazo más largo que tenga números
 * y al menos 10 caracteres; si no hay ninguno, todo lo pegado (como antes).
 */
export function extractReference(raw: string): string {
  const parts = raw.split(/[^a-z0-9_ \t]+/i).map(normalizeReference);
  const ids = parts.filter((w) => w.length >= 10 && /\d/.test(w));
  return ids.sort((x, y) => y.length - x.length)[0] ?? normalizeReference(raw);
}

/** ¿Esta operación es la que pegó? Igual, o uno de sus números (10+) está adentro de lo pegado. */
export const sameOperation = (pasted: string, keys: string[]) =>
  keys.some((k) => k === pasted || (k.length >= 10 && pasted.includes(k)));

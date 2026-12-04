import { useEffect, useRef, useState } from "react";

/** Variación en % (igual que el servidor): null = antes no había nada. */
export function delta(cur, prev) {
  if (!prev) return cur ? null : 0;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}

/** Ancho real del contenedor: los gráficos se dibujan en píxeles (el texto no se achica en el celular). */
export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** 5 de dic. */
export const dayLabel = (day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });

/** Ticks redondos del eje (0, 5.000, 10.000…). */
export function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => k * p >= v);
  return m * p;
}

export const compact = (n) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`
    : n >= 10_000
      ? `${Math.round(n / 1000)} mil`
      : n.toLocaleString("es-AR");

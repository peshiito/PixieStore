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

/**
 * Curva suave que pasa por todos los puntos sin inventar picos ni valles (spline monótona,
 * Fritsch–Carlson): entre dos días iguales queda plana y nunca baja de 0 si los datos no bajan.
 */
export function smoothPath(pts) {
  const n = pts.length;
  if (n < 3) return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const dx = [];
  const s = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    s.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1));
  }
  const m = [s[0]];
  for (let i = 1; i < n - 1; i++) m.push(s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2);
  m.push(s[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (s[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / s[i];
    const b = m[i + 1] / s[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * s[i];
      m[i + 1] = t * b * s[i];
    }
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const c = dx[i] / 3;
    d += ` C${(x0 + c).toFixed(1)} ${(y0 + m[i] * c).toFixed(1)} ${(x1 - c).toFixed(1)} ${(y1 - m[i + 1] * c).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

/** "Jue 3/12" */
export const shortDay = (day) => {
  const d = new Date(`${day}T12:00:00Z`);
  const w = d.toLocaleDateString("es-AR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
  return `${w.charAt(0).toUpperCase()}${w.slice(1)} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};

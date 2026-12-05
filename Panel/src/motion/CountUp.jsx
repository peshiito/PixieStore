import { useLayoutEffect, useRef } from "react";
import { countUp } from "./anime";
import { reducedMotion } from "./ease";

/**
 * Texto con un número ("$ 1.200", "US$ 99,50", "66,3 %") que la primera vez cuenta desde 0.
 * Mantiene el prefijo, el sufijo y los decimales del texto final. El texto lo escribe siempre este
 * componente (no React) para que un cambio en medio del conteo no quede pisado.
 */
export default function CountUp({ children }) {
  const ref = useRef(null);
  const text = String(children ?? "");
  const latest = useRef(text);
  const started = useRef(false);
  useLayoutEffect(() => {
    latest.current = text;
    const el = ref.current;
    if (started.current || reducedMotion()) {
      el.textContent = text;
      return;
    }
    started.current = true;
    const m = text.match(/^(\D*?)(-?[\d.]+(?:,\d+)?)(.*)$/);
    const value = m ? Number(m[2].replace(/\./g, "").replace(",", ".")) : NaN;
    if (!m || !Number.isFinite(value) || Math.abs(value) < 2) {
      el.textContent = text;
      return;
    }
    const [, pre, num, post] = m;
    const dec = num.includes(",") ? num.split(",")[1].length : 0;
    // Si el valor cambió mientras contaba, se muestra el nuevo y listo.
    const fmt = (v) => (latest.current === text ? pre + v.toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + post : latest.current);
    el.textContent = fmt(0);
    countUp(el, value, fmt).catch(() => (el.textContent = latest.current));
  }, [text]);
  return <span ref={ref} />;
}

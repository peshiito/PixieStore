import { useEffect, useRef } from "react";
import { drawJelly } from "./jelly";

// Medusas que flotan por toda la página, detrás del contenido, a distintas profundidades.
// Se ubican por sección (data-band) y se dibujan en un canvas fijo: solo las que están en pantalla.

// fx: posición horizontal (0–1), fy: dentro de la sección, r: tamaño, d: profundidad (0 lejos, 1 cerca)
const LAYOUT = {
  hero: [
    { fx: 0.1, fy: 0.62, r: 26, d: 0.3 },
    { fx: 0.9, fy: 0.34, r: 34, d: 0.6 },
  ],
  reviews: [
    { fx: 0.08, fy: 0.15, r: 40, d: 0.9 },
    { fx: 0.92, fy: 0.7, r: 24, d: 0.25 },
  ],
  packs: [
    { fx: 0.92, fy: 0.05, r: 44, d: 0.95 },
    { fx: 0.06, fy: 0.55, r: 30, d: 0.5 },
    { fx: 0.9, fy: 0.85, r: 20, d: 0.2 },
  ],
  how: [
    { fx: 0.1, fy: 0.05, r: 36, d: 0.7 },
    { fx: 0.88, fy: 0.6, r: 26, d: 0.35 },
  ],
};

export default function JellyField() {
  const farRef = useRef(null);
  const nearRef = useRef(null);

  useEffect(() => {
    // dos capas: las lejanas van en un canvas con blur por CSS (lo hace la GPU), las cercanas nítidas
    const layers = [farRef.current, nearRef.current].map((c) => ({ c, ctx: c.getContext("2d") }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dpr = 1;
    let W = 0;
    let H = 0;
    let jellies = [];

    const measure = () => {
      W = innerWidth;
      H = innerHeight;
      // pantallas grandes: menos densidad (las medusas son suaves, no se nota) para no castigar la PC
      dpr = Math.min(window.devicePixelRatio || 1, W >= 900 ? 1 : 2);
      // la capa lejana va desenfocada: alcanza con media resolución
      layers.forEach((l, i) => {
        l.k = i === 0 ? dpr * 0.5 : dpr;
        l.c.width = Math.round(W * l.k);
        l.c.height = Math.round(H * l.k);
      });
      const wide = W >= 900;
      const scale = wide ? 1.7 : 1;
      jellies = [];
      Object.entries(LAYOUT).forEach(([band, list], bi) => {
        const el = document.querySelector(`[data-band="${band}"]`);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const top = r.top + scrollY;
        list.forEach((j, i) => {
          // en desktop se abren hacia los márgenes, lejos del contenido
          const fx = wide ? (j.fx < 0.5 ? j.fx * 0.9 : 1 - (1 - j.fx) * 0.9) : j.fx;
          jellies.push({ ...j, x: fx * W, y: top + j.fy * r.height, r: j.r * scale, phase: bi * 1.7 + i * 2.3 });
        });
      });
      jellies.sort((a, b) => a.d - b.d);
    };

    const frame = (t) => {
      for (const { ctx, k } of layers) {
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.clearRect(0, 0, W, H);
      }
      for (const j of jellies) {
        const p = 0.82 + j.d * 0.18; // las lejanas se mueven más lento (parallax)
        const sx = j.x + Math.sin(t * 0.21 + j.phase) * j.r * 0.6;
        const sy = (j.y - scrollY) * p + (1 - p) * H * 0.5 + Math.sin(t * 0.35 + j.phase) * j.r * 0.5;
        if (sy < -j.r * 2 || sy > H + j.r * 4) continue;
        drawJelly(layers[j.d < 0.4 ? 0 : 1].ctx, {
          x: sx,
          y: sy,
          r: j.r,
          t: t * (0.85 + j.d * 0.3),
          phase: j.phase,
          alpha: 0.45 + j.d * 0.5,
          tentacles: 9,
          tilt: Math.sin(t * 0.3 + j.phase) * 0.12,
        });
      }
    };

    measure();
    let pending = 0;
    const onResize = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        measure();
        if (reduce) frame(0.6);
      });
    };
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);

    let raf = 0;
    let last = 0;
    const onScroll = () => frame(0.6);
    if (reduce) {
      frame(0.6);
      window.addEventListener("scroll", onScroll, { passive: true });
    } else {
      const loop = (ms) => {
        if (!document.hidden && ms - last > 33) {
          frame(ms / 1000);
          last = ms;
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      <canvas ref={farRef} className="jelly-field jelly-far" aria-hidden="true" />
      <canvas ref={nearRef} className="jelly-field" aria-hidden="true" />
    </>
  );
}

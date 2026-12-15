import { useLayoutEffect, useRef } from "react";
import L from "./layout.json";
import { playIntro } from "./timeline";
import "./intro.css";

// Intro de la tienda con el logo chibi de PixieShop (comisión de PAUPAU, recortado en capas por
// design/intro/cut_layers.py). La línea de tiempo está en timeline.js.

const SRC = (n) => `/intro/${n}.webp`;
const FRONT = ["pixie", "shop", "star-1", "star-2"]; // delante de la chibi
// Destellos de cuatro puntas del dibujo original: centro y ancho en % del logo
const SPARKLES = [
  { x: 38.5, y: 20.6, w: 17 },
  { x: 35, y: 29.8, w: 8.6 },
  { x: 67.9, y: 26.3, w: 15.6 },
  { x: 69.8, y: 34.5, w: 7.4 },
];
// La chibi se recorta en una caja que termina a la altura de las letras (52 % del logo):
// así sube "desde atrás" sin que se vea su corte.
const CLIP = { left: -10, top: -15, w: 120, h: 67 };
const inClip = (l) => ({
  left: `${((l.x - CLIP.left) / CLIP.w) * 100}%`,
  top: `${((l.y - CLIP.top) / CLIP.h) * 100}%`,
  width: `${(l.w / CLIP.w) * 100}%`,
});
const at = (l) => ({ left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%` });

function Sparkle({ x, y, w }) {
  return (
    <div className="pxi-spark-at" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%` }}>
      <svg className="pxi-spark" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 0C51.5 42 58 48.5 100 50C58 51.5 51.5 58 50 100C48.5 58 42 51.5 0 50C42 48.5 48.5 42 50 0Z" />
      </svg>
    </div>
  );
}

/** `rate`: velocidad (la página de prueba la baja para mirar cuadro por cuadro). */
export default function PixieIntro({ onDone, rate = 1 }) {
  const root = useRef(null);
  const done = useRef(onDone);
  useLayoutEffect(() => {
    done.current = onDone;
  });

  useLayoutEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    let intro = null;
    let alive = true;
    // Arranca cuando las capas están listas para dibujarse; si tardan más de 2,5 s, no hay intro.
    const imgs = [...el.querySelectorAll("img")];
    const ready = Promise.all(imgs.map((i) => i.decode().catch(() => {})));
    const timeout = new Promise((r) => setTimeout(() => r("late"), 2500));
    Promise.race([ready, timeout]).then((r) => {
      if (!alive) return;
      el.classList.remove("is-loading");
      if (r === "late") return done.current?.();
      intro = playIntro(el, { rate, onDone: () => done.current?.() });
    });
    const skip = (e) => {
      if (e.type === "keydown" && (e.key === "Tab" || e.key === "Shift")) return;
      if (intro) intro.skip();
      else done.current?.();
    };
    el.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      alive = false;
      intro?.cancel();
      html.style.overflow = prev;
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [rate]);

  return (
    <div className="pxi is-loading" ref={root} role="img" aria-label="Pixie y Eze Recargas">
      <div className="pxi-dots" />
      <div className="pxi-stage" style={{ aspectRatio: L.ratio }}>
        <div className="pxi-glow" />
        {SPARKLES.map((s, i) => (
          <Sparkle key={i} {...s} />
        ))}
        <img className="pxi-layer pxi-recargas" src={SRC("recargas")} alt="" style={at(L.recargas)} />
        <div className="pxi-chibi-clip" style={{ left: `${CLIP.left}%`, top: `${CLIP.top}%`, width: `${CLIP.w}%`, height: `${CLIP.h}%` }}>
          <div className="pxi-chibi-rise" style={inClip(L.chibi)}>
            <div className="pxi-chibi-puff">
              <img className="pxi-chibi" src={SRC("chibi")} alt="" />
            </div>
          </div>
        </div>
        {FRONT.map((n) => (
          <img key={n} className={`pxi-layer pxi-${n}`} src={SRC(n)} alt="" style={at(L[n])} />
        ))}
        <div className="pxi-flash" />
        <svg className="pxi-vein" viewBox="0 0 40 40" aria-hidden="true">
          {[0, 90, 180, 270].map((r) => (
            <g key={r} transform={`rotate(${r} 20 20)`}>
              <path className="pxi-vein-edge" d="M5 16C12 16 16 12 16 5" />
              <path className="pxi-vein-in" d="M5 16C12 16 16 12 16 5" />
            </g>
          ))}
        </svg>
        <svg className="pxi-huff" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M30 8 L22 14" />
          <path d="M33 19 L23 20" />
          <path d="M30 31 L22 26" />
        </svg>
      </div>
      <button type="button" className="pxi-skip">
        Saltar
      </button>
    </div>
  );
}

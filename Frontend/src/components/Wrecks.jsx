import { useEffect, useRef } from "react";
import Icon from "./Icon";
import "./Wrecks.css";

// Siluetas del fondo (barco hundido, ancla, cofre, peces) detrás de las secciones de abajo.
// Cada pieza se mueve un poco más lento que la página (data-depth) para dar profundidad.

function Galleon() {
  return (
    <svg viewBox="0 0 620 380" className="wk-svg">
      {/* mástiles rotos */}
      <path d="M232 214 L214 58 L226 70 L220 36 L236 64 L244 214Z" className="wk-far" />
      <path d="M372 206 L392 104 L384 116 L398 84 L404 112 L386 208Z" className="wk-far" />
      <path d="M150 120 L300 104 L302 112 L152 129Z" className="wk-far" />
      <path d="M216 92 C 240 120 258 150 250 196 L 238 196 C 240 160 230 130 210 100Z" className="wk-sail" />
      <path d="M300 112 C 312 140 306 170 296 190 L 288 186 C 298 160 296 136 292 114Z" className="wk-sail" />
      {/* casco */}
      <path
        d="M24 214 C 40 288 120 330 220 336 L 470 330 C 540 318 586 270 600 196 L 560 202 L 556 150 L 470 146 L 468 200 L 300 206 L 120 208 L 70 196Z"
        className="wk-hull"
      />
      {/* tablas */}
      <path d="M48 246 C 160 270 380 268 588 236 M70 280 C 200 300 400 298 566 270 M110 310 C 240 322 420 318 530 300" className="wk-plank" />
      {/* castillo de popa con ventanas */}
      <path d="M476 158 L548 160 L550 196 L478 198Z" className="wk-plank-fill" />
      {[490, 510, 530].map((x) => (
        <rect key={x} x={x} y="168" width="10" height="16" rx="5" className="wk-window" />
      ))}
      {/* ojos de buey y agujero */}
      {[140, 200, 260, 320, 380].map((x) => (
        <circle key={x} cx={x} cy="240" r="7" className="wk-window" />
      ))}
      <path d="M300 286 l 22 -14 l 10 18 l 22 -6 l -6 26 l -30 6 l -14 -12Z" className="wk-hole" />
      {/* algas que le crecen */}
      <path d="M90 300 C 84 270 98 250 92 226 M104 304 C 112 280 102 262 110 246 M420 326 C 414 300 428 286 420 262" className="wk-weed" />
    </svg>
  );
}

function Anchor() {
  return (
    <svg viewBox="0 0 140 420" className="wk-svg">
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse key={i} cx="70" cy={8 + i * 20} rx={i % 2 ? 5 : 9} ry="11" className="wk-chain" />
      ))}
      <circle cx="70" cy="262" r="16" className="wk-chain" />
      <path d="M64 276 h12 v110 h-12Z M36 300 h68 v10 h-68Z" className="wk-near" />
      <path d="M14 340 C 20 392 56 410 70 410 C 84 410 120 392 126 340 L 140 352 L 132 318 L 104 330 L 116 340 C 108 372 90 388 70 388 C 50 388 32 372 24 340 L 36 330 L 8 318 L 0 352Z" className="wk-near" />
    </svg>
  );
}

function Chest() {
  return (
    <div className="wk-chest">
      <svg viewBox="0 0 220 150" className="wk-svg">
        <path d="M30 56 C 30 14 190 14 190 56 L 186 64 L 34 64Z" className="wk-near" transform="rotate(-16 30 60)" />
        <path d="M24 70 h172 v70 h-172Z" className="wk-near" />
        <path d="M24 92 h172 M24 120 h172 M60 70 v70 M160 70 v70" className="wk-plank" />
        <rect x="100" y="80" width="20" height="24" rx="4" className="wk-window" />
      </svg>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`wk-gem wk-gem-${i}`}>
          <Icon name="gem" size={i === 1 ? 26 : 18} />
        </span>
      ))}
    </div>
  );
}

function Fish({ n = 7 }) {
  return (
    <svg viewBox="0 0 220 90" className="wk-svg">
      {Array.from({ length: n }).map((_, i) => {
        const x = 10 + ((i * 53) % 190);
        const y = 10 + ((i * 29) % 70);
        const s = 0.7 + ((i * 7) % 5) / 10;
        return (
          <path
            key={i}
            transform={`translate(${x} ${y}) scale(${s})`}
            d="M0 0 C 8 -7 20 -7 26 0 C 20 7 8 7 0 0Z M26 0 L 34 -6 L 33 6Z"
            className="wk-fish"
          />
        );
      })}
    </svg>
  );
}

export default function Wrecks() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const host = ref.current;
    const items = [...host.querySelectorAll("[data-depth]")];
    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = host.getBoundingClientRect();
      const mid = r.top + r.height / 2 - innerHeight / 2;
      for (const el of items) el.style.translate = `0 ${(-mid * Number(el.dataset.depth)).toFixed(1)}px`;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, []);

  return (
    <div ref={ref} className="wrecks" aria-hidden="true">
      <div className="wk wk-fish-a" data-depth="0.25">
        <Fish n={8} />
      </div>
      <div className="wk wk-fish-b" data-depth="0.18">
        <Fish n={5} />
      </div>
      <div className="wk wk-anchor" data-depth="0.12">
        <Anchor />
      </div>
      <div className="wk wk-ship" data-depth="0.08">
        <Galleon />
      </div>
      <div className="wk wk-chest-wrap" data-depth="0.03">
        <Chest />
      </div>
    </div>
  );
}

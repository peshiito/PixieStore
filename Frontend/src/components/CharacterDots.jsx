import { useEffect, useRef } from "react";

/**
 * El personaje de la comisión redibujado con cuadraditos, muy tenue, al costado de una sección (solo PC).
 * Al pasar el mouse los cuadraditos se apartan y vuelven solos a su lugar (resorte simple, sin librerías).
 * Quieto con "reducir movimiento"; no dibuja nada fuera de pantalla.
 */
const CELL = 6;
const RADIUS = 80;
const BUCKETS = 6;

export default function CharacterDots({ src = "/personaje.webp", width = 380, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let pts = [];
    let raf = 0;
    let visible = false;
    let mouse = null;
    let H = width;
    const img = new Image();
    img.src = src;
    img.onload = () => {
      H = Math.round((width * img.naturalHeight) / img.naturalWidth);
      canvas.width = width * dpr;
      canvas.height = H * dpr;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.floor(width / CELL);
      const rows = Math.floor(H / CELL);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true });
      o.drawImage(img, 0, 0, cols, rows);
      const data = o.getImageData(0, 0, cols, rows).data;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const a = data[i + 3] / 255;
          if (a < 0.4) continue;
          const lum = (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
          const hx = x * CELL + CELL / 2;
          const hy = y * CELL + CELL / 2;
          pts.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, s: 1.4 + lum * 3.2, b: Math.min(BUCKETS - 1, Math.floor(lum * BUCKETS)) });
        }
      draw();
    };

    const fills = Array.from({ length: BUCKETS }, (_, k) => `rgba(169, 203, 223, ${0.1 + (k / (BUCKETS - 1)) * 0.5})`);
    function draw() {
      ctx.clearRect(0, 0, width, H);
      for (let b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = fills[b];
        ctx.beginPath();
        for (const p of pts) if (p.b === b) ctx.rect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        ctx.fill();
      }
    }
    function step() {
      raf = 0;
      let moving = false;
      for (const p of pts) {
        if (mouse) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < RADIUS * RADIUS && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / RADIUS) * 3.2;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }
        p.vx = (p.vx + (p.hx - p.x) * 0.06) * 0.84;
        p.vy = (p.vy + (p.hy - p.y) * 0.06) * 0.84;
        p.x += p.vx;
        p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.05 || Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) > 0.3) moving = true;
      }
      if (!moving && !mouse)
        for (const p of pts) {
          p.x = p.hx;
          p.y = p.hy;
          p.vx = p.vy = 0;
        }
      draw();
      if ((moving || mouse) && visible) raf = requestAnimationFrame(step);
    }
    const kick = () => !raf && visible && (raf = requestAnimationFrame(step));
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const near = x > -RADIUS && y > -RADIUS && x < r.width + RADIUS && y < r.height + RADIUS;
      mouse = near ? { x, y } : null;
      if (near) kick();
    };
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (!visible) mouse = null;
    });
    io.observe(canvas);
    if (!still) window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      pts = [];
    };
  }, [src, width]);
  return <canvas ref={ref} className={`char-dots ${className}`} width={width} height={width} style={{ width }} aria-hidden="true" />;
}

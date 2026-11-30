import { useEffect, useRef } from "react";
import { drawJelly } from "./jelly";

// Una medusa animada en su propio canvas (hero, carrito y pantallas del flujo).
// width/height en px CSS; la campana ocupa el ancho y los tentáculos caen hacia abajo.
export default function Jelly({ width = 120, height, diamond = false, className = "", bell = 0.34, tentLen = 2.4, phase = 0 }) {
  const ref = useRef(null);
  const H = height ?? Math.round(width * 1.5);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = H * dpr;
    const r = width * bell;
    const top = r * 1.35;
    const frame = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, H);
      const bob = Math.sin(t * 1.5 + phase - 1.2) * r * 0.06;
      drawJelly(ctx, { x: width / 2, y: top + bob, r, t, phase, diamond, tentLen, tentacles: width > 200 ? 14 : 9 });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame(0.6);
      return;
    }
    let raf = 0;
    let visible = true;
    let last = 0;
    const loop = (ms) => {
      if (visible && ms - last > 30) {
        frame(ms / 1000);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [width, H, diamond, bell, tentLen, phase]);

  return <canvas ref={ref} className={`jelly ${className}`} style={{ width, height: H }} aria-hidden="true" />;
}

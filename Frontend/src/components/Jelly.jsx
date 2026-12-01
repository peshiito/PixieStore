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
    let dpr = 1;
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(H * dpr);
    };
    fit();
    // si cambia la densidad de pantalla (p. ej. al pasar a modo celular) se vuelve a ajustar
    window.addEventListener("resize", fit);
    const r = width * bell;
    const top = r * 1.35;
    // el halo no puede pasarse del canvas (se vería un recuadro)
    const glowR = Math.min(1.75, (width / 2) / r, (top - r * 0.5) / r);
    const frame = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, H);
      const bob = Math.sin(t * 1.5 + phase - 1.2) * r * 0.06;
      drawJelly(ctx, { x: width / 2, y: top + bob, r, t, phase, diamond, tentLen, tentacles: width > 200 ? 14 : 9, glow: glowR });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame(0.6);
      const redraw = () => frame(0.6);
      window.addEventListener("resize", redraw);
      return () => {
        window.removeEventListener("resize", fit);
        window.removeEventListener("resize", redraw);
      };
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
      window.removeEventListener("resize", fit);
    };
  }, [width, H, diamond, bell, tentLen, phase]);

  return <canvas ref={ref} className={`jelly ${className}`} style={{ width, height: H }} aria-hidden="true" />;
}

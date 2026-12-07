import { useEffect, useRef } from "react";

// Lo que sale de pantalla (arriba al bajar, abajo al subir) se desvanece y se deshace en burbujas;
// lo que entra aparece con unas pocas. Solo queda nítido lo que la persona está mirando.
// Marca los elementos con data-fx. Con prefers-reduced-motion no hace nada.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function ScrollDissolve() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let dpr = 1;
    let W = 0;
    let H = 0;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth;
      H = innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Se vuelven a buscar cuando cambia la página (p. ej. los paquetes reemplazan a su esqueleto).
    let els = [...document.querySelectorAll("[data-fx]")];
    let stale = false;
    const prev = new Map();
    const bubbles = [];
    let raf = 0;
    let dirty = true;
    let lastY = scrollY;

    const spawn = (r, n, edge) => {
      for (let i = 0; i < n && bubbles.length < 180; i++) {
        const x = r.left + Math.random() * r.width;
        // nacen del borde que se está yendo
        const band = Math.min(r.height, 60);
        const y = edge < 0 ? r.top + Math.random() * band : r.bottom - Math.random() * band;
        bubbles.push({
          x,
          y,
          r: 2 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -(0.6 + Math.random() * 1.6),
          life: 0,
          max: 50 + Math.random() * 40,
          wob: Math.random() * 6.28,
        });
      }
    };

    const update = () => {
      const vh = innerHeight;
      const dy = scrollY - lastY;
      lastY = scrollY;
      if (stale) {
        els = [...document.querySelectorAll("[data-fx]")];
        stale = false;
      }
      for (const el of els) {
        const r = el.getBoundingClientRect();
        // se mide desde el borde que se va (no desde el centro), así los bloques altos no quedan apagados
        const half = Math.min(r.height, 80) / 2;
        const top = clamp((r.bottom - half - 70) / (vh * 0.18), 0, 1);
        const bot = clamp((vh - r.top - half) / (vh * 0.2), 0, 1);
        const vis = Math.min(top, bot);
        const leavingTop = top < bot;
        const p = prev.get(el) ?? vis;
        prev.set(el, vis);
        if (vis >= 0.999) {
          el.style.opacity = "";
          el.style.filter = "";
          el.style.translate = "";
          el.style.scale = "";
        } else {
          const k = 1 - vis;
          el.style.opacity = vis.toFixed(3);
          el.style.filter = `blur(${(k * 5).toFixed(2)}px)`;
          el.style.translate = `0 ${((leavingTop ? -1 : 1) * k * 26).toFixed(1)}px`;
          el.style.scale = (1 - k * 0.06).toFixed(3);
        }
        // burbujas cuando cambia la visibilidad dentro de la pantalla
        const delta = vis - p;
        if (Math.abs(delta) > 0.004 && r.bottom > 0 && r.top < vh && Math.abs(dy) > 0) {
          const out = delta < 0;
          const n = Math.ceil(Math.abs(delta) * (out ? 70 : 22) * Math.min(1.6, r.width / 300));
          spawn(r, n, leavingTop ? -1 : 1);
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.life++;
        b.wob += 0.12;
        b.x += b.vx + Math.sin(b.wob) * 0.35;
        b.y += b.vy;
        b.vy *= 0.992;
        const u = b.life / b.max;
        if (u >= 1) {
          bubbles.splice(i, 1);
          continue;
        }
        const pop = u > 0.85 ? 1 + (u - 0.85) * 4 : 1;
        const a = u < 0.15 ? u / 0.15 : u > 0.85 ? 1 - (u - 0.85) / 0.15 : 1;
        const rr = b.r * pop;
        ctx.globalAlpha = a * 0.9;
        ctx.beginPath();
        ctx.arc(b.x, b.y, rr, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(169, 203, 223, 0.12)";
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(220, 235, 243, 0.85)";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.x - rr * 0.35, b.y - rr * 0.35, rr * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = () => {
      if (dirty) {
        update();
        dirty = false;
      }
      draw();
      raf = bubbles.length || dirty ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      dirty = true;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    // también cuando la página se reacomoda (p. ej. al pasar de PC a celular la medusa cambia de tamaño)
    const ro = new ResizeObserver(kick);
    ro.observe(document.body);
    const mo = new MutationObserver(() => {
      stale = true;
      kick();
    });
    mo.observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
    // primer estado sin burbujas
    update();
    kick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      window.removeEventListener("resize", resize);
      for (const el of els) {
        el.style.opacity = el.style.filter = el.style.translate = el.style.scale = "";
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="dissolve-fx" aria-hidden="true" />;
}

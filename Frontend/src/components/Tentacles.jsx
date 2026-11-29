import { useEffect, useRef, useState } from "react";
import { buildTentacle, curlPoints, trailPoints } from "./tentacle";
import "./Tentacles.css";

function TentacleShape({ geo, id }) {
  return (
    <g className="tentacle">
      <path d={geo.body} className="tentacle-outline" />
      <path d={geo.body} fill={`url(#${id}-body)`} />
      <path d={geo.belly} className="tentacle-belly" />
      <path d={geo.shine} className="tentacle-shine" />
      {geo.suckers.map((s, i) => (
        <g key={i}>
          <circle cx={s.x} cy={s.y} r={s.r} className="sucker-rim" />
          <circle cx={s.x} cy={s.y} r={s.r * 0.55} className="sucker-hole" />
        </g>
      ))}
    </g>
  );
}

function Gradient({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}-body`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#0E4E68" />
        <stop offset="0.5" stopColor="#14627F" />
        <stop offset="1" stopColor="#0E4E68" />
      </linearGradient>
    </defs>
  );
}

// Dos tentáculos que bajan por los costados de toda la página desde el hero.
export function TentacleTrail({ top = 0 }) {
  const wrap = useRef(null);
  const [h, setH] = useState(0);
  const [w, setW] = useState(390);
  const [t, setT] = useState(0);

  useEffect(() => {
    const el = wrap.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setH(el.scrollHeight - top);
      setW(el.clientWidth);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [top]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    const loop = (ms) => {
      if (ms - last > 50) {
        setT(ms / 1000);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!h) return <div ref={wrap} className="tentacle-trail" />;
  const wide = w >= 900;
  const thick = wide ? 64 : 46;
  const leftPts = trailPoints({ height: h, x0: wide ? 40 : 4, amp: wide ? 34 : 20, wave: wide ? 190 : 150, phase: t * 0.55, curl: 1, curlR: wide ? 40 : 28 });
  const rightPts = trailPoints({
    height: h * 0.9,
    x0: w - (wide ? 40 : 4),
    amp: wide ? 34 : 20,
    wave: wide ? 210 : 170,
    phase: t * 0.5 + 2,
    curl: -1,
    curlR: wide ? 40 : 28,
  });
  const L = buildTentacle(leftPts, thick, 5, 1);
  const R = buildTentacle(rightPts, thick, 5, -1);
  return (
    <div ref={wrap} className="tentacle-trail" style={{ top, height: h }} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Gradient id="trail" />
        <TentacleShape geo={L} id="trail" />
        <TentacleShape geo={R} id="trail" />
      </svg>
    </div>
  );
}

// Tentáculo corto que se enrosca en la esquina de una tarjeta.
export function TentacleCurl({ dir = 1, length = 150, width = 26, className = "", style }) {
  const pts = curlPoints({ length, dir, curlR: width * 1.25 });
  const geo = buildTentacle(pts, width, 4, -dir);
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const pad = width;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const vw = Math.max(...xs) - minX + pad;
  const vh = Math.max(...ys) - minY + pad;
  return (
    <svg
      className={`tentacle-curl ${className}`}
      style={style}
      width={vw}
      height={vh}
      viewBox={`${minX} ${minY} ${vw} ${vh}`}
      aria-hidden="true"
    >
      <Gradient id={`curl${dir}`} />
      <TentacleShape geo={geo} id={`curl${dir}`} />
    </svg>
  );
}

// Algas de profundidad que se mecen.
export function Seaweed({ side = "left", height = 220, className = "" }) {
  const blades = [
    { x: 18, h: height, w: 18, c: "#0E4A63", d: 0 },
    { x: 44, h: height * 0.72, w: 14, c: "#1A6A86", d: 0.7 },
    { x: 66, h: height * 0.86, w: 16, c: "#0B4058", d: 1.3 },
  ];
  const blade = ({ x, h, w }) => {
    const seg = 8;
    const L = [];
    const Rr = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const y = h - t * h;
      const cx = x + Math.sin(t * 5.2) * 9 * t;
      const ww = (w / 2) * (1 - t * 0.85);
      L.push(`${(cx - ww).toFixed(1)} ${y.toFixed(1)}`);
      Rr.push(`${(cx + ww).toFixed(1)} ${y.toFixed(1)}`);
    }
    return `M${L.join(" L")} L${Rr.reverse().join(" L")}Z`;
  };
  return (
    <svg
      className={`seaweed seaweed-${side} ${className}`}
      width="90"
      height={height}
      viewBox={`0 0 90 ${height}`}
      aria-hidden="true"
    >
      {blades.map((b, i) => (
        <path key={i} d={blade(b)} fill={b.c} className="blade" style={{ animationDelay: `${-b.d}s` }} />
      ))}
    </svg>
  );
}

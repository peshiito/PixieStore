import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buildTentacle, curlPoints } from "./tentacle";
import "./Tentacles.css";

function TentacleShape({ geo }) {
  return (
    <g className="tentacle">
      <path d={geo.body} className="tentacle-outline" />
      <path d={geo.body} className="tentacle-body" />
      <path d={geo.shine} className="tentacle-shine" />
      <path d={geo.belly} className="tentacle-belly" />
      {geo.suckers.map((s, i) => (
        <g key={i}>
          <circle cx={s.x} cy={s.y} r={s.r} className="sucker-rim" />
          <circle cx={s.x} cy={s.y} r={s.r * 0.52} className="sucker-hole" />
        </g>
      ))}
    </g>
  );
}

// Eje vertical ondulante de cada tentáculo grande.
const trailX = (y, x0, t, side) => x0 + Math.sin(y / 170 + t * 0.6 + (side > 0 ? 0 : 2)) * 12 * Math.min(1, y / 160);

function pathFor({ height, x0, t, side }) {
  const pts = [];
  for (let y = 0; y <= height - 90; y += 6) pts.push({ x: trailX(y, x0, t, side), y });
  const last = pts[pts.length - 1];
  const R = 34;
  for (let k = 1; k <= 40; k++) {
    const a = (k / 40) * Math.PI * 2.1;
    const rr = R * (1 - (k / 40) * 0.82);
    pts.push({ x: last.x + side * (R - Math.cos(a) * rr), y: last.y + Math.sin(a) * rr });
  }
  return pts;
}

// Brazo que sale del tentáculo, cruza el borde de la tarjeta y se enrosca encima.
function hookFor({ r, x0, t, side }) {
  const y0 = r.top + (r.bottom - r.top) * 0.12;
  const sx = trailX(y0, x0, t, side);
  const edge = side > 0 ? r.left : r.right;
  const reach = edge + side * r.inset;
  const pts = [];
  const steps = 26;
  const wob = Math.sin(t * 0.9 + r.top / 90) * 4;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = sx + (reach - sx) * u;
    const y = y0 - Math.sin(u * Math.PI) * 14 + u * (r.bottom - r.top) * 0.22 + wob * u;
    pts.push({ x, y });
  }
  const last = pts[pts.length - 1];
  const R = 15;
  for (let k = 1; k <= 30; k++) {
    const a = (k / 30) * Math.PI * 2;
    const rr = R * (1 - (k / 30) * 0.8);
    pts.push({ x: last.x + side * Math.sin(a) * rr, y: last.y + (R - Math.cos(a) * rr) });
  }
  return pts;
}

// Dos tentáculos que bajan desde la medusa y agarran las tarjetas marcadas con data-wrap.
export function TentacleTrail() {
  const wrap = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0, targets: [] });
  const [t, setT] = useState(0);

  useLayoutEffect(() => {
    const host = wrap.current?.parentElement;
    if (!host) return;
    const measure = () => {
      const hr = host.getBoundingClientRect();
      const targets = [...host.querySelectorAll("[data-wrap]")].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          side: el.dataset.wrap === "right" ? -1 : 1,
          top: r.top - hr.top,
          bottom: r.bottom - hr.top,
          left: r.left - hr.left,
          right: r.right - hr.left,
          inset: Number(el.dataset.inset || 34),
        };
      });
      setBox({ w: host.clientWidth, h: host.scrollHeight, targets });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    const id = setTimeout(measure, 600);
    return () => {
      ro.disconnect();
      clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    const loop = (ms) => {
      if (ms - last > 60) {
        setT(ms / 1000);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const { w, h, targets } = box;
  if (!w || !h) return <div ref={wrap} className="tentacle-trail" />;
  const wide = w >= 900;
  const thick = wide ? 66 : 50;
  const edge = wide ? Math.max(34, (w - 1160) / 2 - 10) : 4;
  const mains = [1, -1].map((side) => {
    const x0 = side > 0 ? edge : w - edge;
    return { side, x0, geo: buildTentacle(pathFor({ height: side > 0 ? h : h * 0.94, x0, t, side }), thick, 6, side) };
  });
  const hooks = targets.map((r, i) => {
    const m = mains.find((mm) => mm.side === r.side);
    return { key: i, geo: buildTentacle(hookFor({ r, x0: m.x0, t, side: r.side }), wide ? 34 : 30, 5, r.side) };
  });

  return (
    <div ref={wrap} className="tentacle-trail" aria-hidden="true">
      <svg className="trail-back" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {mains.map((m) => (
          <TentacleShape key={m.side} geo={m.geo} />
        ))}
      </svg>
      <svg className="trail-front" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {hooks.map((hk) => (
          <TentacleShape key={hk.key} geo={hk.geo} />
        ))}
      </svg>
    </div>
  );
}

// Tentáculo corto que se enrosca (se usa en las pantallas del flujo).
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
      <TentacleShape geo={geo} />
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
      const tt = i / seg;
      const y = h - tt * h;
      const cx = x + Math.sin(tt * 5.2) * 9 * tt;
      const ww = (w / 2) * (1 - tt * 0.85);
      L.push(`${(cx - ww).toFixed(1)} ${y.toFixed(1)}`);
      Rr.push(`${(cx + ww).toFixed(1)} ${y.toFixed(1)}`);
    }
    return `M${L.join(" L")} L${Rr.reverse().join(" L")}Z`;
  };
  return (
    <svg className={`seaweed seaweed-${side} ${className}`} width="90" height={height} viewBox={`0 0 90 ${height}`} aria-hidden="true">
      {blades.map((b, i) => (
        <path key={i} d={blade(b)} fill={b.c} className="blade" style={{ animationDelay: `${-b.d}s` }} />
      ))}
    </svg>
  );
}

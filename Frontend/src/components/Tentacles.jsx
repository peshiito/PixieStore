import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buildTentacle, curlTip, spline } from "./tentacle";
import "./Tentacles.css";

function TentacleShape({ geo }) {
  return (
    <g className="tentacle">
      <path d={geo.body} className="tentacle-body" />
      <path d={geo.belly} className="tentacle-belly" />
      <path d={geo.shine} className="tentacle-shine" />
      {geo.suckers.map((s, i) => (
        <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(0)})`}>
          <ellipse rx={s.rx} ry={s.ry} className="sucker-rim" />
          <ellipse rx={s.rx * 0.5} ry={s.ry * 0.45} className="sucker-hole" />
        </g>
      ))}
      <path d={geo.body} className="tentacle-outline" />
    </g>
  );
}

// Cuánto sube el tentáculo dentro del hero para nacer debajo de la medusa.
const RISE = 220;

// Onda que viaja de arriba hacia abajo: el tentáculo ondula como si nadara, no se mueve en bloque.
const trailX = (y, x0, t, side, amp) =>
  x0 + Math.sin(y / 230 - t * 1.1 + (side > 0 ? 0 : 2.1)) * amp + Math.sin(y / 97 - t * 1.7 + side) * amp * 0.22;

function mainPath({ height, x0, t, side, amp }) {
  const pts = [];
  for (let y = -RISE; y <= height - 90; y += 5) pts.push({ x: trailX(y, x0, t, side, amp), y });
  return curlTip(pts, side, 26, 2.0 + 0.3 * Math.sin(t * 0.9 + side));
}

// Brazo que sale del tentáculo principal, pasa por encima del borde del panel y se enrosca en su esquina.
function armPath({ r, x0, t, side, amp, wide }) {
  const top = r.corner[0] === "t";
  const right = r.corner[1] === "r";
  const Cx = right ? r.right : r.left;
  const Cy = top ? r.top : r.bottom;
  const sx = right ? 1 : -1;
  const sy = top ? -1 : 1;
  const wob = Math.sin(t * 1.1 + r.top / 140) * 6;
  const reach = wide ? 150 : 74;
  const y0 = Cy + sy * reach;
  const ctrl = [
    { x: trailX(y0, x0, t, side, amp), y: y0 },
    { x: Cx - sx * 30, y: Cy + sy * 40 + wob * 0.5 },
    { x: Cx - sx * 84 + wob * 0.4, y: Cy + sy * 4 },
    { x: Cx - sx * 78 + wob, y: Cy - sy * 34 },
  ];
  return curlTip(spline(ctrl, 16), right === top ? -1 : 1, 15, 2.0 + 0.45 * Math.sin(t * 1.3 + r.top));
}

// Dos tentáculos que bajan desde la medusa y envuelven las esquinas de los paneles con data-wrap="tr|bl|tl|br".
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
          corner: el.dataset.wrap,
          top: r.top - hr.top,
          bottom: r.bottom - hr.top,
          left: r.left - hr.left,
          right: r.right - hr.left,
        };
      });
      setBox({ w: host.clientWidth, h: host.scrollHeight, targets });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    const id = setTimeout(measure, 700);
    return () => {
      ro.disconnect();
      clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (wrap.current) io.observe(wrap.current);
    const loop = (ms) => {
      if (visible && ms - last > 60) {
        setT(ms / 1000);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const { w, h, targets } = box;
  if (!w || !h) return <div ref={wrap} className="tentacle-trail" />;
  const wide = w >= 900;
  const thick = wide ? 80 : 56;
  const amp = wide ? 44 : 20;
  const edge = wide ? Math.max(64, (w - 1160) / 2 - 30) : 24;
  const mainW = (u) => 4 + (thick - 4) * Math.pow(1 - u, 0.62);
  const armW = (base) => (u) => 2.5 + (base - 2.5) * Math.pow(1 - u, 0.75);
  const x0 = { 1: edge, [-1]: w - edge };
  const mains = [1, -1].map((side) => ({
    side,
    geo: buildTentacle(mainPath({ height: side > 0 ? h : h * 0.93, x0: x0[side], t, side, amp }), mainW, -side),
  }));
  const arms = targets.map((r, i) => {
    const side = r.corner[1] === "r" ? -1 : 1;
    return {
      key: i,
      geo: buildTentacle(armPath({ r, x0: x0[side], t, side, amp, wide }), armW(wide ? 44 : 32), side),
    };
  });
  const H = h + RISE;

  return (
    <div ref={wrap} className="tentacle-trail" aria-hidden="true" style={{ top: -RISE, height: H }}>
      <svg className="trail-back" width={w} height={H} viewBox={`0 ${-RISE} ${w} ${H}`}>
        {mains.map((m) => (
          <TentacleShape key={m.side} geo={m.geo} />
        ))}
      </svg>
      <svg className="trail-front" width={w} height={H} viewBox={`0 ${-RISE} ${w} ${H}`}>
        {arms.map((a) => (
          <TentacleShape key={a.key} geo={a.geo} />
        ))}
      </svg>
    </div>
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

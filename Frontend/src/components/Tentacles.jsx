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

// Eje de un tentáculo largo: primero sale de debajo de la falda de la medusa (puntos de control),
// después baja por el costado con una onda que viaja hacia abajo y crece de a poco.
function makeAxis({ ctrl, endY, x0, t, side, amp }) {
  const y0 = ctrl[ctrl.length - 1].y;
  const xAt = (y) => {
    const env = Math.min(1, Math.max(0, (y - y0) / 320));
    return x0 + env * (Math.sin(y / 230 - t * 1.1 + (side > 0 ? 0 : 2.1)) * amp + Math.sin(y / 97 - t * 1.7 + side) * amp * 0.22);
  };
  const pts = spline(ctrl, 14);
  for (let y = y0 + 6; y <= endY; y += 5) pts.push({ x: xAt(y), y });
  return { pts: curlTip(pts, side, 26, 2.0 + 0.3 * Math.sin(t * 0.9 + side)), xAt };
}

// Brazo que sale del tentáculo largo, pasa por encima del borde del panel y se enrosca en su esquina.
function armPath({ corner, r, xAt, t, wide }) {
  const top = corner[0] === "t";
  const right = corner[1] === "r";
  const Cx = right ? r.right : r.left;
  const Cy = top ? r.top : r.bottom;
  const sx = right ? 1 : -1;
  const sy = top ? -1 : 1;
  const wob = Math.sin(t * 1.1 + r.top / 140 + (right ? 1 : 0)) * 6;
  const y0 = Cy + sy * (wide ? 150 : 74);
  const ctrl = [
    { x: xAt(y0), y: y0 },
    { x: Cx - sx * 30, y: Cy + sy * 40 + wob * 0.5 },
    { x: Cx - sx * 84 + wob * 0.4, y: Cy + sy * 4 },
    { x: Cx - sx * 78 + wob, y: Cy - sy * 34 },
  ];
  return curlTip(spline(ctrl, 16), right === top ? -1 : 1, 15, 2.0 + 0.45 * Math.sin(t * 1.3 + r.top));
}

const rel = (el, hr) => {
  const r = el.getBoundingClientRect();
  return { left: r.left - hr.left, right: r.right - hr.left, top: r.top - hr.top, bottom: r.bottom - hr.top, w: r.width, h: r.height };
};

// Los dos tentáculos largos de la medusa: nacen bajo su falda (detrás del dibujo), bajan por los costados,
// envuelven las esquinas de los paneles con data-wrap="tr bl …" y terminan enroscados en el fondo del mar.
export function TentacleTrail() {
  const wrap = useRef(null);
  const [box, setBox] = useState(null);
  const [t, setT] = useState(0);

  useLayoutEffect(() => {
    const host = wrap.current?.parentElement;
    if (!host) return;
    const measure = () => {
      const hr = host.getBoundingClientRect();
      const img = host.querySelector(".hero-medusa img");
      const bed = host.querySelector(".seabed");
      if (!img) return;
      const targets = [...host.querySelectorAll("[data-wrap]")].flatMap((el) =>
        el.dataset.wrap.split(" ").map((corner) => ({ corner, r: rel(el, hr) })),
      );
      setBox({
        w: host.clientWidth,
        h: host.scrollHeight,
        img: rel(img.parentElement, hr),
        endY: bed ? rel(bed, hr).top + 70 : host.scrollHeight - 200,
        targets,
      });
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
    const loop = (ms) => {
      if (!document.hidden && ms - last > 60) {
        setT(ms / 1000);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!box) return <div ref={wrap} className="tentacle-trail" />;
  const { w, h, img: I, endY, targets } = box;
  const wide = w >= 900;
  const thick = wide ? 78 : 42;
  const amp = wide ? 44 : 18;
  const edge = wide ? Math.max(64, (w - 1160) / 2 - 30) : 14;
  const xL = edge;
  const xR = w - edge;
  const P = (fx, fy) => ({ x: I.left + fx * I.w, y: I.top + fy * I.h });
  const s = Math.sin(t * 0.8);
  const ctrlL = wide
    ? [P(0.48, 0.6), P(0.34, 0.82), P(0.16, 0.98), { x: I.left - I.w * 0.45, y: I.bottom + 70 + s * 8 }, { x: xL + 70, y: I.bottom + 120 }, { x: xL, y: I.bottom + 230 }, { x: xL, y: I.bottom + 330 }]
    : [P(0.46, 0.6), P(0.25, 0.76), P(0.04, 0.88 + s * 0.01), { x: xL + 2, y: I.bottom + 10 }, { x: xL, y: I.bottom + 120 }];
  const ctrlR = wide
    ? [P(0.52, 0.6), P(0.74, 0.78), P(0.95, 0.9 + s * 0.01), { x: xR, y: I.bottom + 40 }, { x: xR, y: I.bottom + 160 }]
    : [P(0.54, 0.6), P(0.75, 0.76), P(0.96, 0.88 - s * 0.01), { x: xR - 2, y: I.bottom + 10 }, { x: xR, y: I.bottom + 120 }];
  const taper = (base) => (u) => 4 + (base - 4) * Math.pow(1 - u, 0.6);
  const mains = [
    { side: 1, ...makeAxis({ ctrl: ctrlL, endY, x0: xL, t, side: 1, amp }) },
    { side: -1, ...makeAxis({ ctrl: ctrlR, endY: endY - 40, x0: xR, t, side: -1, amp }) },
  ];
  const arms = targets.map(({ corner, r }, i) => {
    const side = corner[1] === "r" ? -1 : 1;
    const m = mains.find((mm) => mm.side === side);
    const armW = wide ? 42 : 30;
    return { key: i, geo: buildTentacle(armPath({ corner, r, xAt: m.xAt, t, wide }), (u) => 2.5 + (armW - 2.5) * Math.pow(1 - u, 0.75), side) };
  });

  return (
    <div ref={wrap} className="tentacle-trail" aria-hidden="true" style={{ height: h }}>
      <svg className="trail-back" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {mains.map((m) => (
          <TentacleShape key={m.side} geo={buildTentacle(m.pts, taper(thick), -m.side)} />
        ))}
      </svg>
      <svg className="trail-front" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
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

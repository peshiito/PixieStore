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
      const hero = host.querySelector(".hero");
      if (!img) return;
      const targets = [...host.querySelectorAll("[data-wrap]")].flatMap((el) =>
        el.dataset.wrap.split(" ").map((corner) => ({ corner, r: rel(el, hr) })),
      );
      setBox({
        w: host.clientWidth,
        h: host.scrollHeight,
        img: rel(img, hr),
        endY: bed ? rel(bed, hr).top + 70 : host.scrollHeight - 200,
        heroBottom: hero ? rel(hero, hr).bottom : 0,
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
  const sc = I.w / 900; // coordenadas del dibujo original (900 px de ancho)
  const M = (x, y) => ({ x: I.left + x * sc, y: I.top + y * sc });
  const amp = wide ? 44 : 18;
  const edge = wide ? Math.max(64, (w - 1160) / 2 - 30) : 14;
  const xL = edge;
  const xR = w - edge;
  const s = Math.sin(t * 0.8);
  const c = Math.cos(t * 0.65);
  const low = wide ? Math.max(M(0, 930).y, box.heroBottom - 40) : M(0, 900).y;
  const ctrlL = wide
    ? [M(452, 612), M(420, 740), M(300, 860 + s * 10), { x: I.left - I.w * 0.38, y: low }, { x: xL + 70, y: low + 50 }, { x: xL, y: low + 160 }, { x: xL, y: low + 260 }]
    : [M(452, 612), M(400, 720), M(200, 800 + s * 10), { x: xL + 4, y: low }, { x: xL, y: low + 110 }];
  const ctrlR = wide
    ? [M(480, 612), M(560, 740), M(760, 860 - s * 10), { x: xR, y: low }, { x: xR, y: low + 120 }]
    : [M(480, 612), M(530, 720), M(720, 800 - s * 10), { x: xR - 4, y: low }, { x: xR, y: low + 110 }];
  const longBase = 120 * sc + (wide ? 6 : 8);
  const taper = (base) => (u) => 4 + (base - 4) * Math.pow(1 - u, 0.6);
  const mains = [
    { side: 1, ...makeAxis({ ctrl: ctrlL, endY, x0: xL, t, side: 1, amp }) },
    { side: -1, ...makeAxis({ ctrl: ctrlR, endY: endY - 40, x0: xR, t, side: -1, amp }) },
  ];

  // Tentáculos cortos que se enroscan alrededor de la medusa (como en el dibujo original).
  const short = (ctrl, base, dir, ph, R = 40) => {
    const pts = spline(
      ctrl.map(([x, y], i) => M(x + (i > 1 ? Math.sin(t * 0.9 + ph + i) * 8 : 0), y + (i > 1 ? Math.cos(t * 0.8 + ph + i) * 6 : 0))),
      14,
    );
    return buildTentacle(curlTip(pts, dir, R * sc + 3, 2.2 + 0.35 * Math.sin(t * 1.1 + ph)), (u) => 3 + (base * sc - 3) * Math.pow(1 - u, 0.75), dir);
  };
  const backs = [
    short([[370, 585], [260, 610], [150, 660], [80, 740], [70, 820]], 112, -1, 0, 46),
    short([[560, 585], [670, 610], [780, 660], [845, 740], [840, 820]], 112, 1, 1.7, 46),
  ];
  const fronts = [
    short([[415, 612], [380, 700], [310, 770], [255, 840]], 100, -1, 2.4),
    short([[515, 612], [555, 700], [625, 770], [675, 840]], 100, 1, 3.1),
  ];
  const P2 = (x, y) => {
    const p = M(x, y);
    return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  };
  // Cinturón (sigue el borde de la piel del dibujo) y falda en campana con el borde de abajo ondulado.
  const beltTop = [[390, 470], [400, 487], [410, 504], [420, 502], [430, 492], [440, 482], [450, 473], [460, 466], [470, 458], [480, 454], [490, 450], [500, 453], [510, 454], [520, 446], [532, 446], [546, 452]];
  const beltBot = beltTop.map(([x, y]) => [x, y + 22]).reverse();
  const belt = `M${[...beltTop, ...beltBot].map(([x, y]) => P2(x, y)).join(" L")}Z`;
  const skirt =
    `M${P2(388, 488)} L${P2(410, 524)} L${P2(440, 502)} L${P2(480, 474)} L${P2(510, 474)} L${P2(548, 470)} ` +
    `C${P2(560, 528)} ${P2(592, 566)} ${P2(628, 604)} ` +
    `Q${P2(590, 644)} ${P2(548, 616)} Q${P2(506, 654)} ${P2(464, 622)} Q${P2(422, 654)} ${P2(382, 616)} Q${P2(340, 644)} ${P2(300, 604)} ` +
    `C${P2(338, 566)} ${P2(372, 530)} ${P2(388, 488)} Z`;
  const fold = `M${P2(430, 540)} Q${P2(418, 580)} ${P2(404, 620)} M${P2(500, 520)} Q${P2(514, 570)} ${P2(530, 620)}`;

  const arms = targets.map(({ corner, r }, i) => {
    const side = corner[1] === "r" ? -1 : 1;
    const m = mains.find((mm) => mm.side === side);
    const armW = wide ? 42 : 30;
    return { key: i, geo: buildTentacle(armPath({ corner, r, xAt: m.xAt, t, wide }), (u) => 2.5 + (armW - 2.5) * Math.pow(1 - u, 0.75), side) };
  });

  return (
    <div ref={wrap} className="tentacle-trail" aria-hidden="true" style={{ height: h }}>
      <svg className="trail-back" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {backs.map((g, i) => (
          <TentacleShape key={`b${i}`} geo={g} />
        ))}
        {mains.map((m) => (
          <TentacleShape key={m.side} geo={buildTentacle(m.pts, taper(longBase), -m.side)} />
        ))}
      </svg>
      <svg className="medusa-front" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {fronts.map((g, i) => (
          <TentacleShape key={`f${i}`} geo={g} />
        ))}
        <path d={skirt} className="skirt" />
        <path d={fold} className="skirt-fold" />
        <path d={belt} className="belt" />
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

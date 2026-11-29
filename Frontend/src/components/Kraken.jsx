import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buildTentacle, curlTip, spline } from "./octopus";
import "./Kraken.css";

// Tentáculos grandes de la medusa que suben por los costados de cada sección y se enroscan.
// Van detrás del contenido: enmarcan la tienda, nunca tapan texto.

function Arm({ geo, w }) {
  return (
    <g>
      <path d={geo.body} className="kr-body" />
      <path d={geo.belly} className="kr-belly" />
      <path d={geo.shine} className="kr-shine" style={{ strokeWidth: Math.max(2, w * 0.11) }} />
      {geo.suckers.map((s, i) => (
        <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(1)})`}>
          <ellipse rx={s.rx} ry={s.ry} className="kr-rim" />
          <ellipse rx={s.rx * 0.5} ry={s.ry * 0.45} className="kr-hole" />
        </g>
      ))}
      <path d={geo.body} className="kr-outline" />
    </g>
  );
}

// Un tentáculo que entra desde abajo por el borde, hace una S y termina en rulo.
function rising({ W, top, h, s, reach, w0, phase, t, amp, lift = 0.16, R }) {
  const edge = s > 0 ? 0 : W;
  const X = (k) => edge + s * k;
  const ctrl = [
    { x: X(-w0 * 0.7), y: top + h * 1.06 },
    { x: X(reach * 0.5), y: top + h * 0.8 },
    { x: X(reach * 0.24), y: top + h * 0.52 },
    { x: X(reach * 0.6), y: top + h * (lift + 0.12) },
    { x: X(reach * 0.98), y: top + h * lift },
  ].map((p, i) => {
    const k = i / 4;
    return {
      x: p.x + s * Math.sin(t * 0.55 + phase + i * 0.9) * amp * k,
      y: p.y + Math.cos(t * 0.45 + phase + i) * amp * 0.5 * k,
    };
  });
  const pts = curlTip(spline(ctrl, 20), -s, R, 2.2 + Math.sin(t * 0.6 + phase) * 0.15);
  const geo = buildTentacle(pts, (u) => w0 * Math.pow(1 - u, 0.75) + 4, s, { gap: 1.1 });
  return geo;
}

export default function Kraken() {
  const ref = useRef(null);
  const [box, setBox] = useState(null);
  const [t, setT] = useState(0);

  useLayoutEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const measure = () => {
      const hr = host.getBoundingClientRect();
      const bands = {};
      host.querySelectorAll("[data-band]").forEach((el) => {
        const r = el.getBoundingClientRect();
        bands[el.dataset.band] = { top: r.top - hr.top, h: r.height };
      });
      setBox({ W: host.clientWidth, H: host.scrollHeight, bands });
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
      if (ms - last > 60) {
        setT(ms / 1000);
        last = ms;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!box) return <div ref={ref} className="kraken" />;
  const { W, H, bands } = box;
  const wide = W >= 900;
  const side = wide ? Math.max(60, (W - 840) / 2) : 0;
  const reach = wide ? Math.min(330, side + 40) : 78;
  const w0 = wide ? 80 : 44;
  const amp = wide ? 16 : 7;
  const R = wide ? 36 : 18;

  const front = [];
  const back = [];
  const add = (list, name, opts) => {
    const b = bands[name];
    if (!b) return;
    [1, -1].forEach((s) => {
      const o = { ...opts, ...(s < 0 ? opts.right : {}) };
      list.push({
        key: `${name}${s}${list.length}`,
        w: o.w0,
        geo: rising({ W, top: b.top + b.h * (o.from ?? 0), h: b.h * (o.span ?? 1), s, t, amp, R: o.R ?? R, reach: o.reach, w0: o.w0, phase: (o.phase ?? 0) + (s > 0 ? 0 : 2.4), lift: o.lift }),
      });
    });
  };

  add(back, "hero", { from: 0.3, span: 0.75, reach: reach * 0.8, w0: w0 * 0.7, phase: 1.1, lift: 0.05, R: R * 0.8 });
  add(front, "hero", { from: 0.45, span: 0.7, reach, w0, phase: 0, lift: 0.1, right: { lift: 0.18 } });
  add(front, "reviews", { from: 0.05, span: 1.05, reach: reach * 0.9, w0: w0 * 0.9, phase: 2, lift: 0.12, right: { lift: 0.22 } });
  add(back, "packs", { from: -0.1, span: 0.8, reach: reach * 0.75, w0: w0 * 0.7, phase: 3.3, lift: 0.08, R: R * 0.8 });
  add(front, "packs", { from: 0.25, span: 0.95, reach, w0, phase: 4.1, lift: 0.14, right: { lift: 0.06 } });

  return (
    <div ref={ref} className="kraken" aria-hidden="true">
      <svg className="kr-layer kr-back" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {back.map((a) => (
          <Arm key={a.key} geo={a.geo} w={a.w} />
        ))}
      </svg>
      <svg className="kr-layer kr-front" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {front.map((a) => (
          <Arm key={a.key} geo={a.geo} w={a.w} />
        ))}
      </svg>
    </div>
  );
}

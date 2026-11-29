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

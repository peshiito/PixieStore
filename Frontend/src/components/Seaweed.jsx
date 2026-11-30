import "./Seaweed.css";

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

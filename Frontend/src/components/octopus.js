// Geometría de tentáculos estilo dibujo animado (como los de la medusa):
// cuerpo que se afina, panza clara del lado de las ventosas, brillo en el lomo y ventosas ovaladas que siguen la curva.
// pts: [{x,y}] a lo largo del eje · width(t): ancho en t∈[0,1] · side: 1 o -1 (lado de la panza).

const f = (n) => n.toFixed(1);

// Curva suave (cuadráticas por los puntos medios) para que el borde no tenga quiebres.
function smooth(P, close = false) {
  if (P.length < 3) return "";
  let d = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 1; i < P.length - 1; i++) {
    const mx = (P[i][0] + P[i + 1][0]) / 2;
    const my = (P[i][1] + P[i + 1][1]) / 2;
    d += `Q${f(P[i][0])} ${f(P[i][1])} ${f(mx)} ${f(my)}`;
  }
  const L = P[P.length - 1];
  d += `L${f(L[0])} ${f(L[1])}`;
  return close ? d + "Z" : d;
}

export function buildTentacle(pts, width, side = 1, { suckers = true, gap = 1.05 } = {}) {
  const n = pts.length;
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = len[n - 1] || 1;
  const L = [];
  const R = [];
  const belly = [];
  const shine = [];
  const cups = [];
  let next = width(0) * 0.9;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x;
    let ty = b.y - a.y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const nx = -ty * side;
    const ny = tx * side;
    const t = len[i] / total;
    const w = width(t) / 2;
    const p = pts[i];
    L.push([p.x + nx * w, p.y + ny * w]);
    R.push([p.x - nx * w, p.y - ny * w]);
    belly.push([p.x + nx * w * 0.12, p.y + ny * w * 0.12]);
    shine.push([p.x - nx * w * 0.55, p.y - ny * w * 0.55]);
    if (suckers && len[i] >= next && t < 0.93) {
      const r = w * 0.36;
      cups.push({ x: p.x + nx * w * 0.55, y: p.y + ny * w * 0.55, rx: r * 1.15, ry: r * 0.8, rot: (Math.atan2(ty, tx) * 180) / Math.PI });
      next += Math.max(6, w * 2 * gap * 0.62);
    }
  }
  const tip = pts[n - 1];
  const body = smooth([...L, [tip.x, tip.y], ...R.slice().reverse()], true);
  const bellyPath = smooth([...belly, [tip.x, tip.y], ...L.slice().reverse()], true);
  const shinePath = smooth(shine.slice(Math.round(n * 0.03), Math.round(n * 0.8)));
  return { body, belly: bellyPath, shine: shinePath, suckers: cups };
}

// Rulo final: espiral que se cierra; `wind` (≈1.6–2.4 vueltas·π) se anima para que la punta se enrosque y se afloje.
export function curlTip(pts, dir, R, wind = 2.1, steps = 40) {
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const base = Math.atan2(last.y - prev.y, last.x - prev.x);
  let x = last.x;
  let y = last.y;
  const arc = R * Math.PI * wind;
  for (let k = 1; k <= steps; k++) {
    const u = k / steps;
    const ang = base + dir * u * Math.PI * wind;
    const step = (arc * (1 - u * 0.8)) / steps;
    x += Math.cos(ang) * step;
    y += Math.sin(ang) * step;
    pts.push({ x, y });
  }
  return pts;
}

// Catmull-Rom por puntos de control.
export function spline(ctrl, per = 16) {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const g = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
      out.push({ x: g(a.x, b.x, c.x, d.x), y: g(a.y, b.y, c.y, d.y) });
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

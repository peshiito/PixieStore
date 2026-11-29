// Geometría de tentáculos de pulpo: cuerpo afinado con volumen, panza clara, brillo y ventosas.
// pts: [{x,y}] a lo largo del eje; w0 → w1 ancho del inicio a la punta; side: 1 o -1 (lado de la panza).

const f = (n) => n.toFixed(1);

const poly = (A, B) => {
  const fw = A.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("");
  const bw = B.slice()
    .reverse()
    .map(([x, y]) => `L${f(x)} ${f(y)}`)
    .join("");
  return fw + bw + "Z";
};

export function buildTentacle(pts, w0, w1, side = 1, suckerEvery = 1.15) {
  const n = pts.length;
  const L = [];
  const R = [];
  const bIn = [];
  const bOut = [];
  const hIn = [];
  const hOut = [];
  const suckers = [];
  let acc = 0;
  let next = w0 * 0.6;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x;
    let ty = b.y - a.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = -ty;
    const ny = tx;
    const t = i / (n - 1);
    const w = (w0 + (w1 - w0) * Math.pow(t, 0.7)) / 2;
    const p = pts[i];
    const at = (k) => [p.x + nx * side * w * k, p.y + ny * side * w * k];
    L.push([p.x + nx * w, p.y + ny * w]);
    R.push([p.x - nx * w, p.y - ny * w]);
    bIn.push(at(0.18));
    bOut.push(at(0.98));
    hIn.push(at(-0.42));
    hOut.push(at(-0.72));
    if (i > 0) acc += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
    if (acc >= next && t < 0.95) {
      const r = Math.max(1.4, w * 0.3);
      const [sx, sy] = at(0.6);
      suckers.push({ x: sx, y: sy, r });
      next += Math.max(7, w * 2 * suckerEvery * 0.62);
    }
  }
  return { body: poly(L, R), belly: poly(bIn, bOut), shine: poly(hIn, hOut), suckers };
}

// Curva vertical ondulante a lo largo de la página, que termina en un rulo.
export function trailPoints({ height, x0, amp, wave, phase, curl = 1, step = 8, curlR = 30 }) {
  const pts = [];
  const tail = height - curlR * 2.6;
  for (let y = 0; y <= tail; y += step) {
    const fade = Math.min(1, y / 200);
    const wobble = Math.sin(y / wave + phase) * amp + Math.sin(y / (wave * 0.43) + phase * 1.7) * amp * 0.35;
    pts.push({ x: x0 + wobble * fade, y });
  }
  const last = pts[pts.length - 1];
  const turns = Math.PI * 2.1;
  for (let k = 1; k <= 40; k++) {
    const a = (k / 40) * turns;
    const r = curlR * (1 - (k / 40) * 0.82);
    pts.push({ x: last.x + curl * (curlR - Math.cos(a) * r), y: last.y + Math.sin(a) * r });
  }
  return pts;
}

// Tentáculo corto que asoma y se enrosca en espiral (para abrazar esquinas de tarjetas).
export function curlPoints({ length = 150, dir = 1, phase = 0, curlR = 30 }) {
  const pts = [];
  for (let s = 0; s <= length; s += 5) {
    pts.push({ x: dir * s, y: Math.sin(s / 34 + phase) * 9 - s * 0.08 });
  }
  const last = pts[pts.length - 1];
  const turns = Math.PI * 2.2;
  for (let k = 1; k <= 44; k++) {
    const a = (k / 44) * turns;
    const r = curlR * (1 - (k / 44) * 0.85);
    pts.push({ x: last.x + dir * Math.sin(a) * r, y: last.y - (curlR - Math.cos(a) * r) });
  }
  return pts;
}

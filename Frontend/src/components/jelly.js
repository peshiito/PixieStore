// Dibuja una medusa (el animal) en un canvas 2D: campana translúcida que late, borde ondulado,
// brazos con volados y tentáculos finos que ondulan. (x, y) = centro del borde de la campana; r = radio.
// Opcional: un diamante que brilla adentro de la campana.

const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function gem(ctx, cx, cy, s, alpha) {
  const P = [
    [-0.5, -0.12],
    [-0.28, -0.38],
    [0.28, -0.38],
    [0.5, -0.12],
    [0, 0.46],
  ];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.95);
  halo.addColorStop(0, `rgba(255,255,255,${0.75 * alpha})`);
  halo.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 0.95, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(0, -0.4, 0, 0.46);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(0.45, `rgba(207,226,236,${alpha})`);
  g.addColorStop(1, `rgba(132,179,206,${alpha})`);
  ctx.beginPath();
  P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 0.035;
  ctx.strokeStyle = `rgba(22,88,123,${0.55 * alpha})`;
  ctx.beginPath();
  ctx.moveTo(-0.5, -0.12);
  ctx.lineTo(0.5, -0.12);
  ctx.moveTo(-0.28, -0.38);
  ctx.lineTo(-0.14, -0.12);
  ctx.lineTo(0, 0.46);
  ctx.lineTo(0.14, -0.12);
  ctx.lineTo(0.28, -0.38);
  ctx.moveTo(-0.5, -0.12);
  ctx.lineTo(0, 0.46);
  ctx.lineTo(0.5, -0.12);
  ctx.stroke();
  ctx.restore();
}

export function drawJelly(ctx, { x, y, r, t, phase = 0, alpha = 1, diamond = false, tentacles = 12, tentLen = 2.6, armLen = 1.5, tilt = 0, glow = 1.75 }) {
  const k = 0.5 + 0.5 * Math.sin(t * 1.5 + phase);
  const c = k * k; // contracción
  const bw = r * (1 - 0.13 * c);
  const bh = r * (0.92 + 0.16 * c);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // tentáculos finos
  const tg = ctx.createLinearGradient(0, 0, 0, r * tentLen * 1.2);
  tg.addColorStop(0, `rgba(207,226,236,${0.6 * alpha})`);
  tg.addColorStop(1, `rgba(207,226,236,0)`);
  ctx.strokeStyle = tg;
  ctx.lineWidth = Math.max(0.6, r * 0.022);
  for (let i = 0; i < tentacles; i++) {
    const u = tentacles === 1 ? 0.5 : i / (tentacles - 1);
    const sx = (-0.92 + u * 1.84) * bw;
    const L = r * tentLen * (0.75 + 0.5 * hash(i + phase));
    ctx.beginPath();
    for (let s = 0; s <= 1.0001; s += 1 / 18) {
      const px = sx * (1 - s * 0.25) + Math.sin(t * 1.7 + phase + i * 0.8 - s * 5.5) * r * 0.22 * s;
      const py = r * 0.06 + s * L * (1 - 0.12 * c);
      s ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }

  // brazos con volados
  for (let a = 0; a < 4; a++) {
    const ox = (a - 1.5) * bw * 0.2;
    const L = r * armLen * (0.85 + 0.3 * hash(a + 9 + phase));
    const left = [];
    const right = [];
    for (let s = 0; s <= 1.0001; s += 1 / 20) {
      const cx = ox * (1 - s * 0.4) + Math.sin(t * 1.2 + phase + a * 1.4 - s * 4) * r * 0.16 * s;
      const cy = r * 0.02 + s * L;
      const w = r * 0.13 * (1 - s * 0.75) * (1 + 0.35 * Math.sin(s * 16 + t * 2.2 + a));
      left.push([cx - w, cy]);
      right.push([cx + w, cy]);
    }
    const ag = ctx.createLinearGradient(0, 0, 0, L);
    ag.addColorStop(0, `rgba(207,226,236,${0.62 * alpha})`);
    ag.addColorStop(1, `rgba(132,179,206,${0.05 * alpha})`);
    ctx.beginPath();
    left.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    ctx.fillStyle = ag;
    ctx.fill();
  }

  // campana
  const bell = () => {
    ctx.beginPath();
    ctx.moveTo(-bw, 0);
    ctx.bezierCurveTo(-bw * 1.02, -bh * 1.32, bw * 1.02, -bh * 1.32, bw, 0);
    const n = 9;
    for (let j = 0; j < n; j++) {
      const x0 = bw - (j / n) * 2 * bw;
      const x1 = bw - ((j + 1) / n) * 2 * bw;
      ctx.quadraticCurveTo((x0 + x1) / 2, r * (0.13 + 0.03 * Math.sin(t * 3 + j + phase)), x1, 0);
    }
    ctx.closePath();
  };
  const bg = ctx.createRadialGradient(-bw * 0.25, -bh * 0.75, 0, 0, -bh * 0.3, r * 1.35);
  bg.addColorStop(0, `rgba(255,255,255,${0.85 * alpha})`);
  bg.addColorStop(0.32, `rgba(207,226,236,${0.7 * alpha})`);
  bg.addColorStop(0.72, `rgba(132,179,206,${0.5 * alpha})`);
  bg.addColorStop(1, `rgba(22,88,123,${0.35 * alpha})`);
  // halo de luz (degradado, mucho más barato que shadowBlur); `glow` = radio en múltiplos de r
  const gR = r * glow;
  const halo = ctx.createRadialGradient(0, -bh * 0.45, r * 0.3, 0, -bh * 0.45, gR);
  halo.addColorStop(0, `rgba(169,203,223,${0.42 * alpha})`);
  halo.addColorStop(1, "rgba(169,203,223,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(-gR, -bh * 0.45 - gR, gR * 2, gR * 2);
  bell();
  ctx.fillStyle = bg;
  ctx.fill();

  // pliegues internos (las "flores" de la medusa)
  ctx.strokeStyle = `rgba(245,238,221,${0.5 * alpha})`;
  ctx.lineWidth = Math.max(0.8, r * 0.03);
  for (let p = 0; p < 4; p++) {
    const ang = (p / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.ellipse(Math.cos(ang) * bw * 0.22, -bh * 0.42 + Math.sin(ang) * bh * 0.12, r * 0.13, r * 0.07, ang, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (diamond) {
    gem(ctx, 0, -bh * 0.5, r * 0.62, alpha);
    // velo de la campana por encima, para que se vea "adentro"
    bell();
    ctx.fillStyle = `rgba(169,203,223,${0.16 * alpha})`;
    ctx.fill();
  }

  // brillo y borde
  ctx.fillStyle = `rgba(255,255,255,${0.55 * alpha})`;
  ctx.beginPath();
  ctx.ellipse(-bw * 0.38, -bh * 0.78, bw * 0.24, bh * 0.1, -0.55, 0, Math.PI * 2);
  ctx.fill();
  bell();
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * alpha})`;
  ctx.lineWidth = Math.max(0.8, r * 0.025);
  ctx.stroke();

  ctx.restore();
}

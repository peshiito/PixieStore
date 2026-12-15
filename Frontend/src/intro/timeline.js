// Línea de tiempo de la intro (≈3 s) con la Web Animations API: arranca enseguida (sin bajar
// ninguna librería), corre en el compositor (solo transform, opacity y clip-path) y se puede
// frenar o acelerar con playbackRate.

const OUT = "cubic-bezier(0.22, 1, 0.36, 1)"; // salida fuerte: entradas
const POP = "cubic-bezier(0.34, 1.56, 0.64, 1)"; // con un rebote corto
const SWAY = "cubic-bezier(0.45, 0, 0.55, 1)"; // ida y vuelta (sacudida)
const IRIS = "cubic-bezier(0.65, 0, 0.35, 1)";

// [selector, keyframes, inicio ms, duración ms, curva]
const STEPS = [
  [".pxi-dots", { opacity: [0, 1], transform: ["scale(0.92)", "scale(1)"] }, 0, 700, OUT],
  [".pxi-glow", { opacity: [0, 1], transform: ["scale(0.4)", "scale(1)"] }, 60, 700, OUT],
  // destello en el medio: de ahí nacen las dos palabras
  [".pxi-flash", { opacity: [0, 1, 0], transform: ["scale(0.2)", "scale(1)", "scale(1.6)"] }, 80, 480, OUT],
  [
    ".pxi-pixie",
    {
      clipPath: ["inset(-20% 0 -20% 100%)", "inset(-20% 0 -20% 0%)", "inset(-20% 0 -20% 0%)"],
      transform: ["translateX(22%) scaleX(0.9)", "translateX(-1.5%) scaleX(1.03)", "translateX(0) scaleX(1)"],
      offset: [0, 0.68, 1],
    },
    160,
    720,
    OUT,
  ],
  [
    ".pxi-shop",
    {
      clipPath: ["inset(-20% 100% -20% 0)", "inset(-20% 0% -20% 0)", "inset(-20% 0% -20% 0)"],
      transform: ["translateX(-24%) scaleX(0.9)", "translateX(1.5%) scaleX(1.03)", "translateX(0) scaleX(1)"],
      offset: [0, 0.68, 1],
    },
    190,
    720,
    OUT,
  ],
  [".pxi-star-1", { transform: ["scale(1) rotate(0)", "scale(1.35) rotate(-18deg)", "scale(0.96) rotate(5deg)", "scale(1) rotate(0)"] }, 820, 560, OUT],
  [".pxi-star-2", { transform: ["scale(1) rotate(0)", "scale(1.35) rotate(18deg)", "scale(0.96) rotate(-5deg)", "scale(1) rotate(0)"] }, 900, 560, OUT],
  [".pxi-recargas", { opacity: [0, 1, 1], transform: ["translateY(38%)", "translateY(-5%)", "translateY(0)"], offset: [0, 0.55, 1] }, 860, 600, OUT],
  // la chibi se asoma desde atrás de las letras
  [".pxi-chibi-rise", { transform: ["translateY(96%)", "translateY(-4%)", "translateY(0)"], offset: [0, 0.72, 1] }, 1060, 640, OUT],
  // berrinche: se infla (puchero) y sacude la cabeza "¡hmph!"
  [
    ".pxi-chibi-puff",
    { transform: ["scale(1, 1)", "scale(1.05, 0.95)", "scale(0.98, 1.03)", "scale(1, 1)"], offset: [0, 0.35, 0.7, 1] },
    1700,
    380,
    SWAY,
  ],
  [
    ".pxi-chibi",
    {
      transform: [
        "rotate(0) translateX(0)",
        "rotate(-4.5deg) translateX(-1.2%)",
        "rotate(4deg) translateX(1.2%)",
        "rotate(-3deg) translateX(-0.8%)",
        "rotate(1.5deg) translateX(0.3%)",
        "rotate(0) translateX(0)",
      ],
    },
    1880,
    560,
    SWAY,
  ],
  [".pxi-vein", { opacity: [0, 1, 1], transform: ["scale(0.3) rotate(-30deg)", "scale(1.25) rotate(6deg)", "scale(1) rotate(0)"], offset: [0, 0.5, 1] }, 1860, 360, POP],
  [".pxi-vein", { transform: ["scale(1)", "scale(1.18)", "scale(1)"], composite: "add" }, 2380, 260, SWAY],
  [".pxi-huff", { opacity: [0, 1, 0], transform: ["translateX(18%)", "translateX(0)", "translateX(-14%)"] }, 1900, 520, OUT],
];

const sparkSteps = (els) =>
  els.map((el, i) => [
    el,
    { opacity: [0, 1, 1], transform: ["scale(0.2) rotate(-60deg)", "scale(1.15) rotate(6deg)", "scale(1) rotate(0)"], offset: [0, 0.6, 1] },
    1120 + i * 90,
    480,
    OUT,
  ]);

const EXIT_AT = 2700;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function playIntro(root, { rate = 1, onDone }) {
  const anims = [];
  let finished = false;
  const run = (target, kf, delay, duration, easing) => {
    const els = typeof target === "string" ? root.querySelectorAll(target) : [target];
    const { composite, ...frames } = kf;
    els.forEach((el) => {
      const a = el.animate(frames, { delay, duration, easing, fill: composite ? "none" : "both", composite: composite ?? "replace" });
      a.playbackRate = rate;
      anims.push(a);
    });
  };
  const end = () => {
    if (finished) return;
    finished = true;
    onDone?.();
  };
  const exit = (delay, fast) => {
    const stage = root.querySelector(".pxi-stage");
    const s = stage.animate({ opacity: [1, 0], transform: ["scale(1)", "scale(1.06)"] }, { delay, duration: fast ? 180 : 320, easing: "ease-in", fill: "forwards" });
    // telón que se abre en círculo desde el medio (con fundido por si el navegador no anima --hole)
    const o = root.animate(
      { "--hole": ["0%", "150%"], opacity: [1, 1, 0], offset: [0, 0.7, 1] },
      { delay: delay + (fast ? 0 : 120), duration: fast ? 260 : 560, easing: IRIS, fill: "forwards" },
    );
    s.playbackRate = o.playbackRate = rate;
    anims.push(s, o);
    o.finished.then(end, () => {});
  };

  if (reduced()) {
    run(".pxi-stage", { opacity: [0, 1] }, 0, 400, "ease-out");
    exit(1300);
  } else {
    root.classList.add("is-playing");
    [...STEPS, ...sparkSteps([...root.querySelectorAll(".pxi-spark")])].forEach((s) => run(...s));
    exit(EXIT_AT);
  }

  return {
    skip() {
      if (finished) return;
      anims.forEach((a) => a.cancel());
      anims.length = 0;
      exit(0, true);
    },
    cancel() {
      finished = true;
      anims.forEach((a) => a.cancel());
    },
  };
}

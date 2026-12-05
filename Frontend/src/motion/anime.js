import { reducedMotion } from "./ease";

// anime.js se carga recién cuando hace falta (no está en la primera carga de la tienda).
let lib;
const load = () =>
  (lib ??= Promise.all([import("animejs/animation"), import("animejs/timeline"), import("animejs/svg"), import("animejs/utils")]).then(
    ([a, t, s, u]) => ({ animate: a.animate, createTimeline: t.createTimeline, svg: s.svg ?? s, stagger: u.stagger, utils: u.utils ?? u }),
  ));

/** Entrada escalonada de una lista (pasos del pedido, texto del agradecimiento). */
export async function staggerIn(targets, { y = 10, delay = 0, step = 70 } = {}) {
  if (!targets?.length || reducedMotion()) return;
  const { animate, stagger } = await load();
  animate(targets, { opacity: [0, 1], translateY: [y, 0], duration: 420, delay: stagger(step, { start: delay }), ease: "out(3)" });
}

/** Un paso que se acaba de completar: el tilde se dibuja y el círculo hace un "pop" chico. */
export async function markDone(step) {
  if (!step || reducedMotion()) return;
  const { animate, svg } = await load();
  const paths = step.querySelectorAll(".step-dot path");
  if (paths.length) animate(svg.createDrawable(paths), { draw: ["0 0", "0 1"], duration: 460, ease: "outExpo" });
  animate(step.querySelector(".step-dot"), { scale: [0.86, 1], duration: 520, ease: "outBack(1.8)" });
}

/**
 * Festejo de "Pedido entregado" (una vez, ~1,2 s): el tilde de la pastilla se dibuja, saltan
 * diamantes desde la pastilla y el texto aparece escalonado.
 */
export async function celebrate(root) {
  if (!root || reducedMotion()) return;
  const { createTimeline, svg, stagger, utils } = await load();
  const badge = root.querySelector(".art-badge");
  const gems = [...root.querySelectorAll(".burst-gem")];
  const tl = createTimeline({ defaults: { ease: "out(3)" } });
  tl.add(badge, { scale: [0.9, 1], opacity: [0, 1], duration: 380 }, 120)
    .add(svg.createDrawable(badge.querySelectorAll("path")), { draw: ["0 0", "0 1"], duration: 420, ease: "outExpo" }, 260)
    .add(
      gems,
      {
        opacity: [{ to: 1, duration: 120 }, { to: 0, duration: 380, delay: 420 }],
        translateX: () => [0, utils.random(-140, 140)],
        translateY: () => [0, utils.random(-190, -70)],
        rotate: () => [0, utils.random(-160, 160)],
        scale: () => [0.6, utils.random(0.9, 1.25, 2)],
        duration: 900,
        ease: "outExpo",
        delay: stagger(30),
      },
      300,
    )
    .add(root.querySelectorAll(".delivered-copy > *"), { opacity: [0, 1], translateY: [12, 0], duration: 460, delay: stagger(80) }, 200);
}

/** Cuenta desde 0 hasta el valor (para números grandes la primera vez que se ven). */
export async function countUp(el, to, format = (n) => String(Math.round(n))) {
  if (!el) return;
  if (reducedMotion()) return void (el.textContent = format(to));
  const { animate } = await load();
  const o = { v: 0 };
  animate(o, { v: to, duration: 650, ease: "outExpo", onUpdate: () => (el.textContent = format(o.v)) });
}

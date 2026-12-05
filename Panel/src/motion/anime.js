import { reducedMotion } from "./ease";

// anime.js se carga aparte (solo los módulos que se usan).
let lib;
const load = () =>
  (lib ??= Promise.all([import("animejs/animation"), import("animejs/utils")]).then(([a, u]) => ({ animate: a.animate, stagger: u.stagger })));

/** Para bajarlo de antemano (en un momento libre) y que el primer conteo no espere. */
export const preloadAnime = () => load();

/** Barras que crecen desde la base, escalonadas (semana, horas). */
export async function growBars(targets) {
  if (!targets?.length || reducedMotion()) return;
  const { animate, stagger } = await load();
  animate(targets, { scaleY: [0.05, 1], opacity: [0.3, 1], duration: 520, delay: stagger(28), ease: "outExpo" });
}

/** Cuenta desde 0 hasta el valor. `fmt` arma el texto en cada cuadro. */
export async function countUp(el, to, fmt) {
  if (!el || !to || reducedMotion()) return;
  const { animate } = await load();
  const o = { v: 0 };
  animate(o, { v: to, duration: 650, ease: "outExpo", onUpdate: () => (el.textContent = fmt(o.v)), onComplete: () => (el.textContent = fmt(to)) });
}

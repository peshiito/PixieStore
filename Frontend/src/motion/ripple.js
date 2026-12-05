import { reducedMotion } from "./ease";

/**
 * Onda al tocar los botones `.btn` (portado de "Ripple Button" de Animate UI). Un solo listener para
 * toda la página: crea un círculo donde se tocó, crece y se desvanece (solo transform/opacity).
 */
export function installRipple(selector = ".btn") {
  const onDown = (e) => {
    const btn = e.target.closest?.(selector);
    if (!btn || btn.disabled || reducedMotion()) return;
    const r = btn.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    btn.appendChild(dot);
    dot
      .animate(
        [
          { transform: "scale(0.15)", opacity: 0.35 },
          { transform: "scale(1)", opacity: 0 },
        ],
        { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
      )
      .finished.finally(() => dot.remove());
  };
  document.addEventListener("pointerdown", onDown, { passive: true });
  return () => document.removeEventListener("pointerdown", onDown);
}

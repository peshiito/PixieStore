// Curvas y tiempos compartidos (Motion, React Spring y anime.js usan los mismos).
export const EASE_OUT = [0.23, 1, 0.32, 1]; // ease-out fuerte para lo que entra
export const EASE_OUT_CSS = "cubic-bezier(0.23, 1, 0.32, 1)";
export const DUR = { exit: 0.15, enter: 0.22, ui: 0.2 };
/** Spring sin rebote para paneles (React Spring). */
export const SHEET_SPRING = { tension: 380, friction: 36 };
/** Spring corto para highlights que se deslizan (Motion). */
export const SLIDE = { type: "spring", duration: 0.32, bounce: 0.12 };

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

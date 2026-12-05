import { EASE_OUT } from "./ease";

/** Tarjeta de una lista: entra subiendo apenas y, al resolverse, sale hacia la izquierda; las demás se acomodan. */
export const ITEM = {
  layout: "position",
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } },
  exit: { opacity: 0, x: -32, transition: { duration: 0.18, ease: EASE_OUT } },
  transition: { layout: { duration: 0.24, ease: EASE_OUT } },
};

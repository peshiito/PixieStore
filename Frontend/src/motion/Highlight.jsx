import { m } from "motion/react";
import { SLIDE } from "./ease";

/**
 * Fondo que se desliza hasta el elemento activo (portado de "Motion Highlight" de Animate UI).
 * Se pone ADENTRO del elemento activo; todos los de un mismo grupo comparten `id`.
 */
export default function Highlight({ id, className = "hl" }) {
  return <m.span layoutId={id} className={className} transition={SLIDE} aria-hidden="true" />;
}

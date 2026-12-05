import { m } from "motion/react";
import { EASE_OUT } from "./ease";

/**
 * Casilla con el tilde que se dibuja (portada del Checkbox de Animate UI). Por debajo sigue siendo un
 * <input type="checkbox"> real: teclado, lector de pantalla y formularios funcionan igual.
 */
export default function Checkbox({ checked, ...rest }) {
  return (
    <span className="adm-check">
      <input type="checkbox" checked={checked} {...rest} />
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <m.path
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        />
      </svg>
    </span>
  );
}

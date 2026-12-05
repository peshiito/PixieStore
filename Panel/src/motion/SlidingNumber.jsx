import { AnimatePresence, m } from "motion/react";
import { EASE_OUT } from "./ease";

/**
 * Número cuyos dígitos ruedan al cambiar (portado de "Sliding Number" de Animate UI).
 * `format` arma el texto ("$ 12.000"); solo ruedan los dígitos que cambian.
 */
export default function SlidingNumber({ value, format = String, className = "" }) {
  const text = format(value);
  const chars = [...text];
  return (
    <span className={`sn ${className}`} aria-label={text}>
      {chars.map((ch, i) => {
        const pos = chars.length - i; // se cuenta desde la derecha para que las unidades no se muevan
        return /\d/.test(ch) ? (
          <span key={`d${pos}`} className="sn-slot" aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={ch}
                className="sn-digit"
                initial={{ y: "70%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-70%", opacity: 0 }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
              >
                {ch}
              </m.span>
            </AnimatePresence>
          </span>
        ) : (
          <span key={`c${pos}`} aria-hidden="true">
            {ch}
          </span>
        );
      })}
    </span>
  );
}

import { AnimatePresence, m } from "motion/react";
import { DUR, EASE_OUT } from "./ease";

/**
 * Cambio de página: lo que sale se desvanece rápido y lo nuevo entra subiendo apenas.
 * Más sobrio que la tienda: el panel se usa muchas veces por día.
 */
export default function PageTransition({ pageKey, lift = 6, onExitComplete, children }) {
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={onExitComplete}>
      <m.div
        key={pageKey}
        className="page"
        initial={{ opacity: 0, y: lift }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
        exit={{ opacity: 0, transition: { duration: DUR.exit, ease: EASE_OUT } }}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}

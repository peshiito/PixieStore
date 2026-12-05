import { AnimatePresence, m } from "motion/react";
import { DUR, EASE_OUT } from "./ease";

/**
 * Cambio de página: lo que sale se desvanece rápido y lo nuevo entra subiendo apenas.
 * `lift` = 0 en páginas con capas fijas (canvas de medusas/burbujas): un transform las correría.
 */
export default function PageTransition({ pageKey, lift = 8, onExitComplete, children }) {
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={onExitComplete}>
      <m.div
        key={pageKey}
        className="page"
        initial={{ opacity: 0, y: lift }}
        animate={{ opacity: 1, y: 0, transition: { duration: DUR.enter, ease: EASE_OUT } }}
        exit={{ opacity: 0, transition: { duration: DUR.exit, ease: EASE_OUT } }}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}

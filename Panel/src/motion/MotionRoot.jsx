import { LazyMotion, MotionConfig } from "motion/react";

const loadFeatures = () => import("./features.js").then((r) => r.default);

/** Motion liviano (LazyMotion + `m`) y respetando "reducir movimiento" del sistema. */
export default function MotionRoot({ children }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

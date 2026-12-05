import { useCallback, useEffect, useRef, useState } from "react";
import { useSpring } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import { SHEET_SPRING, reducedMotion } from "./ease";

const isPhone = () => window.matchMedia("(max-width: 899px)").matches;

/**
 * Hoja que entra y sale con un spring (React Spring) y que en el celular se arrastra hacia abajo para
 * cerrarla (use-gesture): cierra si baja más de un tercio o con un movimiento rápido, si no vuelve.
 * En la compu es un panel que entra desde la derecha. `bind` va en la manija/encabezado.
 */
export default function useDragSheet(onClosed) {
  const [phone] = useState(isPhone);
  const [size] = useState(() => phone ? window.innerHeight : 480);
  const closing = useRef(false);
  const [style, api] = useSpring(() => ({ t: size, config: SHEET_SPRING }));

  useEffect(() => {
    api.start({ t: 0, immediate: reducedMotion() });
  }, [api]);

  const close = useCallback(
    (velocity = 0) => {
      if (closing.current) return;
      closing.current = true;
      api.start({ t: size, immediate: reducedMotion(), config: { ...SHEET_SPRING, velocity }, onRest: onClosed });
    },
    [api, onClosed, size],
  );

  const bind = useDrag(
    ({ last, movement: [, my], velocity: [, vy], direction: [, dy], event }) => {
      if (!phone || closing.current) return;
      if (event?.target?.closest?.("button, input, a, label")) return;
      if (!last) return api.start({ t: Math.max(0, my), immediate: true });
      if (my > size / 3 || (vy > 0.5 && dy > 0)) return close(vy);
      api.start({ t: 0, immediate: false });
    },
    { axis: "y", filterTaps: true, rubberband: true, bounds: { top: 0 }, pointer: { touch: true } },
  );

  const sheetStyle = {
    transform: style.t.to((v) => (phone ? `translate3d(0, ${v}px, 0)` : `translate3d(${v}px, 0, 0)`)),
  };
  const scrimStyle = { opacity: style.t.to((v) => 1 - Math.min(1, v / size)) };
  return { bind, sheetStyle, scrimStyle, close };
}

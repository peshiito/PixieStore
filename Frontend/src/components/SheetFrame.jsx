import { useEffect } from "react";
import { animated } from "@react-spring/web";
import useDragSheet from "../motion/useDragSheet";

/** Marco del carrito: fondo + hoja con spring de entrada/salida y arrastre para cerrar (React Spring). */
export default function SheetFrame({ sheetRef, closeRef, onClosed, children }) {
  const { bind, sheetStyle, scrimStyle, close } = useDragSheet(onClosed);
  useEffect(() => {
    closeRef.current = close;
    return () => (closeRef.current = null);
  }, [close, closeRef]);
  return (
    <div className="sheet-layer" role="presentation">
      <animated.button className="sheet-scrim" aria-label="Cerrar carrito" onClick={() => close()} style={scrimStyle} />
      <animated.div className="sheet" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1} ref={sheetRef} style={sheetStyle}>
        {children({ close, bind })}
      </animated.div>
    </div>
  );
}

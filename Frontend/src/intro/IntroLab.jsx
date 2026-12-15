import { useState } from "react";
import { createPortal } from "react-dom";
import Home from "../pages/Home";
import PixieIntro from "./PixieIntro";

// /intro (solo desarrollo y demo): la intro sobre la tienda, con repetir y cámara lenta para
// corregirla. `?v=0.25` arranca en cámara lenta.
const SPEEDS = [0.25, 0.5, 1];
const bar = {
  position: "fixed",
  left: "50%",
  top: 12,
  translate: "-50% 0",
  zIndex: 1001,
  display: "flex",
  gap: 6,
  padding: 6,
  borderRadius: 999,
  background: "#16587b",
  font: "700 13px/1 Nunito, system-ui",
};
const btn = (on) => ({
  padding: "8px 12px",
  borderRadius: 999,
  border: 0,
  cursor: "pointer",
  background: on ? "#f5eedd" : "transparent",
  color: on ? "#16587b" : "#f5eedd",
  font: "inherit",
});

export default function IntroLab() {
  const [rate, setRate] = useState(() => Number(new URLSearchParams(location.search).get("v")) || 1);
  const [run, setRun] = useState(1);
  const [showing, setShowing] = useState(true);
  const replay = (r = rate) => {
    setRate(r);
    setShowing(true);
    setRun((n) => n + 1);
  };
  return (
    <>
      <Home />
      {showing && <PixieIntro key={`${run}-${rate}`} rate={rate} onDone={() => setShowing(false)} />}
      {createPortal(
        <div style={bar} onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" style={btn(false)} onClick={() => replay()}>
            ↻ Repetir
          </button>
          {SPEEDS.map((s) => (
            <button key={s} type="button" style={btn(s === rate)} onClick={() => replay(s)}>
              {s}×
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}

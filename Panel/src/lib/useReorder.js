import { useRef, useState } from "react";

const move = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

/**
 * Reordenar una lista arrastrando desde una manija (mouse o dedo) o con flechas. Mientras se arrastra,
 * la fila se mueve a la posición de la fila que está bajo el puntero (`[data-reorder-id]`). Al soltar
 * (o al tocar una flecha) llama a `onCommit(ids)`; si falla, vuelve al orden anterior.
 */
export function useReorder(ids, onCommit) {
  const [local, setLocal] = useState(null);
  const [dragging, setDragging] = useState(null);
  const start = useRef(null);
  const order = local ?? ids;

  const commit = async (next, before) => {
    if (next.join() === before.join()) return;
    setLocal(next);
    try {
      await onCommit(next);
    } catch {
      setLocal(before);
    }
  };

  const handle = (id) => ({
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = order;
      setLocal(order);
      setDragging(id);
    },
    onPointerMove: (e) => {
      if (dragging !== id) return;
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-reorder-id]");
      const target = over?.getAttribute("data-reorder-id");
      if (!target || target === id) return;
      setLocal((l) => move(l, l.indexOf(id), l.indexOf(target)));
    },
    onPointerUp: () => {
      if (dragging !== id) return;
      setDragging(null);
      commit(local, start.current);
    },
    onPointerCancel: () => {
      setDragging(null);
      setLocal(start.current);
    },
  });

  /** dir = -1 sube, +1 baja. */
  const step = (id, dir) => {
    const i = order.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    commit(move(order, i, j), order);
  };

  return { order, dragging, handle, step };
}

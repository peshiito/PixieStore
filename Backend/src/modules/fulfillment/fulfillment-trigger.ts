type Listener = (code: string) => void;
const listeners: Listener[] = [];

/** Avisa que un pedido quedó pagado. La entrega (fake o JADH) se engancha acá. */
export function emitOrderPaid(code: string): void {
  for (const listener of listeners) listener(code);
}

export function onOrderPaid(listener: Listener): () => void {
  listeners.push(listener);
  return () => listeners.splice(listeners.indexOf(listener), 1);
}

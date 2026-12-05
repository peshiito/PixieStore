import { useEffect, useState } from "react";

/** Estado público de la tienda (abierta / mantenimiento). Se revisa cada minuto. */
export function useStoreStatus() {
  const [on, setOn] = useState(null);
  useEffect(() => {
    const tick = () =>
      fetch("/api/store/status")
        .then((r) => r.json())
        .then((j) => setOn(Boolean(j?.data?.maintenance?.on)))
        .catch(() => {});
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);
  return on;
}

/** Pastilla "Tienda abierta" / "En mantenimiento". */
export default function StoreStatus() {
  const maintenance = useStoreStatus();
  if (maintenance === null) return null;
  return (
    <span className={`adm-store-pill ${maintenance ? "is-off" : ""}`} role="status">
      <i aria-hidden="true" />
      {maintenance ? "En mantenimiento" : "Tienda abierta"}
    </span>
  );
}

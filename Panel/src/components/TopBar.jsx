import StoreStatus from "./StoreStatus";

/** Celular: barra de arriba con el logo y el estado de la tienda (en la compu no se ve). */
export default function TopBar() {
  return (
    <header className="adm-topbar">
      <span className="adm-topbar-brand">
        <img src="/logo-pixie-eze-sm.webp" alt="" width="36" height="26" />
        Pixie y Eze
      </span>
      <StoreStatus />
    </header>
  );
}

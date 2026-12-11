import { Link, NavLink, useLocation } from "react-router-dom";
import Icon from "../components/Icon";

export const TABS = [
  ["/revendedores/inicio", "gem", "Inicio", "Inicio"],
  ["/revendedores/pedidos", "package", "Mis pedidos", "Pedidos"],
  ["/revendedores/movimientos", "card", "Movimientos", "Saldo"],
  ["/revendedores/cuenta", "user", "Mi cuenta", "Cuenta"],
];

/** Pestañas: arriba en PC y como barra fija abajo en el celular. */
export function TopNav() {
  return (
    <nav className="rs-nav" aria-label="Secciones">
      {TABS.map(([to, , label]) => (
        <NavLink key={to} to={to}>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function BottomTabs() {
  const { pathname } = useLocation();
  const tab = ([to, icon, , short]) => (
    <NavLink key={to} to={to}>
      <Icon name={icon} size={20} />
      <span>{short}</span>
    </NavLink>
  );
  return (
    <nav className="rs-tabs" aria-label="Secciones">
      {TABS.slice(0, 2).map(tab)}
      <Link to={{ pathname, search: "?comprar=1" }} className="rs-fab" aria-label="Nueva compra">
        <span className="rs-fab-btn">
          <Icon name="plus" size={26} stroke={2.6} />
        </span>
        <span>Comprar</span>
      </Link>
      {TABS.slice(2).map(tab)}
    </nav>
  );
}

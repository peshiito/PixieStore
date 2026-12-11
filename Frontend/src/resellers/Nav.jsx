import { NavLink } from "react-router-dom";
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
  return (
    <nav className="rs-tabs" aria-label="Secciones">
      {TABS.map(([to, icon, , short]) => (
        <NavLink key={to} to={to}>
          <Icon name={icon} size={20} />
          <span>{short}</span>
        </NavLink>
      ))}
    </nav>
  );
}

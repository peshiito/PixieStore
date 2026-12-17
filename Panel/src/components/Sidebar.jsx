import { NavLink } from "react-router-dom";
import Icon from "./Icon";
import MobileMore from "./MobileMore";
import NavGroup from "./NavGroup";
import { adminApi } from "../adminApi";
import { notify } from "../lib/notify";
import Highlight from "../motion/Highlight";
import SlidingNumber from "../motion/SlidingNumber";
import usePhone from "../motion/usePhone";

// Secciones del panel: cada una se muestra solo si el usuario tiene el permiso. `main`: va fija en
// la barra de abajo del celular (el resto entra en "Más").
export const NAV = [
  { to: "/", label: "Inicio", icon: "home", end: true, main: true },
  { to: "/sin-entregar", label: "Sin entregar", icon: "clock", perm: "orders.view", main: true, count: true },
  { to: "/pedidos", label: "Pedidos", icon: "receipt", perm: "orders.view", main: true },
  { to: "/finanzas", label: "Finanzas", icon: "chart", perm: ["finance.view", "metrics.view"], main: true },
  { to: "/tienda", label: "Tienda", icon: "store", perm: "store.manage" },
  { to: "/paquetes", label: "Paquetes", icon: "gem", perm: "packages.edit" },
  { to: "/resenas", label: "Reseñas", icon: "star", perm: "reviews.manage" },
  { to: "/arrepentimientos", label: "Arrepentimientos", icon: "undo", perm: "revocations.manage" },
  {
    group: true,
    key: "rev",
    base: "/revendedores",
    label: "Revendedores",
    icon: "bag",
    perm: "resellers.view",
    children: [
      { to: "/revendedores", label: "Resumen y control", end: true },
      { to: "/revendedores/cuentas", label: "Cuentas" },
      { to: "/revendedores/cargas", label: "Cargas por Binance", perm: "resellers.balance" },
      { to: "/revendedores/precios", label: "Productos y precios", perm: "packages.edit" },
      { to: "/revendedores/pedidos", label: "Pedidos", perm: "orders.view" },
    ],
  },
  { to: "/equipo", label: "Equipo", icon: "users", owner: true },
];

const initial = (name) => (name || "?").trim().charAt(0).toUpperCase();

/** Barra lateral (compu) y barra de abajo (celular). Una sola, igual en todas las pantallas. */
export default function Sidebar({ me, pending }) {
  const can = (n) => (n.owner ? me.role === "OWNER" : !n.perm || [n.perm].flat().some((p) => me.permissions.includes(p)));
  const items = NAV.filter(can).map((n) => (n.group ? { ...n, children: n.children.filter(can) } : n));
  // En el celular el grupo entra en "Más" como una sección con título.
  const more = items.filter((n) => !n.main).flatMap((n) => (n.group ? n.children.map((c) => ({ ...c, icon: n.icon, section: n.label })) : [n]));
  // Un solo fondo deslizante por pantalla: en el celular las secciones de "Más" no lo llevan (lo lleva "Más").
  const phone = usePhone();
  const logout = async () => {
    await adminApi("/auth/logout", { method: "POST", body: {} }).catch(() => undefined);
    notify.info("Sesión cerrada");
    me.logout();
  };
  return (
    <nav className="adm-nav" aria-label="Panel">
      <div className="adm-brand">
        <img src="/logo-pixie-eze-sm.webp" alt="" width="40" height="29" />
        <span>Pixie y Eze</span>
      </div>
      {items.map((n) =>
        n.group ? (
          <NavGroup key={n.key} group={n} phone={phone} />
        ) : (
        <NavLink key={n.to} to={n.to} end={n.end} className={`adm-navlink ${n.main ? "" : "is-more"}`}>
          {({ isActive }) => (
            <>
              {isActive && (n.main || !phone) && <Highlight id="adm-nav-hl" className="adm-nav-hl" />}
              <Icon name={n.icon} size={18} />
              <span>{n.label}</span>
              {n.count && pending > 0 && (
                <em className="adm-navcount" aria-label={`${pending} sin entregar`}>
                  <SlidingNumber value={pending} />
                </em>
              )}
            </>
          )}
        </NavLink>
        ),
      )}
      <MobileMore phone={phone} items={[...more, { to: "/cuenta", label: "Tu cuenta", icon: "user" }]} onLogout={logout} />
      <div className="adm-who">
        <p className="adm-person">
          <span className="adm-avatar" aria-hidden="true">{initial(me.name)}</span>
          <span>
            <strong>{me.name}</strong>
            <small>{me.role === "OWNER" ? "Dueño" : "Ayudante"}</small>
          </span>
        </p>
        <NavLink to="/cuenta" className="adm-navlink">
          {({ isActive }) => (
            <>
              {isActive && !phone && <Highlight id="adm-nav-hl" className="adm-nav-hl" />}
              <Icon name="userCog" size={18} />
              <span>Tu cuenta</span>
            </>
          )}
        </NavLink>
        <button type="button" className="adm-navlink adm-logout" onClick={logout}>
          <Icon name="logout" size={18} />
          <span>Salir</span>
        </button>
      </div>
    </nav>
  );
}

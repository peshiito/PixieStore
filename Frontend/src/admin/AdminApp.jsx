import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import Icon from "../components/Icon";
import { adminApi } from "./adminApi";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Reviews from "./pages/Reviews";
import Revocations from "./pages/Revocations";
import Packages from "./pages/Packages";
import Team from "./pages/Team";
import Account from "./pages/Account";
import Pending from "./pages/Pending";
import Finance from "./pages/Finance";
import StoreSettings from "./pages/StoreSettings";
import MobileMore from "./components/MobileMore";
import "./admin.css";
import "./admin-finance.css";
import "./admin-metrics.css";

const MeContext = createContext(null);
export const useMe = () => useContext(MeContext);

// Secciones del panel: cada una se muestra solo si el usuario tiene el permiso. `main`: va fija en
// la barra de abajo del celular (el resto entra en "Más").
const NAV = [
  { to: "/panel", label: "Inicio", icon: "zap", end: true, main: true },
  { to: "/panel/sin-entregar", label: "Sin entregar", icon: "clock", perm: "orders.view", main: true, count: true },
  { to: "/panel/pedidos", label: "Pedidos", icon: "package", perm: "orders.view", main: true },
  { to: "/panel/finanzas", label: "Finanzas", icon: "chart", perm: ["finance.view", "metrics.view"], main: true },
  { to: "/panel/tienda", label: "Tienda", icon: "store", perm: "store.manage" },
  { to: "/panel/paquetes", label: "Paquetes", icon: "gem", perm: "packages.edit" },
  { to: "/panel/resenas", label: "Reseñas", icon: "chat", perm: "reviews.manage" },
  { to: "/panel/arrepentimientos", label: "Arrepentimientos", icon: "x", perm: "revocations.manage" },
  { to: "/panel/equipo", label: "Equipo", icon: "user", owner: true },
  { to: "/panel/cuenta", label: "Cuenta", icon: "lock" },
];

/** Cuántos pedidos pagos siguen sin entregar (contador de la pestaña). Se revisa cada 30 s. */
function usePendingCount(enabled) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => adminApi("/orders/pending").then((r) => setN(r.length)).catch(() => {});
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [enabled]);
  return n;
}

export default function AdminApp() {
  const [me, setMe] = useState(undefined); // undefined = cargando, null = sin sesión
  const pending = usePendingCount(Boolean(me?.permissions?.includes("orders.view")));
  const load = useCallback(() => adminApi("/auth/me").then(setMe).catch(() => setMe(null)), []);
  useEffect(() => {
    document.title = "Panel · Pixie y Eze";
    load();
  }, [load]);

  if (me === undefined) return <div className="adm adm-loading">Cargando…</div>;
  if (me === null) return <Login onDone={load} />;
  const can = (n) => (n.owner ? me.role === "OWNER" : !n.perm || [n.perm].flat().some((p) => me.permissions.includes(p)));
  return (
    <MeContext.Provider value={{ ...me, can: (p) => me.permissions.includes(p), reload: load, logout: () => setMe(null) }}>
      <div className="adm adm-shell">
        <nav className="adm-nav" aria-label="Panel">
          <div className="adm-brand">
            <img src="/logo-pixie-eze-sm.webp" alt="" width="40" height="29" />
            <span>Panel</span>
          </div>
          {NAV.filter(can).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={`adm-navlink ${n.main ? "" : "is-more"}`}>
              <Icon name={n.icon} size={18} />
              <span>{n.label}</span>
              {n.count && pending > 0 && (
                <em className="adm-navcount" aria-label={`${pending} sin entregar`}>
                  {pending}
                </em>
              )}
            </NavLink>
          ))}
          <MobileMore items={NAV.filter(can).filter((n) => !n.main)} />
          <p className="adm-who">
            {me.name}
            <small>{me.role === "OWNER" ? "Dueño" : "Ayudante"}</small>
          </p>
        </nav>
        <main className="adm-main">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="sin-entregar" element={<Pending />} />
            <Route path="pedidos" element={<Orders />} />
            <Route path="finanzas" element={<Finance />} />
            <Route path="tienda" element={<StoreSettings />} />
            <Route path="pedidos/:code" element={<OrderDetail />} />
            <Route path="resenas" element={<Reviews />} />
            <Route path="arrepentimientos" element={<Revocations />} />
            <Route path="paquetes" element={<Packages />} />
            <Route path="equipo" element={me.role === "OWNER" ? <Team /> : <Navigate to="/panel" />} />
            <Route path="cuenta" element={<Account />} />
            <Route path="*" element={<Navigate to="/panel" replace />} />
          </Routes>
        </main>
      </div>
    </MeContext.Provider>
  );
}

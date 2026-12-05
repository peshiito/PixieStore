import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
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
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import "./admin.css";
import "./admin-finance.css";
import "./admin-metrics.css";
import "./admin-screens.css";

const MeContext = createContext(null);
export const useMe = () => useContext(MeContext);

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
  return (
    <MeContext.Provider value={{ ...me, can: (p) => me.permissions.includes(p), reload: load, logout: () => setMe(null) }}>
      <div className="adm adm-shell">
        <Sidebar me={{ ...me, logout: () => setMe(null) }} pending={pending} />
        <main className="adm-main">
          <TopBar />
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
            <Route path="equipo" element={me.role === "OWNER" ? <Team /> : <Navigate to="/" />} />
            <Route path="cuenta" element={<Account />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </MeContext.Provider>
  );
}

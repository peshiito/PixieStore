import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import ShellSk from "./skeleton/ShellSk";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { adminApi } from "./adminApi";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Reviews from "./pages/Reviews";
import Revocations from "./pages/Revocations";
import Packages from "./pages/Packages";
import Team from "./pages/Team";
import ResellersOverview from "./resellers/Overview";
import ResellerAccounts from "./resellers/Accounts";
import ResellerAccount from "./resellers/AccountDetail";
import ResellerPrices from "./resellers/Prices";
import ResellerTopups from "./resellers/Topups";
import Account from "./pages/Account";
import Pending from "./pages/Pending";
import Finance from "./pages/Finance";
import StoreSettings from "./pages/StoreSettings";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import { Notifications, notify } from "./lib/notify";
import MotionRoot from "./motion/MotionRoot";
import PageTransition from "./motion/PageTransition";
import { preloadAnime } from "./motion/anime";
import "./admin.css";
import "./admin-finance.css";
import "./admin-metrics.css";
import "./admin-screens.css";
import "./admin-resellers.css";

const MeContext = createContext(null);
export const useMe = () => useContext(MeContext);

/** Cuántos pedidos pagos siguen sin entregar (contador de la pestaña). Se revisa cada 30 s. */
function usePendingCount(enabled) {
  const [n, setN] = useState(0);
  const last = useRef(null);
  useEffect(() => {
    if (!enabled) return;
    const tick = () =>
      adminApi("/orders/pending")
        .then((r) => {
          if (last.current !== null && r.length > last.current) {
            const more = r.length - last.current;
            notify.info(
              <span>
                {more === 1 ? "Un pedido nuevo" : `${more} pedidos nuevos`} sin entregar · <Link to="/sin-entregar">Ver</Link>
              </span>,
              { id: "pending", duration: 8000 },
            );
          }
          last.current = r.length;
          setN(r.length);
        })
        .catch(() => {});
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [enabled]);
  return n;
}

export default function AdminApp() {
  const [me, setMe] = useState(undefined); // undefined = cargando, null = sin sesión
  const location = useLocation();
  const pending = usePendingCount(Boolean(me?.permissions?.includes("orders.view")));
  const load = useCallback(() => adminApi("/auth/me").then(setMe).catch(() => setMe(null)), []);
  useEffect(() => {
    document.title = "Panel · Pixie y Eze";
    load();
  }, [load]);
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 300));
    idle(() => preloadAnime());
  }, []);
  useEffect(() => {
    const expired = () => {
      notify.info("Tu sesión venció. Entrá de nuevo.", { id: "expired" });
      setMe(null);
    };
    window.addEventListener("adm:expired", expired);
    return () => window.removeEventListener("adm:expired", expired);
  }, []);

  if (me === undefined) return <ShellSk />;
  if (me === null)
    return (
      <>
        <MotionRoot>
          <Login onDone={load} />
        </MotionRoot>
        <Notifications />
      </>
    );
  // Pantallas que dependen de un permiso: sin él, vuelve al Inicio.
  // Misma regla que el menú: sin el permiso (o ninguno de la lista), vuelve al inicio.
  const only = (perm, el) => ([perm].flat().some((p) => me.permissions.includes(p)) ? el : <Navigate to="/" replace />);
  return (
    <MotionRoot>
    <MeContext.Provider value={{ ...me, can: (p) => me.permissions.includes(p), reload: load, logout: () => setMe(null) }}>
      <div className="adm adm-shell">
        <Sidebar me={{ ...me, logout: () => setMe(null) }} pending={pending} />
        <main className="adm-main">
          <TopBar />
          <PageTransition pageKey={location.pathname} onExitComplete={() => window.scrollTo(0, 0)}>
          <Routes location={location}>
            <Route index element={<Dashboard />} />
            <Route path="sin-entregar" element={only("orders.view", <Pending />)} />
            <Route path="pedidos" element={only("orders.view", <Orders key="all" />)} />
            <Route path="finanzas" element={only(["finance.view", "metrics.view"], <Finance />)} />
            <Route path="tienda" element={only("store.manage", <StoreSettings />)} />
            <Route path="pedidos/:code" element={only("orders.view", <OrderDetail />)} />
            <Route path="resenas" element={only("reviews.manage", <Reviews />)} />
            <Route path="arrepentimientos" element={only("revocations.manage", <Revocations />)} />
            <Route path="paquetes" element={only("packages.edit", <Packages />)} />
            <Route path="equipo" element={me.role === "OWNER" ? <Team /> : <Navigate to="/" />} />
            <Route path="cuenta" element={<Account />} />
            <Route path="revendedores" element={only("resellers.view", <ResellersOverview />)} />
            <Route path="revendedores/cuentas" element={only("resellers.view", <ResellerAccounts />)} />
            <Route path="revendedores/cuentas/:id" element={only("resellers.view", <ResellerAccount />)} />
            <Route path="revendedores/cargas" element={only("resellers.balance", <ResellerTopups />)} />
            <Route path="revendedores/precios" element={only("packages.edit", <ResellerPrices />)} />
            <Route path="revendedores/pedidos" element={only("resellers.view", only("orders.view", <Orders key="rev" reseller />))} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </PageTransition>
        </main>
        <Notifications />
      </div>
    </MeContext.Provider>
    </MotionRoot>
  );
}

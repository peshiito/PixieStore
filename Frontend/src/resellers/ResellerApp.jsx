import { Link, Navigate, Route, Routes } from "react-router-dom";
import Icon from "../components/Icon";
import { Maintenance } from "../pages/Errors";
import { SessionProvider, useSession } from "./session";
import Landing from "./Landing";
import ChangePassword from "./ChangePassword";
import Dashboard from "./Dashboard";
import Orders from "./Orders";
import Movements from "./Movements";
import Account from "./Account";
import { BottomTabs, TopNav } from "./Nav";
import { initials } from "./initials";
import NightSea from "./NightSea";
import BuySheet from "./BuySheet";
import Thanks from "./Thanks";
import Topup from "./Topup";
import { useWide } from "./ui";
import "./night-sea.css";
import "./reseller.css";
import "./pages.css";

// Pixie Revendedores, estilo "Mar de noche": el mismo océano, de noche y en lo profundo.
// Se carga aparte (lazy) para que la tienda no pese más.
export default function ResellerApp({ maintenance }) {
  return (
    <SessionProvider>
      <Shell maintenance={maintenance} />
    </SessionProvider>
  );
}

function Shell({ maintenance }) {
  const { me } = useSession();
  const tabs = Boolean(me && !me.mustChangePassword);
  const wide = useWide();
  return (
    <div className={`rs ${tabs ? "has-tabs" : ""}`}>
      <NightSea />
      <TopBar tabs={tabs} />
      <main className="rs-main" id="contenido">
        {maintenance.on ? <Maintenance message={maintenance.message} /> : <RevRoutes />}
      </main>
      {tabs && <BottomTabs />}
      {tabs && !wide && !maintenance.on && <BuySheet />}
      {tabs && !maintenance.on && <Thanks />}
      {tabs && !maintenance.on && <Topup />}
    </div>
  );
}

function RevRoutes() {
  const { status, me } = useSession();
  if (status === "loading") return <div className="rs-boot" aria-busy="true" aria-label="Cargando…" />;
  const home = !me ? <Landing /> : me.mustChangePassword ? <Navigate to="/revendedores/clave" replace /> : <Navigate to="/revendedores/inicio" replace />;
  const inside = (el) => (!me ? <Navigate to="/revendedores" replace /> : el);
  return (
    <Routes>
      <Route index element={home} />
      <Route path="clave" element={inside(<ChangePassword />)} />
      <Route path="inicio" element={inside(me?.mustChangePassword ? <Navigate to="/revendedores/clave" replace /> : <Dashboard />)} />
      <Route path="pedidos" element={inside(<Ready><Orders /></Ready>)} />
      <Route path="movimientos" element={inside(<Ready><Movements /></Ready>)} />
      <Route path="cuenta" element={inside(<Ready><Account /></Ready>)} />
      <Route path="*" element={<Navigate to="/revendedores" replace />} />
    </Routes>
  );
}

/** Con la clave temporal todavía no puede usar el resto. */
function Ready({ children }) {
  const { me } = useSession();
  return me?.mustChangePassword ? <Navigate to="/revendedores/clave" replace /> : children;
}

function TopBar({ tabs }) {
  const { me, logout } = useSession();
  return (
    <header className="rs-top">
      <div className="rs-wrap rs-top-in">
        <Link to={me ? "/revendedores/inicio" : "/revendedores"} className="rs-brand" aria-label="Pixie Revendedores, inicio">
          <img src="/logo-pixie-eze-sm.webp" alt="" width="260" height="191" />
        </Link>
        <span className="rs-seal">
          <Icon name="gem" size={13} stroke={2.4} /> Revendedores
        </span>
        {tabs && <TopNav />}
        <div className="rs-top-end">
          {me ? (
            <>
              <Link className="rs-user" to="/revendedores/cuenta" aria-label="Mi cuenta">
                <span className="rs-avatar" aria-hidden="true">
                  {initials(me.name)}
                </span>
                <span className="rs-who" translate="no">
                  {me.name}
                </span>
              </Link>
              <button className="rs-out" onClick={logout}>
                Salir
              </button>
            </>
          ) : (
            <Link className="rs-link" to="/">
              Ir a la tienda
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}


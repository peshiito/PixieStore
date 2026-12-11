import { Link, Navigate, Route, Routes } from "react-router-dom";
import Icon from "../components/Icon";
import Jelly from "../components/Jelly";
import { Maintenance } from "../pages/Errors";
import { SessionProvider, useSession } from "./session";
import Landing from "./Landing";
import ChangePassword from "./ChangePassword";
import Dashboard from "./Dashboard";
import "./reseller.css";

// Pixie Revendedores, estilo "Mar de noche": el mismo océano, de noche y en lo profundo.
// Se carga aparte (lazy) para que la tienda no pese más.
export default function ResellerApp({ maintenance }) {
  return (
    <SessionProvider>
      <div className="rs">
        <NightSea />
        <TopBar />
        <main className="rs-main" id="contenido">
          {maintenance.on ? <Maintenance message={maintenance.message} /> : <RevRoutes />}
        </main>
      </div>
    </SessionProvider>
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
      <Route path="*" element={<Navigate to="/revendedores" replace />} />
    </Routes>
  );
}

function TopBar() {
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
        <div className="rs-top-end">
          {me ? (
            <>
              <span className="rs-who" translate="no">{me.name}</span>
              <button className="rs-link" onClick={logout}>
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

/** Fondo fijo: abismo con un resplandor arriba y medusas apenas visibles. */
function NightSea() {
  return (
    <div className="rs-sea" aria-hidden="true">
      <Jelly width={150} className="rs-jelly j1" phase={0.4} />
      <Jelly width={90} className="rs-jelly j2" phase={2.1} />
      <Jelly width={60} className="rs-jelly j3" phase={3.7} />
    </div>
  );
}

import { Link, Navigate, Route, Routes } from "react-router-dom";
import Icon from "../components/Icon";
import { Maintenance } from "../pages/Errors";
import { SessionProvider, useSession } from "./session";
import Landing from "./Landing";
import ChangePassword from "./ChangePassword";
import Dashboard from "./Dashboard";
import NightSea from "./NightSea";
import "./night-sea.css";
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
              <span className="rs-user">
                <span className="rs-avatar" aria-hidden="true">
                  {initials(me.name)}
                </span>
                <span className="rs-who" translate="no">
                  {me.name}
                </span>
              </span>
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

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

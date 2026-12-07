/**
 * Primera carga del panel (mientras se confirma la sesión): la estructura real con el logo, el menú y
 * el inicio en esqueleto. Es lo mismo que se ve después, así no hay salto.
 */
import { Sk, SkZone } from "./Skeleton";
import { DashboardSk } from "./pages";

// 4 secciones principales (barra de abajo en el celular) + las del costado en la compu.
const NAV = [56, 96, 70, 78, 60, 82, 70, 120, 64];

export default function ShellSk() {
  return (
    <SkZone label="Cargando el panel…" className="adm adm-shell">
      <nav className="adm-nav" aria-hidden="true">
        <div className="adm-brand">
          <img src="/logo-pixie-eze-sm.webp" alt="" width="40" height="29" />
          <span>Pixie y Eze</span>
        </div>
        {NAV.map((w, i) => (
          <span key={i} className={`adm-navlink sk-nav ${i < 4 ? "" : "is-more"}`}>
            <Sk w={20} h={20} />
            <Sk w={w} h={11} className="sk-nav-label" />
          </span>
        ))}
        <span className="adm-navlink sk-nav sk-only-phone">
          <Sk w={20} h={20} />
          <Sk w={30} h={11} className="sk-nav-label" />
        </span>
      </nav>
      <main className="adm-main">
        <header className="adm-topbar" aria-hidden="true">
          <span className="adm-topbar-brand">
            <img src="/logo-pixie-eze-sm.webp" alt="" width="36" height="26" />
            Pixie y Eze
          </span>
          <Sk w={110} h={26} round />
        </header>
        <div className="sk-pagehead">
          <Sk w={170} h={30} />
          <Sk w={130} h={13} />
        </div>
        <DashboardSk />
      </main>
    </SkZone>
  );
}

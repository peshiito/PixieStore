import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import Icon from "./Icon";
import Highlight from "../motion/Highlight";

const KEY = "adm-nav-open";
const readOpen = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};

/** Grupo del menú que se despliega (ej. Revendedores): un botón con flecha y sus secciones adentro. */
export default function NavGroup({ group, phone }) {
  const { pathname } = useLocation();
  const inside = pathname === group.base || pathname.startsWith(`${group.base}/`);
  // Abierto si estás adentro o si lo dejaste abierto; tocarlo manda en esa pantalla hasta que cambies de página.
  const [pref, setPref] = useState(() => Boolean(readOpen()[group.key]));
  const [manual, setManual] = useState({ path: null, open: false });
  const open = manual.path === pathname ? manual.open : inside || pref;
  const toggle = () => {
    const next = !open;
    setManual({ path: pathname, open: next });
    setPref(next);
    localStorage.setItem(KEY, JSON.stringify({ ...readOpen(), [group.key]: next }));
  };
  return (
    <div className={`adm-navgroup ${inside ? "is-inside" : ""}`}>
      <button type="button" className="adm-navlink adm-navgroup-btn" aria-expanded={open} aria-controls={`grp-${group.key}`} onClick={toggle}>
        <Icon name={group.icon} size={18} />
        <span>{group.label}</span>
        <Icon name="chevronR" size={16} className="adm-navgroup-chev" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            id={`grp-${group.key}`}
            className="adm-navgroup-items"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            {group.children.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className="adm-navlink adm-navsub">
                {({ isActive }) => (
                  <>
                    {isActive && !phone && <Highlight id="adm-nav-hl" className="adm-nav-hl" />}
                    <span>{n.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

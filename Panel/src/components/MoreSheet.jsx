import { Fragment, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { animated } from "@react-spring/web";
import Icon from "./Icon";
import useDragSheet from "../motion/useDragSheet";

/** La hoja: entra con un spring y se arrastra desde la manija para cerrarla (React Spring + use-gesture). */
export default function MoreSheet({ items, onLogout, onClosed, sheet, closeRef }) {
  const { bind, sheetStyle, scrimStyle, close } = useDragSheet(onClosed);
  useEffect(() => {
    closeRef.current = close;
    return () => (closeRef.current = null);
  }, [close, closeRef]);
  return (
    <div className="adm-more-backdrop" onClick={() => close()}>
      <animated.div className="adm-more-scrim" style={scrimStyle} aria-hidden="true" />
      <animated.div id="adm-more" ref={sheet} className="adm-more" role="dialog" aria-label="Más secciones" onClick={(e) => e.stopPropagation()} style={sheetStyle}>
        <div className="adm-more-grab" {...bind()} aria-hidden="true">
          <span />
        </div>
        {items.map((n, i) => (
          <Fragment key={n.to}>
            {n.section && n.section !== items[i - 1]?.section && <p className="adm-more-section">{n.section}</p>}
            <NavLink to={n.to} end={n.end} className={`adm-more-link ${n.section ? "is-sub" : ""}`}>
              {!n.section && <Icon name={n.icon} size={18} />}
              <span>{n.label}</span>
            </NavLink>
          </Fragment>
        ))}
        {onLogout && (
          <button type="button" className="adm-more-link adm-logout" onClick={onLogout}>
            <Icon name="logout" size={18} />
            <span>Salir</span>
          </button>
        )}
      </animated.div>
    </div>
  );
}

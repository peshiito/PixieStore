import { useEffect, useState } from "react";
import Icon from "../components/Icon";
import { revApi } from "./revApi";
import { ago } from "./ui";
import { TOPUP_STATE, topupAmount, topupLine } from "./topups";

/** Cargas por Binance del revendedor (Movimientos): en vivo mientras alguna se está buscando. */
export default function TopupList({ limit = 5, recentOnly = false, onCredited }) {
  const [list, setList] = useState(null);
  useEffect(() => {
    let alive = true;
    let timer;
    const load = () =>
      revApi("/topups")
        .then((r) => {
          if (!alive) return;
          const at = Date.now();
          setList((prev) => {
            const was = new Set(prev?.rows.filter((t) => t.status === "CREDITED").map((t) => t.id));
            if (prev && r.topups.some((t) => t.status === "CREDITED" && !was.has(t.id))) onCredited?.();
            return { rows: r.topups, at };
          });
          if (r.topups.some((t) => t.status === "PENDING")) timer = setTimeout(load, 5000);
        })
        .catch(() => alive && setList((l) => l ?? { rows: [], at: 0 }));
    load();
    const onNew = () => {
      clearTimeout(timer);
      load();
    };
    window.addEventListener("rev:topped", onNew);
    window.addEventListener("rev:topup-claimed", onNew);
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener("rev:topped", onNew);
      window.removeEventListener("rev:topup-claimed", onNew);
    };
  }, [onCredited]);

  // En el inicio solo lo que está en curso o se resolvió hace menos de 1 h.
  const open = (t) => ["PENDING", "NOT_FOUND", "REVIEW"].includes(t.status);
  const shown = (list?.rows ?? []).filter((t) => !recentOnly || open(t) || list.at - new Date(t.createdAt) < 3600_000);
  if (!shown.length) return null;
  return (
    <section aria-labelledby="cargas-t">
      <h2 className="rs-h2 rs-gap" id="cargas-t">
        Cargas por Binance
      </h2>
      <ul className="rs-topups">
        {shown.slice(0, limit).map((t) => {
          const [icon, title, tone] = TOPUP_STATE[t.status] ?? TOPUP_STATE.PENDING;
          return (
            <li key={t.id} className={`is-${tone}`}>
              <span className="rs-topup-ico">
                <Icon name={icon} size={18} stroke={2.4} className={t.status === "PENDING" ? "spin" : ""} />
              </span>
              <strong>
                {title} <span className="rs-hint">· {ago(t.createdAt)}</span>
              </strong>
              <small>{topupLine(t)}</small>
              <span className="rs-topup-amt">{topupAmount(t)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

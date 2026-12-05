import { useState } from "react";
import { arToday } from "../format";
import Highlight from "../motion/Highlight";

const lastMonth = () => {
  const [y, m] = arToday().split("-").map(Number);
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  const last = new Date(Date.UTC(py, pm, 0)).getUTCDate();
  const mm = String(pm).padStart(2, "0");
  return { from: `${py}-${mm}-01`, to: `${py}-${mm}-${last}` };
};

export const PRESETS = [
  { key: "hoy", label: "Hoy", range: () => ({ from: arToday(), to: arToday() }) },
  { key: "7d", label: "7 días", range: () => ({ from: arToday(-6), to: arToday() }) },
  { key: "30d", label: "30 días", range: () => ({ from: arToday(-29), to: arToday() }) },
  { key: "mes", label: "Este mes", range: () => ({ from: `${arToday().slice(0, 7)}-01`, to: arToday() }) },
  { key: "pasado", label: "Mes pasado", range: lastMonth },
];

/** Período del informe: atajos en una sola barra + "Personalizado" con desde/hasta. Vive en la URL. */
export default function Period({ from, to, onChange }) {
  const active = PRESETS.find((p) => {
    const r = p.range();
    return r.from === from && r.to === to;
  });
  const [custom, setCustom] = useState(!active);
  const showDates = custom || !active;
  return (
    <div className="adm-period2">
      <div className="adm-seg" role="group" aria-label="Período">
        {PRESETS.map((p) => {
          const on = !custom && active?.key === p.key;
          return (
            <button
              key={p.key}
              type="button"
              className={on ? "on" : ""}
              aria-pressed={on}
              onClick={() => {
                setCustom(false);
                onChange(p.range());
              }}
            >
              {on && <Highlight id="period-hl" className="adm-seg-hl" />}
              <span>{p.label}</span>
            </button>
          );
        })}
        <button type="button" className={showDates ? "on" : ""} aria-pressed={showDates} onClick={() => setCustom(true)}>
          {showDates && <Highlight id="period-hl" className="adm-seg-hl" />}
          <span>Personalizado</span>
        </button>
      </div>
      {showDates && (
        <div className="adm-period-dates">
          <label className="adm-date-inline">
            <span>Desde</span>
            <input type="date" value={from} max={to} onChange={(e) => e.target.value && onChange({ from: e.target.value, to })} />
          </label>
          <label className="adm-date-inline">
            <span>Hasta</span>
            <input type="date" value={to} min={from} onChange={(e) => e.target.value && onChange({ from, to: e.target.value })} />
          </label>
        </div>
      )}
    </div>
  );
}

import { arToday } from "../format";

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

/** Período del informe: atajos + desde/hasta. El valor vive en la URL (se puede compartir el link). */
export default function Period({ from, to, onChange }) {
  return (
    <div className="adm-period" role="group" aria-label="Período">
      {PRESETS.map((p) => {
        const r = p.range();
        return (
          <button key={p.key} type="button" className={`adm-chip ${r.from === from && r.to === to ? "on" : ""}`} onClick={() => onChange(r)}>
            {p.label}
          </button>
        );
      })}
      <label className="adm-date">
        <span>Desde</span>
        <input type="date" value={from} max={to} onChange={(e) => e.target.value && onChange({ from: e.target.value, to })} />
      </label>
      <label className="adm-date">
        <span>Hasta</span>
        <input type="date" value={to} min={from} onChange={(e) => e.target.value && onChange({ from, to: e.target.value })} />
      </label>
    </div>
  );
}

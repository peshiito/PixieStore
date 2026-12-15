import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../adminApi";
import { arToday, hhmm } from "../format";
import { Card, ErrorLine } from "../ui";
import { PeopleSk } from "../skeleton/pages";

const TZ = "America/Argentina/Buenos_Aires";
const dayKey = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
function dayTitle(key) {
  if (key === arToday()) return "Hoy";
  if (key === arToday(-1)) return "Ayer";
  return new Date(`${key}T12:00:00-03:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
}

/** Agrupa por día de Argentina, manteniendo el orden (del más nuevo al más viejo). */
function byDay(items) {
  const out = [];
  for (const it of items) {
    const k = dayKey(it.at);
    if (out.at(-1)?.key !== k) out.push({ key: k, items: [] });
    out.at(-1).items.push(it);
  }
  return out;
}

/** Quién hizo qué en el panel (auditoría). Filtro por persona y "Cargar más". */
export default function Activity({ members }) {
  const [who, setWho] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = who ? `adminId=${who}` : "";
  useEffect(() => {
    let alive = true;
    adminApi(`/team/activity?${q}`)
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e) => alive && setError(e));
    return () => {
      alive = false;
    };
  }, [q]);
  const more = async () => {
    setBusy(true);
    const r = await adminApi(`/team/activity?${q}&before=${data.next}`).catch((e) => (setError(e), null));
    if (r) setData((d) => ({ items: [...d.items, ...r.items], next: r.next }));
    setBusy(false);
  };
  return (
    <Card title="Actividad" sub="Todo lo que se hizo desde el panel, del más nuevo al más viejo. Nada se borra.">
      <div className="adm-chips" role="group" aria-label="Filtrar por persona">
        {[{ id: "", name: "Todos" }, ...members].map((m) => (
          <button key={m.id || "all"} type="button" className={`adm-chip ${who === String(m.id) ? "on" : ""}`} aria-pressed={who === String(m.id)} onClick={() => (setData(null), setWho(String(m.id)))}>
            {m.name}
          </button>
        ))}
      </div>
      <ErrorLine error={error} />
      {!data && !error && <ul className="adm-people"><PeopleSk /></ul>}
      {data && !data.items.length && <p className="adm-empty-box">Todavía no hay nada registrado.</p>}
      {data &&
        byDay(data.items).map((g) => (
          <section key={g.key} className="adm-activity-day">
            <h3>{dayTitle(g.key)}</h3>
            <ul className="adm-activity">
              {g.items.map((it) => (
                <li key={it.id}>
                  <span className="adm-avatar is-soft" aria-hidden="true">{it.admin.name.charAt(0).toUpperCase()}</span>
                  <span className="adm-activity-body">
                    <strong>{it.admin.name}</strong> {it.href ? <Link to={it.href}>{lower(it.text)}</Link> : lower(it.text)}
                  </span>
                  <time className="mono" dateTime={it.at}>{hhmm(it.at)}</time>
                </li>
              ))}
            </ul>
          </section>
        ))}
      {data && data.next && (
        <button type="button" className="adm-btn adm-btn-ghost adm-more-btn" onClick={more} disabled={busy}>
          {busy ? "Cargando…" : "Cargar más"}
        </button>
      )}
    </Card>
  );
}

/** "Aprobó el pago…" → "aprobó el pago…" (va después del nombre). */
const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);

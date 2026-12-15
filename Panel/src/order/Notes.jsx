import { useState } from "react";
import { adminApi, dateTime } from "../adminApi";
import { Card } from "../ui";
import { notify } from "../lib/notify";

/** Notas internas del equipo (nunca las ve el comprador ni el revendedor). No se editan ni se borran. */
export default function Notes({ code, notes: initial }) {
  const [notes, setNotes] = useState(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const add = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const n = await adminApi(`/orders/${code}/notes`, { method: "POST", body: { text } });
      setNotes((l) => [...l, n]);
      setText("");
      notify.ok("Nota guardada");
    } catch (err) {
      notify.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Notas del equipo" sub="Solo se ven acá: ni el comprador ni el revendedor las ven.">
      {notes.length > 0 && (
        <ul className="adm-notes">
          {notes.map((n) => (
            <li key={n.id}>
              <p>{n.text}</p>
              <small>
                {n.admin.name} · {dateTime(n.createdAt)}
              </small>
            </li>
          ))}
        </ul>
      )}
      <form className="adm-note-form" onSubmit={add}>
        <label className="adm-field">
          <textarea aria-label="Nueva nota" name="note" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ej.: le escribí por WhatsApp, lo cargué con otro proveedor…" autoComplete="off" />
        </label>
        <button className="adm-btn adm-btn-ghost" disabled={busy || !text.trim()}>
          {busy ? "Guardando…" : "Agregar nota"}
        </button>
      </form>
    </Card>
  );
}

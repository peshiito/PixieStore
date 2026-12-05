import { useState } from "react";
import { adminApi, dateTime } from "../adminApi";
import { ActionButton, Card, Empty, ErrorLine, PageHead, useLoad } from "../ui";

const TABS = [
  ["HELD", "Para moderar"],
  ["PUBLISHED", "Publicadas"],
  ["HIDDEN", "Ocultas"],
];

export default function Reviews() {
  const [tab, setTab] = useState("HELD");
  const { data, error, reload } = useLoad(() => adminApi(`/reviews?status=${tab}`), [tab]);
  const act = (id, action) => () => adminApi(`/reviews/${id}`, { method: "POST", body: { action } });
  return (
    <>
      <PageHead title="Reseñas" sub="Las de 4 y 5 estrellas se publican solas. Las de 1 a 3 llegan acá primero para que puedas ayudar al cliente." />
      <div className="adm-chips" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`adm-chip ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      <ErrorLine error={error} />
      {data && !data.length && <Empty>No hay reseñas acá.</Empty>}
      <div className="adm-stack">
        {data?.map((r) => (
          <Card key={r.id}>
            <div className="adm-review">
              <div>
                <p className="adm-stars" aria-label={`${r.rating} de 5`}>
                  {"★".repeat(r.rating)}
                  <span>{"★".repeat(5 - r.rating)}</span>
                </p>
                <p>{r.text || <em>(sin texto)</em>}</p>
                <small>
                  {r.nick || `Jugador …${r.playerLast4}`} · pedido <span className="mono">{r.order.code}</span> · {r.order.name} ·{" "}
                  <a href={`https://wa.me/${r.order.phone}`} target="_blank" rel="noreferrer">WhatsApp</a> · {dateTime(r.createdAt)}
                </small>
                {r.heldReason && <p className="adm-note">Motivo: {r.heldReason}</p>}
                {r.hiddenReason && <p className="adm-note">Oculta: {r.hiddenReason}</p>}
              </div>
              {r.image && <img src={r.image} alt="Captura del cliente" className="adm-thumb" />}
            </div>
            <div className="adm-actions">
              {r.status !== "PUBLISHED" && <ActionButton label="Publicar" run={act(r.id, "publish")} onDone={reload} />}
              {r.status !== "HIDDEN" && <ActionButton label="Ocultar" confirm="Sí, ocultar" run={act(r.id, "hide")} onDone={reload} variant="ghost" />}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

import { useState } from "react";
import { CardsSk } from "../skeleton/pages";
import { AnimatePresence, m } from "motion/react";
import { ITEM } from "../motion/list";
import { adminApi, dateTime } from "../adminApi";
import { ActionButton, Badge, EmptyBox, ErrorLine, PageHead, Tabs, useLoad } from "../ui";
import Icon, { Star } from "../components/Icon";

const TABS = [
  { value: "HELD", label: "Para moderar" },
  { value: "PUBLISHED", label: "Publicadas" },
  { value: "HIDDEN", label: "Ocultas" },
];
// Las fotos las guarda el servidor con nombre uuid: solo se muestran si vienen de esa ruta.
const safeImage = (u) => (typeof u === "string" && /^\/api\/media\/reviews\/[\w-]+\.webp$/.test(u) ? u : null);
const EMPTY = { HELD: "No hay reseñas para moderar", PUBLISHED: "Todavía no hay reseñas publicadas", HIDDEN: "No hay reseñas ocultas" };

export default function Reviews() {
  const [tab, setTab] = useState("HELD");
  const { data, error, reload } = useLoad(() => adminApi(`/reviews?status=${tab}`), [tab]);
  const act = (id, action) => () => adminApi(`/reviews/${id}`, { method: "POST", body: { action } });
  return (
    <>
      <PageHead title="Reseñas" sub="Las de 4 y 5 estrellas se publican solas. Las de 1 a 3 (o las que frena el filtro) llegan acá primero, para que puedas ayudar al cliente." />
      <Tabs label="Reseñas" tabs={TABS.map((t) => ({ ...t, count: t.value === tab ? data?.length : 0 }))} value={tab} onChange={setTab} />
      <ErrorLine error={error} />
      {!data && !error && <CardsSk label="Cargando las reseñas…" />}
      {data && !data.length && <EmptyBox title={EMPTY[tab]}>{tab === "HELD" && "Cuando llegue una de 1 a 3 estrellas, aparece acá."}</EmptyBox>}
      <ul className="adm-stack">
        <AnimatePresence initial={false} mode="popLayout">
        {data?.map((r) => (
          <m.li {...ITEM} key={r.id} className="adm-card adm-review2">
            <div className="adm-review2-main">
              <p className="adm-review2-top">
                <span className="adm-stars2" role="img" aria-label={`${r.rating} de 5 estrellas`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} filled={i < r.rating} size={15} />
                  ))}
                </span>
                {r.heldReason && <Badge tone="warn">{r.heldReason}</Badge>}
                {r.hiddenReason && <Badge tone="muted">Oculta: {r.hiddenReason}</Badge>}
              </p>
              <blockquote>{r.text ? `“${r.text}”` : <em>(sin texto)</em>}</blockquote>
              <p className="adm-review2-meta">
                <span className="mono">{r.nick || `Jugador …${r.playerLast4}`}</span> · pedido <span className="mono">{r.order.code}</span> · {r.order.name} · {dateTime(r.createdAt)} ·{" "}
                <a className="adm-wa-link" href={`https://wa.me/${String(r.order.phone).replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                  <Icon name="whatsapp" size={13} /> WhatsApp
                </a>
              </p>
            </div>
            {safeImage(r.image) && (
              <a href={safeImage(r.image)} target="_blank" rel="noreferrer" className="adm-thumb2">
                <img src={safeImage(r.image)} alt="Captura que mandó el cliente" width="72" height="72" loading="lazy" />
              </a>
            )}
            <div className="adm-actions">
              {r.status !== "HIDDEN" && <ActionButton label="Ocultar" confirm="Sí, ocultar" run={act(r.id, "hide")} done="Reseña oculta" onDone={reload} variant="ghost" />}
              {r.status !== "PUBLISHED" && <ActionButton label="Publicar" run={act(r.id, "publish")} done="Reseña publicada" onDone={reload} />}
            </div>
          </m.li>
        ))}
        </AnimatePresence>
      </ul>
    </>
  );
}

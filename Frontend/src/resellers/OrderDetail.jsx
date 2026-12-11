import { m } from "motion/react";
import Icon from "../components/Icon";
import { notify } from "../lib/notify";
import { money } from "./revApi";
import { nf, when } from "./status";

const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => notify.ok(`${what} copiado`));

/** Lo que se ve al abrir una compra: cómo fue, las recargas y qué hacer. */
export default function OrderDetail({ o }) {
  const each = o.qty ? o.diamonds / o.qty : o.diamonds;
  const u = o.units ?? { total: o.qty, done: 0, failed: 0 };
  const steps = [
    ["Compra hecha", when(o.createdAt), true],
    o.status === "entregado"
      ? ["Entregada", when(o.deliveredAt), true]
      : o.status === "fallido"
        ? [o.refunded ? "Saldo devuelto" : "Falló · devolviendo el saldo", u.done ? `${u.done} de ${u.total} se cargaron` : "", true]
        : ["Cargando", `${u.done} de ${u.total} recargas listas`, false],
  ];
  return (
    <m.div className="rs-odetail" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}>
      <div className="rs-odetail-in">
        <ol className="rs-otl">
          {steps.map(([t, d, on]) => (
            <li key={t} className={on ? "on" : ""}>
              <strong>{t}</strong>
              {d && <small>{d}</small>}
            </li>
          ))}
        </ol>
        <dl className="rs-ofacts">
          <div>
            <dt>Paquete</dt>
            <dd>
              {o.qty} × {nf.format(each)} diamantes
            </dd>
          </div>
          <div>
            <dt>Recargas</dt>
            <dd>
              {u.total} {u.failed ? `· ${u.failed} sin cargar` : ""}
            </dd>
          </div>
          <div>
            <dt>Precio</dt>
            <dd>
              {money(o.qty ? o.totalArs / o.qty : o.totalArs)} c/u · <strong>{money(o.totalArs)}</strong>
            </dd>
          </div>
        </dl>
        <div className="rs-oacts">
          <button type="button" className="rs-chipbtn" onClick={() => copy(o.code, "Código")}>
            <Icon name="copy" size={14} /> Copiar código
          </button>
        </div>
      </div>
    </m.div>
  );
}

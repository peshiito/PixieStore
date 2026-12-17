import { useEffect, useState } from "react";
import Icon from "../components/Icon";
import { revApi } from "./revApi";
import { WaIcon } from "./ui";
import { TOPUP_STATE, topupAmount, topupLine } from "./topups";

/** Después de informar: sigue la carga en vivo (cada 4 s mientras se busca). */
export default function TopupWatch({ first, onClose, wa }) {
  const [t, setT] = useState(first);
  useEffect(() => {
    window.dispatchEvent(new Event("rev:topup-claimed"));
  }, []);
  useEffect(() => {
    if (t.status !== "PENDING") {
      if (t.status === "CREDITED") window.dispatchEvent(new Event("rev:topped"));
      return;
    }
    const id = setTimeout(() => {
      revApi("/topups")
        .then((r) => setT(r.topups.find((x) => x.id === first.id) ?? t))
        .catch(() => setT((x) => ({ ...x })));
    }, 4000);
    return () => clearTimeout(id);
  }, [t, first.id]);

  const [icon, title, tone] = TOPUP_STATE[t.status] ?? TOPUP_STATE.PENDING;
  return (
    <div className="rs-topup-watch">
      <div className={`rs-topup-state is-${tone}`} aria-live="polite">
        <span className="rs-topup-ico">
          <Icon name={icon} size={22} stroke={2.4} className={t.status === "PENDING" ? "spin" : ""} />
        </span>
        <div>
          <strong>{title}</strong>
          <p>{topupLine(t)}</p>
        </div>
        <span className="rs-topup-amt">{topupAmount(t)}</span>
      </div>
      <dl className="rs-sum">
        <div>
          <dt>Operación</dt>
          <dd className="rs-mono" translate="no">
            {t.reference}
          </dd>
        </div>
        <div>
          <dt>Dólar congelado</dt>
          <dd>$ {new Intl.NumberFormat("es-AR").format(t.usdRate)}</dd>
        </div>
      </dl>
      <p className="rs-hint rs-center">Podés cerrar esto: la carga sigue sola y la ves en Movimientos.</p>
      <button type="button" className="rs-btn rs-btn-main" onClick={onClose}>
        {t.status === "CREDITED" ? "Listo" : "Cerrar"}
      </button>
      {(t.status === "REVIEW" || t.status === "REJECTED" || t.status === "NOT_FOUND") && (
        <a className="rs-btn rs-btn-wa" href={wa} target="_blank" rel="noreferrer">
          <WaIcon size={18} /> Escribirle a Ezequiel
        </a>
      )}
    </div>
  );
}

import { notify } from "../lib/notify";
import Icon from "../components/Icon";
import { waTo, welcomeText } from "./common";

/** La contraseña temporal se ve UNA sola vez: copiarla o mandarla por WhatsApp ahí mismo. */
export default function TempPassword({ reseller, password, onClose }) {
  const text = welcomeText(reseller, password);
  return (
    <div className="adm-rs-temp" role="status">
      <p>
        <strong>Contraseña temporal de {reseller.name}</strong>
        <small>Se muestra una sola vez. Al entrar le pide elegir una nueva.</small>
      </p>
      <code className="mono adm-rs-temp-pass">{password}</code>
      <div className="adm-actions">
        <button type="button" className="adm-btn adm-btn-ghost" onClick={() => navigator.clipboard?.writeText(text).then(() => notify.ok("Mensaje copiado con usuario y contraseña"))}>
          <Icon name="copy" size={16} /> Copiar mensaje
        </button>
        {reseller.whatsapp && (
          <a className="adm-btn adm-btn-primary" href={waTo(reseller.whatsapp, text)} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={16} /> Mandar por WhatsApp
          </a>
        )}
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
          Listo
        </button>
      </div>
    </div>
  );
}

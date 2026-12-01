import Jelly from "./Jelly";
import Icon from "./Icon";
import { BUSINESS } from "../data/business";
import "./ErrorScreen.css";

// Molde de todas las pantallas de error: medusa con un ícono que dice qué pasó, título claro,
// explicación de qué hacer y acciones. Siempre ofrece ayuda por WhatsApp.
export default function ErrorScreen({ icon = "compass", label, title, text, children, actions, help = true, as: Tag = "main" }) {
  return (
    <Tag className="err container">
      <div className="err-art" aria-hidden="true">
        <span className="err-glow" />
        <Jelly width={124} height={170} tentLen={2} phase={1.7} />
        <span className="err-badge">
          <Icon name={icon} size={22} stroke={2.4} />
        </span>
      </div>
      {label && <p className="err-label">{label}</p>}
      <h1 className="err-title">{title}</h1>
      {text && <p className="err-text">{text}</p>}
      {children}
      {actions && <div className="err-actions">{actions}</div>}
      {help && (
        <a className="err-help" href={BUSINESS.whatsappUrl} target="_blank" rel="noreferrer">
          <Icon name="chat" size={16} /> ¿Necesitás ayuda? Escribinos por WhatsApp
        </a>
      )}
    </Tag>
  );
}

import { useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import Icon from "../components/Icon";

/**
 * Avisos en pantalla de la tienda (react-hot-toast): pastilla crema arriba al centro, debajo del menú,
 * para no tapar la barra del carrito. Toast = resultado de una acción o algo que pasa solo (conexión);
 * los errores de un formulario quedan en el formulario.
 */
const TONES = {
  ok: { icon: "check", duration: 2500 },
  info: { icon: "alert", duration: 3800 },
  error: { icon: "alert", duration: 5000 },
};

const show = (tone) => (msg, opts = {}) =>
  toast(msg, {
    duration: TONES[tone].duration,
    icon: <Icon name={opts.iconName || TONES[tone].icon} size={18} stroke={2.4} />,
    ariaProps: { role: tone === "error" ? "alert" : "status", "aria-live": tone === "error" ? "assertive" : "polite" },
    ...opts,
  });

export const notify = { ok: show("ok"), info: show("info"), error: show("error"), dismiss: (id) => toast.dismiss(id) };

const STYLE = {
  background: "var(--merino)",
  color: "var(--ink)",
  border: "1.5px solid var(--rock)",
  borderRadius: 20,
  boxShadow: "0 10px 28px rgba(3, 18, 30, 0.4)",
  padding: "8px 16px",
  font: "800 14px/1.3 var(--font-body)",
  maxWidth: 420,
};

export function Notifications() {
  return (
    <Toaster
      position="top-center"
      gutter={8}
      containerClassName="pe-toasts"
      containerStyle={{ top: "calc(84px + env(safe-area-inset-top))" }}
      toastOptions={{ style: STYLE, className: "pe-toast" }}
    />
  );
}

/** Aviso fijo mientras no hay internet; cuando vuelve, lo reemplaza por "Volviste a tener conexión". */
export function useNetworkNotice() {
  useEffect(() => {
    const down = () => notify.error("Sin conexión: revisá tu internet. Tu carrito no se pierde.", { id: "net", duration: Infinity, iconName: "wifiOff" });
    const up = () => notify.ok("Volviste a tener conexión", { id: "net" });
    if (!navigator.onLine) down();
    window.addEventListener("offline", down);
    window.addEventListener("online", up);
    return () => {
      window.removeEventListener("offline", down);
      window.removeEventListener("online", up);
    };
  }, []);
}

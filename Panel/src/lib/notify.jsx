import { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import Icon from "../components/Icon";

/**
 * Avisos en pantalla del panel (react-hot-toast). Regla: toast = resultado de una acción o algo que
 * llega solo; lo que es de un campo o de la pantalla queda en línea.
 */
const TONES = {
  ok: { icon: "checkCircle", duration: 2500 },
  error: { icon: "xCircle", duration: 5000 },
  info: { icon: "info", duration: 3500 },
};

const show = (tone) => (msg, opts = {}) =>
  toast(msg, {
    duration: TONES[tone].duration,
    className: `adm-toast is-${tone}`,
    icon: <Icon name={TONES[tone].icon} size={18} stroke={2.2} />,
    ariaProps: { role: tone === "error" ? "alert" : "status", "aria-live": tone === "error" ? "assertive" : "polite" },
    ...opts,
  });

export const notify = {
  ok: show("ok"),
  error: show("error"),
  info: show("info"),
  dismiss: (id) => toast.dismiss(id),
  /** Muestra "cargando" y lo cambia por el resultado. */
  promise: (p, { loading, ok, error }) => {
    const id = show("info")(loading, { duration: Infinity, icon: <span className="adm-toast-spin" aria-hidden="true" /> });
    return p.then(
      (v) => (notify.ok(typeof ok === "function" ? ok(v) : ok, { id }), v),
      (e) => {
        notify.error(typeof error === "function" ? error(e) : error || e.message, { id });
        throw e;
      },
    );
  },
};

// react-hot-toast pone estilos en línea: los nuestros van por acá (el color del ícono, por CSS).
const STYLE = {
  background: "#fff",
  color: "#10283a",
  border: "1px solid #dce4ea",
  borderRadius: 10,
  boxShadow: "0 6px 20px -8px rgba(16, 40, 58, 0.22)",
  padding: "10px 14px",
  font: "600 14px/1.35 var(--font-body)",
  maxWidth: 380,
};

function useIsPhone() {
  const q = "(max-width: 899px)";
  const [phone, setPhone] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setPhone(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return phone;
}

/** Va una sola vez: abajo a la derecha en la compu, arriba al centro en el celular (abajo están las pestañas). */
export function Notifications() {
  const phone = useIsPhone();
  return <Toaster position={phone ? "top-center" : "bottom-right"} gutter={8} containerClassName="adm-toasts" containerStyle={phone ? { top: "calc(64px + env(safe-area-inset-top))" } : undefined} toastOptions={{ className: "adm-toast", style: STYLE }} />;
}

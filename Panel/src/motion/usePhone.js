import { useEffect, useState } from "react";

const Q = "(max-width: 899px)";

/** true en el celular (barra de abajo), false en la compu (barra lateral). */
export default function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(Q).matches);
  useEffect(() => {
    const m = window.matchMedia(Q);
    const on = () => setPhone(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return phone;
}

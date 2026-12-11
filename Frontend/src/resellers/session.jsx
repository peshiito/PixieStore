import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { revApi } from "./revApi";

// Sesión del revendedor: "loading" mientras pregunta /me, "out" sin sesión, "in" adentro.
const Ctx = createContext(null);

export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: "loading", me: null });

  const refresh = useCallback(async () => {
    try {
      const me = await revApi("/me");
      setState({ status: "in", me });
      return me;
    } catch {
      setState({ status: "out", me: null });
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    await revApi("/auth/logout", { method: "POST" }).catch(() => {});
    setState({ status: "out", me: null });
  }, []);

  useEffect(() => {
    refresh();
    const out = () => setState({ status: "out", me: null });
    const mustChange = () => setState((s) => (s.me ? { ...s, me: { ...s.me, mustChangePassword: true } } : s));
    window.addEventListener("rev:expired", out);
    window.addEventListener("rev:must-change", mustChange);
    return () => {
      window.removeEventListener("rev:expired", out);
      window.removeEventListener("rev:must-change", mustChange);
    };
  }, [refresh]);

  return <Ctx.Provider value={{ ...state, refresh, logout }}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);

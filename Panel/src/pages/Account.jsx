import { useState } from "react";
import { adminApi } from "../adminApi";
import { useMe } from "../AdminApp";
import { Card, ErrorLine, PageHead } from "../ui";

export default function Account() {
  const me = useMe();
  const [f, setF] = useState({ current: "", next: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await adminApi("/auth/password", { method: "POST", body: f });
      setF({ current: "", next: "" });
      setMsg("Listo. Cerramos tus otras sesiones abiertas.");
    } catch (err) {
      setError(err.code === "INVALID_CREDENTIALS" ? "La contraseña actual no es correcta." : err.code === "VALIDATION_ERROR" ? "La nueva necesita al menos 12 caracteres." : err.message);
    }
  };
  const logout = async () => {
    await adminApi("/auth/logout", { method: "POST", body: {} }).catch(() => undefined);
    me.logout();
  };
  return (
    <>
      <PageHead title="Tu cuenta" sub={`${me.name} · ${me.email}`} />
      <Card title="Cambiar contraseña">
        <form className="adm-form" onSubmit={submit}>
          <label className="adm-field"><span>Contraseña actual</span><input type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required /></label>
          <label className="adm-field"><span>Nueva (mín. 12 caracteres)</span><input type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required /></label>
          <ErrorLine error={error} />
          {msg && <p className="adm-ok" role="status">{msg}</p>}
          <button className="adm-btn adm-btn-primary">Cambiar</button>
        </form>
      </Card>
      <button className="adm-btn adm-btn-ghost" onClick={logout}>Cerrar sesión</button>
    </>
  );
}

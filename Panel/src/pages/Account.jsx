import { useState } from "react";
import { adminApi } from "../adminApi";
import { useMe } from "../AdminApp";
import { Card, ErrorLine, PageHead } from "../ui";
import Icon from "../components/Icon";

export default function Account() {
  const me = useMe();
  const [f, setF] = useState({ current: "", next: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setBusy(true);
    try {
      await adminApi("/auth/password", { method: "POST", body: f });
      setF({ current: "", next: "" });
      setMsg("Listo. Cerramos tus otras sesiones abiertas.");
    } catch (err) {
      setError(err.code === "INVALID_CREDENTIALS" ? "La contraseña actual no es correcta." : err.code === "VALIDATION_ERROR" ? "La nueva necesita al menos 12 caracteres." : err.message);
    } finally {
      setBusy(false);
    }
  };
  const logout = async () => {
    await adminApi("/auth/logout", { method: "POST", body: {} }).catch(() => undefined);
    me.logout();
  };
  return (
    <div className="adm-narrow">
      <PageHead title="Tu cuenta" />
      <Card>
        <div className="adm-person-row">
          <span className="adm-avatar" aria-hidden="true">{me.name.charAt(0).toUpperCase()}</span>
          <span className="adm-person-id">
            <strong>{me.name}</strong>
            <small className="mono">{me.email}</small>
          </span>
          <span className="adm-badge tone-info">{me.role === "OWNER" ? "Dueño" : "Ayudante"}</span>
        </div>
      </Card>
      <Card title="Cambiar contraseña" sub="Al cambiarla se cierran tus otras sesiones abiertas.">
        <form className="adm-form" onSubmit={submit}>
          <label className="adm-field"><span>Contraseña actual</span><input type="password" name="current-password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required /></label>
          <label className="adm-field"><span>Nueva (mín. 12 caracteres)</span><input type="password" name="new-password" autoComplete="new-password" minLength={12} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required /></label>
          <ErrorLine error={error} />
          {msg && <p className="adm-ok" role="status">{msg}</p>}
          <button className="adm-btn adm-btn-primary" disabled={busy}>{busy ? "Cambiando…" : "Cambiar contraseña"}</button>
        </form>
      </Card>
      <button className="adm-btn adm-btn-ghost adm-logout-btn" onClick={logout}>
        <Icon name="logout" size={16} /> Cerrar sesión
      </button>
    </div>
  );
}

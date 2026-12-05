import { useState } from "react";
import { adminApi } from "../adminApi";
import { ActionButton, Badge, Card, ErrorLine, PageHead, useLoad } from "../ui";

function Perms({ catalog, value, onChange, disabled }) {
  return (
    <div className="adm-perms">
      {Object.entries(catalog).map(([k, label]) => (
        <label key={k} className="adm-check">
          <input type="checkbox" checked={value.includes(k)} disabled={disabled} onChange={(e) => onChange(e.target.checked ? [...value, k] : value.filter((x) => x !== k))} />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}

function NewMember({ catalog, onDone }) {
  const [f, setF] = useState({ name: "", email: "", password: "", permissions: ["orders.view", "reviews.manage"] });
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await adminApi("/team", { method: "POST", body: f });
      setF({ name: "", email: "", password: "", permissions: ["orders.view", "reviews.manage"] });
      onDone();
    } catch (err) {
      setError(err.code === "VALIDATION_ERROR" ? "Revisá los datos: la contraseña necesita al menos 12 caracteres." : err.message);
    }
  };
  return (
    <Card title="Sumar un ayudante">
      <form className="adm-form" onSubmit={submit}>
        <label className="adm-field"><span>Nombre</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
        <label className="adm-field"><span>Email</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
        <label className="adm-field"><span>Contraseña inicial (mín. 12)</span><input type="password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></label>
        <Perms catalog={catalog} value={f.permissions} onChange={(permissions) => setF({ ...f, permissions })} />
        <ErrorLine error={error} />
        <button className="adm-btn adm-btn-primary">Crear</button>
      </form>
    </Card>
  );
}

export default function Team() {
  const { data, error, reload } = useLoad(() => adminApi("/team"), []);
  const patch = (id, body) => adminApi(`/team/${id}`, { method: "PATCH", body }).then(reload);
  return (
    <>
      <PageHead title="Equipo" sub="Solo el dueño ve esto. Cada ayudante entra con su usuario y ve solo lo que le permitas." />
      <ErrorLine error={error} />
      <div className="adm-stack">
        {data?.members.map((m) => (
          <Card key={m.id} title={m.name} actions={<Badge tone={m.role === "OWNER" ? "info" : m.active ? "ok" : "muted"}>{m.role === "OWNER" ? "Dueño" : m.active ? "Activo" : "Desactivado"}</Badge>}>
            <p className="adm-hint mono">{m.email}</p>
            {m.role !== "OWNER" && (
              <>
                <Perms catalog={data.catalog} value={m.permissions} onChange={(permissions) => patch(m.id, { permissions })} disabled={!m.active} />
                <ActionButton
                  label={m.active ? "Desactivar" : "Reactivar"}
                  confirm={m.active ? "Sí, sacarle el acceso" : undefined}
                  run={() => adminApi(`/team/${m.id}`, { method: "PATCH", body: { active: !m.active } })}
                  onDone={reload}
                  variant="ghost"
                />
              </>
            )}
          </Card>
        ))}
        {data && <NewMember catalog={data.catalog} onDone={reload} />}
      </div>
    </>
  );
}

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Activity from "../team/Activity";
import { PeopleSk } from "../skeleton/pages";
import { adminApi } from "../adminApi";
import { ActionButton, Badge, Card, ErrorLine, PageHead, Tabs, useLoad } from "../ui";
import { notify } from "../lib/notify";
import Checkbox from "../motion/Checkbox";

/** Permisos en lista: una casilla por permiso con su explicación. */
function Perms({ catalog, value, onChange, disabled }) {
  return (
    <div className="adm-perms2">
      {Object.entries(catalog).map(([k, label]) => (
        <label key={k} className={`adm-perm ${value.includes(k) ? "on" : ""}`}>
          <Checkbox checked={value.includes(k)} disabled={disabled} onChange={(e) => onChange(e.target.checked ? [...value, k] : value.filter((x) => x !== k))} />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}

const START = { name: "", email: "", password: "", permissions: ["orders.view", "reviews.manage"] };

function NewMember({ catalog, onDone }) {
  const [f, setF] = useState(START);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await adminApi("/team", { method: "POST", body: f });
      setF(START);
      notify.ok(`Ayudante creado: ${f.name}`);
      onDone();
    } catch (err) {
      setError(err.code === "VALIDATION_ERROR" ? "Revisá los datos: la contraseña necesita al menos 12 caracteres." : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Sumar un ayudante" sub="Entra con su email y esta contraseña; después la puede cambiar en Tu cuenta.">
      <form className="adm-form adm-form-wide" onSubmit={submit}>
        <label className="adm-field"><span>Nombre</span><input name="name" autoComplete="off" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
        <label className="adm-field"><span>Email</span><input type="email" name="email" autoComplete="off" spellCheck={false} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
        <label className="adm-field"><span>Contraseña inicial (mín. 12 caracteres)</span><input type="password" name="new-password" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={12} /></label>
        <fieldset className="adm-fieldset">
          <legend>Qué puede hacer</legend>
          <Perms catalog={catalog} value={f.permissions} onChange={(permissions) => setF({ ...f, permissions })} />
        </fieldset>
        <ErrorLine error={error} />
        <button className="adm-btn adm-btn-primary" disabled={busy}>{busy ? "Creando…" : "Crear ayudante"}</button>
      </form>
    </Card>
  );
}

export default function Team() {
  const { data, error, reload } = useLoad(() => adminApi("/team"), []);
  const [params, setParams] = useSearchParams();
  const tab = params.get("ver") === "actividad" ? "actividad" : "personas";
  const patch = (id, body) =>
    adminApi(`/team/${id}`, { method: "PATCH", body })
      .then(() => notify.ok("Permisos guardados", { id: `perm-${id}` }))
      .catch((e) => notify.error(e.message))
      .then(reload);
  return (
    <>
      <PageHead title="Equipo" sub="Solo el dueño ve esto. Cada ayudante entra con su usuario y ve solo lo que le permitas." />
      <Tabs
        label="Equipo"
        value={tab}
        onChange={(v) => setParams(v === "actividad" ? { ver: v } : {})}
        tabs={[
          { value: "personas", label: "Personas" },
          { value: "actividad", label: "Actividad" },
        ]}
      />
      <ErrorLine error={error} />
      {tab === "actividad" && <Activity members={data?.members ?? []} />}
      {tab === "personas" && (
      <div className="adm-team">
        <Card title="Personas" actions={data && <small>{data.members.length}</small>}>
          <ul className="adm-people">
            {!data && !error && <PeopleSk />}
            {data?.members.map((m) => (
              <li key={m.id}>
                <div className="adm-person-row">
                  <span className={`adm-avatar ${m.role === "OWNER" ? "" : "is-soft"}`} aria-hidden="true">{m.name.charAt(0).toUpperCase()}</span>
                  <span className="adm-person-id">
                    <strong>{m.name}</strong>
                    <small className="mono">{m.email}</small>
                  </span>
                  <Badge tone={m.role === "OWNER" ? "info" : m.active ? "ok" : "muted"} icon={m.role === "OWNER" ? "star" : m.active ? "checkCircle" : "pause"}>
                    {m.role === "OWNER" ? "Dueño" : m.active ? "Activo" : "Desactivado"}
                  </Badge>
                </div>
                {m.role !== "OWNER" && (
                  <details className="adm-person-more">
                    <summary>Permisos ({m.permissions.length})</summary>
                    <Perms catalog={data.catalog} value={m.permissions} onChange={(permissions) => patch(m.id, { permissions })} disabled={!m.active} />
                    <ActionButton
                      label={m.active ? "Desactivar" : "Reactivar"}
                      confirm={m.active ? "Sí, sacarle el acceso" : undefined}
                      run={() => adminApi(`/team/${m.id}`, { method: "PATCH", body: { active: !m.active } })}
                      done={m.active ? `${m.name} ya no puede entrar` : `${m.name} puede volver a entrar`}
                      onDone={reload}
                      variant="ghost"
                    />
                  </details>
                )}
              </li>
            ))}
          </ul>
        </Card>
        {data && <NewMember catalog={data.catalog} onDone={reload} />}
      </div>
      )}
    </>
  );
}

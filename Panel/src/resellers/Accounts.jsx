import { InCardRowsSk } from "../skeleton/pages";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { agoShort } from "../format";
import { Badge, Card, ErrorLine, PageHead, useLoad } from "../ui";
import { useMe } from "../AdminApp";
import { notify } from "../lib/notify";
import Icon from "../components/Icon";
import { accountState } from "./common";
import AccountForm from "./AccountForm";
import TempPassword from "./TempPassword";

/** Cuentas de revendedores: lista con saldo y actividad, y el alta de una nueva. */
export default function Accounts() {
  const me = useMe();
  const go = useNavigate();
  const { data, error, reload } = useLoad(() => adminApi("/resellers"), []);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState(null);
  const list = (data?.resellers ?? []).filter((r) => `${r.name} ${r.username} ${r.whatsapp}`.toLowerCase().includes(q.trim().toLowerCase()));
  const total = (data?.resellers ?? []).reduce((s, r) => s + r.balanceArs, 0);
  const create = async (body) => {
    const out = await adminApi("/resellers", { method: "POST", body });
    notify.ok(`Cuenta creada: ${body.username}`);
    setCreated({ reseller: { ...body, id: out.id, username: out.username }, password: out.tempPassword });
    setAdding(false);
    reload();
  };
  return (
    <>
      <PageHead title="Cuentas" sub={data ? `${data.resellers.length} ${data.resellers.length === 1 ? "revendedor" : "revendedores"} · ${money(total)} de saldo cargado` : " "}>
        {me.can("resellers.manage") && !adding && (
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> Nueva cuenta
          </button>
        )}
      </PageHead>
      {created && <TempPassword reseller={created.reseller} password={created.password} onClose={() => setCreated(null)} />}
      {adding && (
        <Card title="Nueva cuenta de revendedor" sub="Se crea con una contraseña temporal que le pasás por WhatsApp." actions={<button type="button" className="adm-btn adm-btn-ghost" onClick={() => setAdding(false)}>Cancelar</button>}>
          <AccountForm onSubmit={create} submitLabel="Crear cuenta" busyLabel="Creando…" />
        </Card>
      )}
      <ErrorLine error={error} />
      <section className="adm-card adm-table-card2">
        <div className="adm-rs-search">
          <form className="adm-searchbox" role="search" onSubmit={(e) => e.preventDefault()}>
            <Icon name="search" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre, usuario o WhatsApp…" aria-label="Buscar revendedor" autoComplete="off" spellCheck={false} />
          </form>
        </div>
        {!data && !error && <InCardRowsSk rows={3} cols={[150, 80, 60, 80, 90, 90]} label="Cargando las cuentas…" />}
        {data && !data.resellers.length && <p className="adm-empty-box">Todavía no hay revendedores. Creá la primera cuenta con “Nueva cuenta”.</p>}
        {data && data.resellers.length > 0 && !list.length && <p className="adm-empty-box">Nadie coincide con “{q}”.</p>}
        {list.length > 0 && (
          <table className="adm-dtable adm-rs-accounts adm-rs-cards">
            <thead>
              <tr>
                <th>Revendedor</th>
                <th className="num">Saldo</th>
                <th className="num">Compras 30 días</th>
                <th className="num">Gastado 30 días</th>
                <th>Última compra</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const st = accountState(r);
                return (
                  <tr key={r.id} onClick={() => go(`/revendedores/cuentas/${r.id}`)}>
                    <td data-label="Revendedor">
                      <Link to={`/revendedores/cuentas/${r.id}`} className="adm-code-link" onClick={(e) => e.stopPropagation()}>
                        {r.name}
                      </Link>
                      <small className="mono">{r.username}</small>
                    </td>
                    <td data-label="Saldo" className="num mono adm-strong-cell">{money(r.balanceArs)}</td>
                    <td data-label="Compras 30 días" className="num mono">{r.orders30d}</td>
                    <td data-label="Gastado 30 días" className="num mono">{money(r.spent30dArs)}</td>
                    <td data-label="Última compra" className="muted">{r.lastOrderAt ? agoShort(r.lastOrderAt) : "—"}</td>
                    <td data-label="Estado">
                      <Badge tone={st.tone} icon={st.icon}>{st.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

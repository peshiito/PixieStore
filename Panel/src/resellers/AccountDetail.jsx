import { ResellerSk } from "../skeleton/pages";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { adminApi, money } from "../adminApi";
import { agoShort } from "../format";
import { ActionButton, Badge, Card, ErrorLine, PageHead, useLoad } from "../ui";
import { useMe } from "../AdminApp";
import { notify } from "../lib/notify";
import Icon from "../components/Icon";
import { accountState, waTo } from "./common";
import AccountForm from "./AccountForm";
import BalanceCard from "./BalanceCard";
import Movements from "./Movements";
import TempPassword from "./TempPassword";

/** Una cuenta: estado, saldo (cargar/ajustar/retirar), movimientos, datos y acciones. */
export default function AccountDetail() {
  const { id } = useParams();
  const me = useMe();
  const { data, error, reload } = useLoad(() => adminApi(`/resellers/${id}`), [id]);
  const [temp, setTemp] = useState(null);
  const [moves, setMoves] = useState(0);
  const r = data?.reseller;
  const manage = me.can("resellers.manage");
  const state = r ? accountState(r) : null;
  const refresh = () => {
    reload();
    setMoves((n) => n + 1);
  };
  return (
    <>
      <Link to="/revendedores/cuentas" className="adm-back2">
        <Icon name="chevronL" size={16} /> Cuentas
      </Link>
      <ErrorLine error={error} />
      {!r && !error && <ResellerSk />}
      {r && (
        <>
          <PageHead title={r.name} sub={`${r.username} · ${r.lastOrderAt ? `última compra ${agoShort(r.lastOrderAt)}` : "todavía no compró"}`}>
            <Badge tone={state.tone} icon={state.icon}>{state.label}</Badge>
          </PageHead>
          {temp && <TempPassword reseller={r} password={temp} onClose={() => setTemp(null)} />}
          <div className="adm-rs-detail">
            <div className="adm-rs-col">
              <BalanceCard r={r} canMove={me.can("resellers.balance")} onDone={refresh} />
              <Movements id={r.id} refreshKey={moves} />
            </div>
            <div className="adm-rs-col">
              <Card title="Contacto" className="o-2">
                <dl className="adm-kvs">
                  <div className="adm-kv"><dt>WhatsApp</dt><dd><a className="adm-link" href={waTo(r.whatsapp, `Hola ${r.name.split(" ")[0]}`)} target="_blank" rel="noreferrer">{r.whatsapp}</a></dd></div>
                  <div className="adm-kv"><dt>Email</dt><dd>{r.email || "—"}</dd></div>
                  <div className="adm-kv"><dt>Binance</dt><dd>{r.binanceName || "Sin cargar"}</dd></div>
                  <div className="adm-kv"><dt>Compras 30 días</dt><dd className="mono">{r.orders30d} · {money(r.spent30dArs)}</dd></div>
                </dl>
                {r.notes && <p className="adm-rs-note">{r.notes}</p>}
                <Link to={`/revendedores/pedidos?resellerId=${r.id}`} className="adm-link">Ver sus pedidos →</Link>
              </Card>
              {manage && (
                <Card title="Acciones" className="o-3">
                  <div className="adm-rs-acts">
                    <ActionButton
                      label={r.active ? "Pausar cuenta" : "Reanudar cuenta"}
                      confirm={r.active ? "Sí, pausar (cierra su sesión)" : undefined}
                      run={() => adminApi(`/resellers/${r.id}/${r.active ? "pause" : "resume"}`, { method: "POST", body: {} })}
                      done={r.active ? `${r.name} quedó pausado: no puede entrar ni comprar` : `${r.name} puede volver a comprar`}
                      onDone={reload}
                      variant="ghost"
                    />
                    <ActionButton
                      label="Contraseña nueva"
                      confirm="Sí, generar una temporal"
                      run={async () => setTemp((await adminApi(`/resellers/${r.id}/password`, { method: "POST", body: {} })).tempPassword)}
                      done="Contraseña temporal generada"
                      onDone={reload}
                      variant="ghost"
                    />
                  </div>
                  <p className="adm-hint">Pausar congela el saldo y cierra su sesión. La contraseña nueva le pide cambiarla al entrar.</p>
                </Card>
              )}
              {manage && (
                <Card title="Datos" className="o-5">
                  <AccountForm
                    key={r.id}
                    initial={r}
                    submitLabel="Guardar cambios"
                    busyLabel="Guardando…"
                    onSubmit={async (body) => {
                      await adminApi(`/resellers/${r.id}`, { method: "PATCH", body });
                      notify.ok("Datos guardados");
                      reload();
                    }}
                  />
                </Card>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}

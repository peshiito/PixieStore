import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { adminApi, dateTime, money } from "../adminApi";
import { CardsSk } from "../skeleton/pages";
import { ITEM } from "../motion/list";
import { ActionButton, Badge, Copy, EmptyBox, ErrorLine, PageHead, Tabs, useLoad } from "../ui";
import Icon from "../components/Icon";

const STATE = {
  PENDING: ["info", "loader", "Buscando en Binance"],
  NOT_FOUND: ["warn", "clock", "No apareció"],
  REVIEW: ["warn", "alert", "Para revisar"],
  CREDITED: ["ok", "checkCircle", "Acreditada"],
  REJECTED: ["bad", "xCircle", "Rechazada"],
};
const usdt = (n) => (n == null ? "—" : `${Number(n).toLocaleString("es-AR", { minimumFractionDigits: 2 })} USDT`);
const same = (a, b) => (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();

/** Revendedores → Cargas: cargas de saldo por Binance; las que no se acreditaron solas las decide Ezequiel. */
export default function Topups() {
  const [tab, setTab] = useState("review");
  const { data, error, reload } = useLoad(() => adminApi(`/resellers/topups?status=${tab}`), [tab]);
  const list = data?.topups;
  return (
    <>
      <PageHead
        title="Cargas por Binance"
        sub="Los revendedores mandan USDT a tu Binance e informan la operación. Si pagó su cuenta y el monto coincide, se acredita sola; si no, la decidís acá."
      >
        <Link to="/revendedores/precios" className="adm-btn adm-btn-ghost">
          Binance ID y carga mínima
        </Link>
      </PageHead>
      <Tabs
        label="Cargas"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "review", label: "Para revisar", count: tab === "review" ? list?.length : 0 },
          { value: "pending", label: "Buscando" },
          { value: "credited", label: "Acreditadas" },
          { value: "rejected", label: "Rechazadas" },
        ]}
      />
      <ErrorLine error={error} />
      {!data && !error && <CardsSk count={2} label="Cargando las cargas…" />}
      {list && !list.length && <EmptyBox title={tab === "review" ? "No hay cargas para revisar" : "No hay cargas acá"}>{tab === "review" && "Las que no se acrediten solas (otra cuenta, otro monto o que no aparezcan) van a aparecer acá."}</EmptyBox>}
      <ul className="adm-stack">
        <AnimatePresence initial={false} mode="popLayout">
          {list?.map((t) => (
            <m.li {...ITEM} key={t.id} className="adm-card adm-topup">
              <TopupCard t={t} onDone={reload} />
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}

function TopupCard({ t, onDone }) {
  const [tone, icon, label] = STATE[t.status] ?? STATE.PENDING;
  const open = ["REVIEW", "NOT_FOUND", "PENDING"].includes(t.status);
  const payerOk = !t.payerName || same(t.payerName, t.expectedPayer);
  return (
    <>
      <header className="adm-revo-head">
        <Link to={`/revendedores/cuentas/${t.reseller.id}`} className="adm-topup-who">
          {t.reseller.name} <span className="mono">@{t.reseller.username}</span>
        </Link>
        <Badge tone={tone} icon={icon}>
          {label}
        </Badge>
        <span className="adm-deadline">{dateTime(t.createdAt)}</span>
      </header>
      {t.reason && t.status !== "CREDITED" && (
        <p className="adm-topup-why">
          <Icon name="info" size={15} /> {t.reason}
        </p>
      )}
      <dl className="adm-facts">
        <div>
          <dt>Operación</dt>
          <dd>
            <Copy value={t.reference} />
          </dd>
        </div>
        <div>
          <dt>Dijo que mandó</dt>
          <dd className="mono">{usdt(t.usdt)}</dd>
        </div>
        <div>
          <dt>Llegó a tu Binance</dt>
          <dd className={`mono ${t.receivedUsdt != null && Math.abs(t.receivedUsdt - t.usdt) > 0.01 ? "is-bad" : ""}`}>{t.receivedUsdt != null ? `${usdt(t.receivedUsdt)}${t.currency && t.currency !== "USDT" ? ` (${t.currency})` : ""}` : "—"}</dd>
        </div>
        <div>
          <dt>Pagó</dt>
          <dd className={payerOk ? "" : "is-bad"}>
            {t.payerName ?? "—"} <small className="adm-muted">· su Binance: {t.expectedPayer}</small>
          </dd>
        </div>
        <div>
          <dt>Dólar congelado</dt>
          <dd className="mono">{money(t.usdRate)}</dd>
        </div>
        <div>
          <dt>{t.status === "CREDITED" ? "Acreditado" : "Equivale a"}</dt>
          <dd className="mono">{money(t.status === "CREDITED" ? t.creditedArs : Math.round((t.receivedUsdt ?? t.usdt) * t.usdRate))}</dd>
        </div>
      </dl>
      {open && <Decide t={t} onDone={onDone} />}
    </>
  );
}

/** Acreditar (con el monto que decide Ezequiel) o rechazar con motivo. */
function Decide({ t, onDone }) {
  const suggested = Math.round((t.receivedUsdt ?? t.usdt) * t.usdRate);
  const [amount, setAmount] = useState(String(suggested));
  const [reason, setReason] = useState("");
  const n = Number(amount) || 0;
  return (
    <div className="adm-topup-act">
      <label className="adm-money">
        <span>$</span>
        <input inputMode="numeric" aria-label="Pesos a acreditar" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
      </label>
      <ActionButton
        label="Acreditar"
        confirm={`Sí, acreditar ${money(n)}`}
        done={`Acreditaste ${money(n)} a ${t.reseller.name}`}
        run={() => {
          if (!n) throw new Error("Poné cuánto acreditar");
          return adminApi(`/resellers/topups/${t.id}/credit`, { method: "POST", body: { amountArs: n } });
        }}
        onDone={onDone}
      />
      <span className="adm-topup-sep" aria-hidden="true" />
      <input className="adm-topup-reason" placeholder="Motivo para rechazar (lo ve el revendedor)…" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Motivo del rechazo" />
      <ActionButton
        label="Rechazar"
        variant="ghost"
        confirm="Sí, rechazar"
        done="Carga rechazada"
        run={() => {
          if (reason.trim().length < 3) throw new Error("Escribí el motivo del rechazo");
          return adminApi(`/resellers/topups/${t.id}/reject`, { method: "POST", body: { reason: reason.trim() } });
        }}
        onDone={onDone}
      />
    </div>
  );
}

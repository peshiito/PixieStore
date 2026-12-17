import { useCallback, useEffect, useState } from "react";
import { money, revApi, usdtFmt } from "./revApi";
import { openTopup } from "./topups";
import { useSession } from "./session";
import { ago, greeting, today, useCountUp, useWide } from "./ui";
import Icon from "../components/Icon";
import BuyPanel from "./BuyPanel";
import Activity from "./Activity";
import TopupList from "./TopupList";

const MOVE = { TOPUP: "Carga de saldo", PURCHASE: "Compra", REFUND: "Devolución", ADJUSTMENT: "Ajuste", WITHDRAWAL: "Retiro de saldo" };

// Inicio: saludo, saldo (lo más importante, arriba de todo), comprar y la actividad reciente.
export default function Dashboard() {
  const { me } = useSession();
  const [wallet, setWallet] = useState(null);
  const [tick, setTick] = useState(0);
  const wide = useWide();

  const loadWallet = useCallback(() => revApi("/wallet").then(setWallet).catch(() => {}), []);
  useEffect(() => {
    loadWallet();
    // Ezequiel puede cargarle saldo mientras tiene la página abierta.
    const t = setInterval(loadWallet, 30_000);
    const onShow = () => document.visibilityState === "visible" && loadWallet();
    document.addEventListener("visibilitychange", onShow);
    // Compra hecha desde la hoja del celular.
    const onBought = () => {
      loadWallet();
      setTick((n) => n + 1);
    };
    window.addEventListener("rev:bought", onBought);
    window.addEventListener("rev:topped", loadWallet);
    return () => {
      window.removeEventListener("rev:topped", loadWallet);
      clearInterval(t);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("rev:bought", onBought);
    };
  }, [loadWallet]);

  const first = me?.name?.split(" ")[0] ?? "";
  return (
    <div className="rs-wrap rs-dash">
      <header className="rs-hello rs-in" style={{ "--i": 0 }}>
        <p className="rs-date">{today()}</p>
        <h1 className="rs-hello-t">
          {greeting()}, <span translate="no">{first}</span>
        </h1>
      </header>
      <Balance wallet={wallet} />
      <div className="rs-in rs-dash-topups" style={{ "--i": 2 }}>
        <TopupList limit={3} recentOnly onCredited={loadWallet} />
      </div>
      <div className="rs-dash-grid">
        {wide && <BuyPanel balance={wallet?.balanceArs ?? null} />}
        <Activity refreshKey={tick} onSettled={loadWallet} />
      </div>
    </div>
  );
}

function Balance({ wallet }) {
  const amount = useCountUp(wallet?.balanceArs ?? null);
  const last = wallet?.movements?.[0];
  return (
    <section className="rs-balance rs-in" style={{ "--i": 1 }} aria-labelledby="saldo-t">
      <div className="rs-balance-main">
        <p className="rs-kicker" id="saldo-t">
          Saldo disponible
        </p>
        <p className="rs-amount" aria-live="polite">
          {wallet ? (
            <>
              <span className="rs-amount-sign">$</span>
              {money(amount).replace(/^\$\s?/, "")}
            </>
          ) : (
            <span className="rs-sk rs-sk-amount" />
          )}
        </p>
        <p className="rs-usdt">
          {wallet?.usdt != null ? (
            <span className="rs-pill">
              ≈ {usdtFmt(wallet.usdt)} USDT <span className="rs-pill-sep">·</span> dólar {money(wallet.usdRate)}
            </span>
          ) : wallet ? (
            <span className="rs-pill">Referencia en USDT no disponible</span>
          ) : null}
        </p>
      </div>
      <div className="rs-balance-side">
        {last && (
          <p className="rs-lastmove">
            <span>Último movimiento</span>
            <strong className={last.amountArs >= 0 ? "pos" : ""}>
              {last.amountArs >= 0 ? "+" : "−"}
              {money(Math.abs(last.amountArs))}
            </strong>
            <small>
              {MOVE[last.type] ?? "Movimiento"} · {ago(last.createdAt)}
            </small>
          </p>
        )}
        <button type="button" className="rs-btn rs-btn-main rs-topup" onClick={() => openTopup()}>
          <Icon name="plus" size={18} stroke={2.6} /> Cargar saldo
        </button>
        <small className="rs-note">Con USDT por Binance. Se acredita solo.</small>
      </div>
    </section>
  );
}

import { useCallback, useEffect, useState } from "react";
import Icon from "../components/Icon";
import { money, revApi, usdtFmt, waLink } from "./revApi";
import { useSession } from "./session";
import BuyPanel from "./BuyPanel";
import LastOrder from "./LastOrder";

// Inicio del revendedor: saldo grande a la izquierda (arriba en el celular) y la compra al lado.
export default function Dashboard() {
  const { me } = useSession();
  const [wallet, setWallet] = useState(null);
  const [last, setLast] = useState(null);

  const loadWallet = useCallback(() => revApi("/wallet").then(setWallet).catch(() => {}), []);
  useEffect(() => {
    loadWallet();
    // Ezequiel puede cargarle saldo mientras tiene la página abierta.
    const t = setInterval(loadWallet, 30_000);
    const onFocus = () => document.visibilityState === "visible" && loadWallet();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [loadWallet]);

  const bought = (order) => {
    setLast(order.code);
    loadWallet();
  };

  return (
    <div className="rs-wrap rs-dash">
      <aside className="rs-side">
        <Balance wallet={wallet} name={me?.name} />
        {last && <LastOrder code={last} onSettled={loadWallet} />}
      </aside>
      <BuyPanel balance={wallet?.balanceArs ?? null} onBought={bought} />
    </div>
  );
}

function Balance({ wallet, name }) {
  const ready = wallet !== null;
  return (
    <section className="rs-card rs-balance" aria-labelledby="saldo-t">
      <p className="rs-kicker" id="saldo-t">
        Tu saldo
      </p>
      <p className="rs-amount" aria-live="polite">
        {ready ? (
          <>
            <span className="rs-amount-sign">$</span>
            <span>{money(wallet.balanceArs).replace(/^\$\s?/, "")}</span>
          </>
        ) : (
          <span className="rs-sk rs-sk-amount" />
        )}
      </p>
      <p className="rs-usdt">
        {ready && wallet.usdt !== null ? (
          <>
            ≈ <strong>{usdtFmt(wallet.usdt)} USDT</strong> al dólar de hoy ({money(wallet.usdRate)})
          </>
        ) : ready ? (
          "Referencia en USDT no disponible ahora"
        ) : (
          <span className="rs-sk rs-sk-line" />
        )}
      </p>
      <a className="rs-btn rs-btn-ghost rs-topup" href={waLink(`Hola Eze, quiero cargar saldo de revendedor. Soy ${name ?? ""}.`)} target="_blank" rel="noreferrer">
        <Icon name="plus" size={18} stroke={2.4} /> Cargar saldo
      </a>
      <p className="rs-note">Por ahora la carga la hace Ezequiel: escribile y aparece acá cuando se acredita.</p>
    </section>
  );
}

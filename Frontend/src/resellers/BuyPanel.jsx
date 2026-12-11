import { useEffect, useState } from "react";
import Icon from "../components/Icon";
import { notify } from "../lib/notify";
import { money, PLAYER_ID, revApi } from "./revApi";
import PlayerField, { usePlayerCheck } from "./PlayerField";

const MAX_QTY = 10;
const nf = new Intl.NumberFormat("es-AR");

// Comprar: ID del jugador → paquete → cantidad → confirmar (dos toques, porque descuenta saldo).
export default function BuyPanel({ balance, onBought }) {
  const [packs, setPacks] = useState(null);
  const [playerId, setPlayerId] = useState("");
  const [pick, setPick] = useState(null);
  const [qty, setQty] = useState(1);
  const [arm, setArm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const player = usePlayerCheck(playerId);

  const loadPacks = () => revApi("/packages").then((r) => setPacks(r.packages)).catch(() => setPacks((p) => p ?? []));
  useEffect(() => {
    loadPacks();
  }, []);

  const pack = packs?.find((p) => p.id === pick && p.available) ?? null;
  const total = pack ? pack.priceArs * qty : 0;
  const short = pack && balance !== null && total > balance ? total - balance : 0;
  const idOk = PLAYER_ID.test(playerId.trim()) && player.status !== "invalid" && player.status !== "checking";
  const needsCheck = player.status === "unverifiable" || player.status === "unavailable";
  const ready = pack && idOk && !short && (!needsCheck || player.checked);

  // Cualquier cambio desarma la confirmación: lo que se confirma es lo que se ve.
  useEffect(() => setArm(false), [pick, qty, playerId, player.checked]);
  useEffect(() => setError(""), [pick, qty, playerId]);

  async function buy() {
    if (!ready || busy) return;
    if (!arm) return setArm(true);
    setBusy(true);
    try {
      const body = { packageId: pack.id, qty, playerId: playerId.trim(), idChecked: player.checked };
      const order = await revApi("/orders", { method: "POST", body });
      notify.ok(`Compra ${order.code} en camino`);
      onBought(order);
      setQty(1);
      setArm(false);
    } catch (e) {
      if (e.code === "PACKAGE_UNAVAILABLE") loadPacks();
      setError(e.code === "INSUFFICIENT_BALANCE" ? "No te alcanza el saldo para esta compra." : e.message);
      setArm(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rs-card rs-buy" aria-labelledby="comprar-t">
      <h1 className="rs-h1" id="comprar-t">
        Comprar diamantes
      </h1>
      <PlayerField value={playerId} onChange={setPlayerId} player={player} />

      <fieldset className="rs-packs" aria-label="Paquete">
        <legend className="rs-label">Paquete</legend>
        {packs === null
          ? Array.from({ length: 6 }, (_, i) => <span key={i} className="rs-pack rs-sk" />)
          : packs.map((p) => (
              <label key={p.id} className={`rs-pack ${pick === p.id ? "on" : ""} ${p.available ? "" : "off"}`}>
                <input type="radio" name="pack" value={p.id} checked={pick === p.id} disabled={!p.available} onChange={() => setPick(p.id)} />
                <span className="rs-pack-gem">
                  <Icon name="gem" size={16} />
                </span>
                <span className="rs-pack-d">{nf.format(p.diamonds)}</span>
                <span className="rs-pack-p">{p.available ? money(p.priceArs) : "Sin stock"}</span>
              </label>
            ))}
        {packs?.length === 0 && <p className="rs-muted">Todavía no hay paquetes para revendedores. Consultale a Ezequiel.</p>}
      </fieldset>

      <div className="rs-qty-row">
        <span className="rs-label" id="qty-l">
          Cantidad
        </span>
        <div className="rs-stepper" role="group" aria-labelledby="qty-l">
          <button type="button" aria-label="Uno menos" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
            <Icon name="minus" size={16} stroke={2.6} />
          </button>
          <output aria-live="polite">{qty}</output>
          <button type="button" aria-label="Uno más" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY}>
            <Icon name="plus" size={16} stroke={2.6} />
          </button>
        </div>
      </div>

      <dl className="rs-sum">
        <div>
          <dt>Total</dt>
          <dd>{pack ? money(total) : "—"}</dd>
        </div>
        <div>
          <dt>Te queda</dt>
          <dd className={short ? "neg" : ""}>{pack && balance !== null ? money(balance - total) : "—"}</dd>
        </div>
      </dl>
      {short > 0 && <p className="rs-error">Te faltan {money(short)}. Cargá saldo para hacer esta compra.</p>}
      <p className="rs-error" role="alert">
        {error}
      </p>
      <button className={`rs-btn rs-btn-main rs-buy-btn ${arm ? "armed" : ""}`} onClick={buy} disabled={!ready || busy}>
        {busy
          ? "Comprando…"
          : arm
            ? `Confirmar ${money(total)}`
            : pack
              ? `Comprar ${nf.format(pack.diamonds * qty)} diamantes`
              : "Elegí un paquete"}
      </button>
      {arm && !busy && <p className="rs-hint rs-center">
          Tocá de nuevo para cargar al ID <strong translate="no">{playerId.trim()}</strong>. Se descuenta de tu saldo.
        </p>}
    </section>
  );
}

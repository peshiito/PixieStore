import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import { money, PLAYER_ID, revApi, waLink } from "./revApi";
import { useSession } from "./session";
import { WaIcon } from "./ui";
import PlayerField, { usePlayerCheck } from "./PlayerField";

const MAX_QTY = 10;
const nf = new Intl.NumberFormat("es-AR");

// Comprar: ID del jugador → paquete → cantidad → confirmar (dos toques, porque descuenta saldo).
export default function BuyPanel({ balance, onBought }) {
  // "Repetir" desde Mis pedidos llega con ?id=&pack=&qty= y deja la compra armada.
  const [params] = useSearchParams();
  const [packs, setPacks] = useState(null);
  const [playerId, setPlayerId] = useState(() => (PLAYER_ID.test(params.get("id") ?? "") ? params.get("id") : ""));
  const [pick, setPick] = useState(() => params.get("pack"));
  const [qty, setQty] = useState(() => Math.min(MAX_QTY, Math.max(1, Number(params.get("qty")) || 1)));
  const [arm, setArm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const player = usePlayerCheck(playerId);
  const { me } = useSession();
  // Cuánto le falta para un paquete con la cantidad elegida (0 = le alcanza o todavía no se sabe el saldo).
  const missing = (p) => (balance === null ? 0 : Math.max(0, p.priceArs * qty - balance));

  // Desde el agradecimiento: "Repetir para otro ID" (mismo paquete y cantidad) o "Comprar otra cosa".
  useEffect(() => {
    const onRepeat = (e) => {
      setPlayerId("");
      setPick(e.detail?.pack ?? null);
      setQty(e.detail?.qty ?? 1);
      document.getElementById("comprar-t")?.scrollIntoView({ block: "start", behavior: "smooth" });
      setTimeout(() => document.querySelector(".rs-buy input")?.focus({ preventScroll: true }), 300);
    };
    window.addEventListener("rev:repeat", onRepeat);
    return () => window.removeEventListener("rev:repeat", onRepeat);
  }, []);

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
      // Abre el agradecimiento (Thanks.jsx) y recarga saldo y actividad.
      window.dispatchEvent(new CustomEvent("rev:bought", { detail: order }));
      onBought?.(order);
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
    <section className="rs-card rs-buy rs-in" style={{ "--i": 2 }} aria-labelledby="comprar-t">
      <h2 className="rs-h2" id="comprar-t">
        Nueva compra
      </h2>
      <Step n="1" title="ID del jugador">
        <PlayerField value={playerId} onChange={setPlayerId} player={player} />
      </Step>

      <Step n="2" title="Paquete">
        <fieldset className="rs-packs">
          <legend className="sr-only">Paquete</legend>
          {packs === null
            ? Array.from({ length: 6 }, (_, i) => <span key={i} className="rs-pack rs-sk" />)
            : packs.map((p) => (
                <label key={p.id} className={`rs-pack ${pick === p.id ? "on" : ""} ${p.available ? "" : "off"} ${p.available && missing(p) ? "short" : ""}`}>
                  <input type="radio" name="pack" value={p.id} checked={pick === p.id} disabled={!p.available} onChange={() => setPick(p.id)} />
                  <span className="rs-pack-top">
                    <img src="/diamantes.webp" alt="" width="48" height="48" loading="lazy" />
                    <span className="rs-pack-dot" aria-hidden="true">
                      <Icon name="check" size={12} stroke={3} />
                    </span>
                  </span>
                  <span className="rs-pack-d">
                    {nf.format(p.diamonds)} <small>diamantes</small>
                  </span>
                  <span className="rs-pack-foot">
                    {p.available ? (
                      <>
                        <span className="rs-pack-p">{money(p.priceArs)}</span>
                        {missing(p) > 0 && <span className="rs-pack-miss">Faltan {money(missing(p))}</span>}
                      </>
                    ) : (
                      <span className="rs-pack-out" title="Se repone en un rato">
                        <Icon name="clock" size={12} stroke={2.4} /> Sin stock
                      </span>
                    )}
                  </span>
                  {p.popular && p.available && <span className="rs-pack-tag">Más pedido</span>}
                </label>
              ))}
          {packs?.length === 0 && <p className="rs-muted">Todavía no hay paquetes para revendedores. Consultale a Ezequiel.</p>}
        </fieldset>
      </Step>

      <Step n="3" title="Cantidad" inline>
        <div className="rs-stepper" role="group" aria-label="Cantidad">
          <button type="button" aria-label="Uno menos" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
            <Icon name="minus" size={16} stroke={2.6} />
          </button>
          <output aria-live="polite">{qty}</output>
          <button type="button" aria-label="Uno más" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY}>
            <Icon name="plus" size={16} stroke={2.6} />
          </button>
        </div>
      </Step>

      <div className="rs-checkout">
        <dl className="rs-sum">
          <div>
            <dt>Total</dt>
            <dd>{pack ? money(total) : "—"}</dd>
          </div>
          <div>
            <dt>Saldo después</dt>
            <dd className={short ? "neg" : ""}>{pack && balance !== null ? money(balance - total) : "—"}</dd>
          </div>
        </dl>
        {short > 0 && (
          <div className="rs-short" role="status">
            <div>
              <strong>Saldo insuficiente</strong>
              <span>
                Te faltan <b>{money(short)}</b> para esta compra.
              </span>
            </div>
            <a
              className="rs-btn rs-btn-wa rs-short-btn"
              href={waLink(`Hola Eze, quiero cargar saldo de revendedor (me faltan ${money(short)}). Soy ${me?.name ?? ""}.`)}
              target="_blank"
              rel="noreferrer"
            >
              <WaIcon size={16} /> Cargar saldo
            </a>
          </div>
        )}
        <p className="rs-error" role="alert">
          {error}
        </p>
        <button className={`rs-btn rs-btn-main rs-buy-btn ${arm ? "armed" : ""}`} onClick={buy} disabled={!ready || busy}>
          {busy ? "Comprando…" : arm ? `Confirmar ${money(total)}` : pack ? `Comprar ${nf.format(pack.diamonds * qty)} diamantes` : "Elegí un paquete"}
        </button>
        {arm && !busy && (
          <p className="rs-hint rs-center">
            Tocá de nuevo para cargar al ID <strong translate="no">{playerId.trim()}</strong>. Se descuenta de tu saldo.
          </p>
        )}
      </div>
    </section>
  );
}

function Step({ n, title, inline, children }) {
  return (
    <div className={`rs-step ${inline ? "rs-step-inline" : ""}`}>
      <p className="rs-step-t">
        <span className="rs-step-n">{n}</span> {title}
      </p>
      {children}
    </div>
  );
}

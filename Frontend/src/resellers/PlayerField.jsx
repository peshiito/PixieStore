import { useEffect, useState } from "react";
import { PLAYER_ID, revApi } from "./revApi";

/** Consulta el ID al dejar de escribir: valid (con nick) | invalid | unverifiable | unavailable. */
export function usePlayerCheck(raw) {
  const id = raw.trim();
  const [state, setState] = useState({ status: "idle", name: null });
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    setChecked(false);
    if (!PLAYER_ID.test(id)) return setState({ status: "idle", name: null });
    let alive = true;
    setState({ status: "checking", name: null });
    const t = setTimeout(() => {
      revApi("/players/verify", { method: "POST", body: { playerId: id } })
        .then((r) => alive && setState({ status: r.status, name: r.name ?? null }))
        .catch(() => alive && setState({ status: "unavailable", name: null }));
    }, 600);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id]);
  return { ...state, checked, setChecked };
}

export default function PlayerField({ value, onChange, player }) {
  const id = value.trim();
  const badFormat = id.length > 0 && !/^\d*$/.test(id);
  const needsCheck = player.status === "unverifiable" || player.status === "unavailable";
  return (
    <div className="rs-player">
      <label className="rs-field">
        <span className="rs-label">ID del jugador</span>
        <input
          name="playerId"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          placeholder="Ej.: 123456789…"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\s/g, ""))}
          aria-invalid={badFormat || player.status === "invalid"}
          aria-describedby="player-state"
        />
      </label>
      <p id="player-state" className={`rs-pstate is-${badFormat ? "invalid" : player.status}`} aria-live="polite">
        {badFormat
          ? "El ID tiene solo números."
          : {
              idle: "Entre 6 y 12 números. Lo ves en el perfil de Free Fire.",
              checking: "Buscando la cuenta…",
              valid: `✓ Cuenta: ${player.name}`,
              invalid: "Ese ID no existe en Free Fire. Revisalo.",
              unverifiable: "Free Fire no deja confirmar la cuenta. Revisá el ID antes de comprar.",
              unavailable: "No pudimos confirmar la cuenta ahora. Revisá el ID antes de comprar.",
            }[player.status]}
      </p>
      {needsCheck && (
        <label className="rs-check">
          <input type="checkbox" checked={player.checked} onChange={(e) => player.setChecked(e.target.checked)} />
          <span>
            Revisé el ID <strong translate="no">{id}</strong> y es el correcto
          </span>
        </label>
      )}
    </div>
  );
}

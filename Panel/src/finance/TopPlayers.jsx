import { money } from "../adminApi";

/** Mejores clientes: ID tapado (con sus 2 primeros números en un círculo), pedidos y total. */
export default function TopPlayers({ players }) {
  if (!players.length) return <p className="adm-muted">Sin ventas en este período.</p>;
  return (
    <ol className="adm-players">
      {players.slice(0, 5).map((p) => (
        <li key={p.player}>
          <span className="adm-avatar is-soft mono" aria-hidden="true">{p.player.slice(0, 2)}</span>
          <span className="adm-players-id">
            <span className="mono">{p.player}</span>
            <small>{p.orders} {p.orders === 1 ? "pedido" : "pedidos"}</small>
          </span>
          <strong className="mono">{money(p.spent)}</strong>
        </li>
      ))}
    </ol>
  );
}

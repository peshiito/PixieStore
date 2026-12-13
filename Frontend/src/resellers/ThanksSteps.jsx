import Icon from "../components/Icon";

const GEMS = Array.from({ length: 10 }, (_, i) => i);

/** Compra hecha → cargando N de M → entregada (o saldo devuelto), con festejo al entregarse. */
export default function ThanksSteps({ o }) {
  const u = o.units ?? { total: o.qty ?? 1, done: 0, failed: 0 };
  const failed = o.status === "fallido";
  const done = o.status === "entregado";
  const steps = [
    ["Compra hecha", "Se descontó de tu saldo", "on"],
    [
      o.status === "demorado" ? "Tardando un poco" : "Cargando",
      `${u.done} de ${u.total} ${u.total === 1 ? "recarga lista" : "recargas listas"}`,
      done || failed || u.done ? "on" : "now",
    ],
    failed
      ? [o.refunded ? "Saldo devuelto" : "Devolviendo el saldo", o.note ?? "", o.refunded ? "on bad" : "now bad"]
      : ["Entregada", done ? "Ya están en la cuenta" : "Sale sola, no hace falta repetirla", done ? "on" : ""],
  ];
  return (
    <div className="rs-thanks-state">
      <ol className="rs-thanks-steps" aria-live="polite">
        {steps.map(([t, d, cls]) => (
          <li key={t} className={cls}>
            <span className="rs-thanks-dot" aria-hidden="true">
              {cls.includes("on") && <Icon name={cls.includes("bad") ? "refresh" : "check"} size={13} stroke={3} />}
            </span>
            <span>
              <strong>{t}</strong>
              {d && <small>{d}</small>}
            </span>
          </li>
        ))}
      </ol>
      {done && (
        <span className="rs-thanks-burst" aria-hidden="true">
          {GEMS.map((i) => (
            <span key={i} style={{ "--a": `${i * 36}deg`, "--d": `${70 + (i % 3) * 22}px` }}>
              <Icon name="gem" size={16} />
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/**
 * Esqueletos de carga: bloques grises con la forma de lo que va a aparecer, para que se entienda
 * qué viene antes de que lleguen los datos. Las tarjetas se "arman" de a una (`--i` = orden) y un
 * brillo recorre todos los bloques a la vez. Con reducir movimiento quedan quietos (skeleton.css).
 */
import "./skeleton.css";

/** Un bloque. `w`/`h` en px o cualquier medida CSS; `round` = círculo o pastilla. */
export const Sk = ({ w = "100%", h = 12, round, className = "" }) => (
  <span className={`sk ${round ? "sk-round" : ""} ${className}`} style={{ width: w, height: h }} aria-hidden="true" />
);

/** Contenedor que avisa a los lectores de pantalla que está cargando. */
export function SkZone({ label = "Cargando…", className = "", children, as: Tag = "div" }) {
  return (
    <Tag className={`sk-zone ${className}`} role="status" aria-busy="true" aria-live="polite">
      <span className="sk-sr">{label}</span>
      {children}
    </Tag>
  );
}

/** Tarjeta que aparece en su turno (`i`). */
export const SkCard = ({ i = 0, className = "", children, as: Tag = "section" }) => (
  <Tag className={`adm-card sk-card ${className}`} style={{ "--i": i }}>
    {children}
  </Tag>
);

/** Encabezado de tarjeta: título y algo chico a la derecha. */
export const SkHead = ({ w = 140 }) => (
  <div className="sk-row sk-between sk-head">
    <Sk w={w} h={16} />
    <Sk w={56} h={12} />
  </div>
);

/** Filas de tabla. En el celular cada fila se ve como tarjeta, igual que las tablas reales. */
export function SkRows({ rows = 5, cols = [96, 80, 120, 72, 64] }) {
  return (
    <div className="sk-rows">
      {Array.from({ length: rows }, (_, r) => (
        <div className="sk-trow" key={r}>
          {cols.map((w, c) => (
            <Sk key={c} w={w} h={c === cols.length - 1 ? 22 : 12} round={c === cols.length - 1} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Número grande con su etiqueta, como las tarjetas de Inicio y Finanzas. */
export const SkStat = ({ i }) => (
  <div className="adm-stat sk-card" style={{ "--i": i }}>
    <Sk w={84} h={12} />
    <Sk w={120} h={26} />
    <Sk w={72} h={10} />
  </div>
);

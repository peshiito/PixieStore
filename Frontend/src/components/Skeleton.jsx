/**
 * Esqueletos de carga de la tienda: la forma de lo que viene (paquetes, pedido, historial) mientras
 * llegan los datos. Sobre el agua son "fantasmas" crema translúcidos; dentro de las tarjetas crema,
 * celestes. Las piezas aparecen de a una y un brillo las recorre (con reducir movimiento, quietas).
 */
import "./Skeleton.css";

export const Sk = ({ w = "100%", h = 12, round, className = "" }) => (
  <span className={`ssk ${round ? "ssk-round" : ""} ${className}`} style={{ width: w, height: h }} aria-hidden="true" />
);

/** Paquetes: misma pastilla que los reales (foto, cantidad, precio y botón). */
export const PacksSk = ({ count = 6 }) =>
  Array.from({ length: count }, (_, i) => (
    <li key={i} className="pack pack-sk ssk-in" style={{ "--i": i }} aria-hidden="true">
      <Sk w={52} h={52} round />
      <span className="ssk-col">
        <Sk w="62%" h={18} />
        <Sk w="38%" h={10} />
      </span>
      <Sk w={72} h={18} />
      <Sk w={52} h={52} round />
    </li>
  ));

/** Pantallas del pedido (pago, estado, entregado) mientras se busca. */
export function OrderSk() {
  return (
    <main className="flow container" aria-busy="true">
      <p className="sr-only" role="status">
        Buscando tu pedido…
      </p>
      <div className="ssk-col ssk-in ssk-head">
        <Sk w="min(80%, 380px)" h={34} />
        <Sk w={190} h={26} round />
      </div>
      <div className="flow-card ssk-in" style={{ "--i": 1 }}>
        {[0, 1, 2].map((i) => (
          <div className="ssk-step" key={i}>
            <Sk w={37} h={37} round />
            <span className="ssk-col">
              <Sk w={`${58 - i * 10}%`} h={15} />
              <Sk w={`${76 - i * 8}%`} h={11} />
            </span>
          </div>
        ))}
      </div>
      <div className="flow-details ssk-in" style={{ "--i": 2 }}>
        {[0, 1, 2].map((i) => (
          <div className="ssk-pair" key={i}>
            <Sk w={90} h={12} />
            <Sk w={70} h={12} />
          </div>
        ))}
      </div>
    </main>
  );
}

/** Historial del seguimiento mientras busca. */
export function HistorySk() {
  return (
    <section>
      <p className="sr-only" role="status">
        Buscando pedidos…
      </p>
      <ul className="history" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="ssk-in" style={{ "--i": i }}>
            <div className="history-row">
              <Sk w={42} h={42} />
              <span className="ssk-col">
                <Sk w={110} h={14} />
                <Sk w={150} h={11} />
              </span>
              <Sk w={76} h={24} round className="ssk-push" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

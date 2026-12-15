/** Esqueleto de cada pantalla del panel, con las mismas clases de layout que la pantalla real. */
import { Sk, SkCard, SkHead, SkRows, SkStat, SkZone } from "./Skeleton";

const BARS = [18, 12, 70, 34, 22, 14, 46];

export function DashboardSk() {
  return (
    <SkZone label="Cargando el inicio…" className="adm-stack-gap">
      <div className="adm-stats">
        {[0, 1, 2, 3].map((i) => <SkStat key={i} i={i} />)}
      </div>
      <div className="adm-duo">
        <SkCard i={4}>
          <SkHead w={120} />
          {[0, 1, 2].map((r) => (
            <div className="sk-row sk-line" key={r}>
              <Sk w={28} h={28} />
              <Sk w="45%" h={13} />
            </div>
          ))}
        </SkCard>
        <SkCard i={5}>
          <SkHead w={150} />
          <div className="sk-bars">
            {BARS.map((h, b) => <Sk key={b} h={`${h * 2}px`} />)}
          </div>
        </SkCard>
      </div>
      <SkCard i={6}>
        <SkHead w={130} />
        <SkRows rows={5} cols={[90, 50, 90, 60, 70, 84]} />
      </SkCard>
    </SkZone>
  );
}

/** Tarjetas apiladas: Sin entregar, Reseñas y Arrepentimientos. */
export function CardsSk({ count = 3, label }) {
  return (
    <SkZone label={label} as="ul" className="adm-stack">
      {Array.from({ length: count }, (_, i) => (
        <SkCard key={i} i={i} as="li">
          <div className="sk-row">
            <Sk w={96} h={16} />
            <Sk w={88} h={22} round />
            <Sk w={44} h={12} className="sk-push" />
          </div>
          <Sk w="72%" h={13} />
          <div className="sk-row sk-facts">
            <Sk w={80} h={30} />
            <Sk w={80} h={30} />
            <Sk w={110} h={34} className="sk-push" />
          </div>
        </SkCard>
      ))}
    </SkZone>
  );
}

/** Filas de una tabla que ya tiene su tarjeta (Pedidos). */
export const TableSk = ({ rows = 8, cols, label }) => (
  <SkZone label={label} className="sk-card">
    <SkRows rows={rows} cols={cols} />
  </SkZone>
);

/** Filas de una tabla que ya está en pantalla (Paquetes, precios): van dentro del <tbody>. */
export const TbodySk = ({ rows = 5, cols }) =>
  Array.from({ length: rows }, (_, r) => (
    <tr key={r} className="sk-tr" style={{ "--i": r }} aria-hidden="true">
      {cols.map((w, c) => (
        <td key={c}>
          <Sk w={w} h={c === 0 ? 14 : 12} />
        </td>
      ))}
    </tr>
  ));

export function FinanceSk() {
  return (
    <SkZone label="Cargando las finanzas…" className="adm-stack-gap">
      <div className="adm-stats adm-stats-4">
        {[0, 1, 2, 3].map((i) => <SkStat key={i} i={i} />)}
      </div>
      <SkCard i={4}>
        <SkHead w={160} />
        <Sk h={200} className="sk-chart" />
      </SkCard>
      <div className="adm-pair">
        {[5, 6].map((i) => (
          <SkCard key={i} i={i}>
            <SkHead w={130} />
            {[90, 70, 52, 36].map((w, r) => (
              <div className="sk-row sk-line" key={r}>
                <Sk w={70} h={12} />
                <Sk w={`${w}%`} h={10} />
              </div>
            ))}
          </SkCard>
        ))}
      </div>
    </SkZone>
  );
}

/** Ajustes de la tienda: tarjetas con texto a la izquierda y el control a la derecha. */
export function SettingsSk() {
  return (
    <SkZone label="Cargando los ajustes…" className="adm-narrow">
      <div className="sk-pagehead">
        <Sk w={110} h={28} />
        <Sk w="80%" h={13} />
      </div>
      {[0, 1, 2, 3].map((i) => (
        <SkCard key={i} i={i}>
          <div className="sk-row sk-between">
            <div className="sk-col">
              <Sk w={170} h={15} />
              <Sk w={240} h={12} />
            </div>
            <Sk w={42} h={24} round />
          </div>
        </SkCard>
      ))}
    </SkZone>
  );
}

/** Personas del equipo: avatar redondo y dos líneas. */
export const PeopleSk = () =>
  [0, 1, 2].map((i) => (
    <li key={i} className="sk-row sk-line sk-person" style={{ "--i": i }} aria-hidden="true">
      <Sk w={36} h={36} round />
      <span className="sk-col">
        <Sk w={120} h={13} />
        <Sk w={170} h={11} />
      </span>
      <Sk w={64} h={22} round className="sk-push" />
    </li>
  ));

export function OrderSk() {
  return (
    <SkZone label="Cargando el pedido…" className="adm-stack-gap">
      <SkCard className="sk-row sk-between">
        <div className="sk-row">
          <Sk w={150} h={26} />
          <Sk w={90} h={22} round />
        </div>
        <div className="sk-col sk-end">
          <Sk w={110} h={24} />
          <Sk w={180} h={11} />
        </div>
      </SkCard>
      <div className="adm-detail">
        <div className="adm-detail-main">
          <SkCard i={1}>
            <SkHead w={130} />
            {[0, 1, 2, 3].map((r) => (
              <div className="sk-row sk-line" key={r}>
                <Sk w={14} h={14} round />
                <Sk w={`${60 - r * 8}%`} h={12} />
                <Sk w={70} h={10} className="sk-push" />
              </div>
            ))}
          </SkCard>
        </div>
        <aside className="adm-detail-side">
          {[2, 3].map((i) => (
            <SkCard key={i} i={i}>
              <SkHead w={100} />
              <Sk w="80%" h={12} />
              <Sk w="60%" h={12} />
              <Sk w="70%" h={12} />
            </SkCard>
          ))}
        </aside>
      </div>
    </SkZone>
  );
}

/** Revendedores → detalle de una cuenta: saldo + movimientos a la izquierda, contacto y acciones a la derecha. */
export function ResellerSk() {
  return (
    <SkZone label="Cargando la cuenta…" className="adm-stack-gap">
      <div className="sk-col">
        <Sk w={200} h={26} />
        <Sk w={240} h={12} />
      </div>
      <div className="adm-rs-detail">
        <div className="adm-rs-col">
          <SkCard i={1}>
            <Sk w={60} h={12} />
            <Sk w={180} h={34} />
            <Sk w="100%" h={36} />
            <Sk w="60%" h={36} />
          </SkCard>
          <SkCard i={2}>
            <SkHead w={120} />
            {[0, 1, 2, 3].map((r) => (
              <div className="sk-row sk-line" key={r}>
                <Sk w={28} h={28} />
                <Sk w={`${55 - r * 6}%`} h={12} />
                <Sk w={64} h={12} className="sk-push" />
              </div>
            ))}
          </SkCard>
        </div>
        <div className="adm-rs-col">
          {[3, 4].map((i) => (
            <SkCard key={i} i={i}>
              <SkHead w={100} />
              <Sk w="80%" h={12} />
              <Sk w="60%" h={12} />
            </SkCard>
          ))}
        </div>
      </div>
    </SkZone>
  );
}

/** Filas dentro de una tarjeta que ya está en pantalla (ranking, cuentas, precios). */
export const InCardRowsSk = ({ rows = 4, cols, label = "Cargando…" }) => (
  <SkZone label={label}>
    <SkRows rows={rows} cols={cols} />
  </SkZone>
);

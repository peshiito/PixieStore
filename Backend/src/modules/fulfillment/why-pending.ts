/** Por qué un pedido pagado todavía no se entregó, en castellano y con qué hacer (función pura). */
import { FAIL_TEXT, r, type PendingContext, type PendingReason } from './why-pending.types.js';

export type { PendingAction, PendingContext, PendingReason } from './why-pending.types.js';

export function whyPending(
  order: { status: string; channel?: string },
  units: { status: string; lastError: string | null }[],
  ctx: PendingContext,
): PendingReason {
  if (order.status === 'REVISION') {
    return r(
      'pago_revision',
      'Pago en revisión: llegó otro monto o tarde. Aprobalo o devolvé la plata.',
      'aprobar_o_devolver',
    );
  }
  if (order.channel === 'RESELLER' && order.status === 'FALLIDO') {
    return r(
      'devolucion_pendiente',
      'Falló la recarga del revendedor: el saldo se le devuelve solo en unos minutos.',
      'esperar',
    );
  }
  const failed = units.find((u) => u.status === 'FAILED');
  if (order.status === 'FALLIDO' && failed) {
    const code = failed.lastError ?? 'FALLIDA';
    const text =
      FAIL_TEXT[code] ?? `Falló en JADH (${code}). Si se cobró, JADH ya lo reembolsó al saldo.`;
    return r(
      'fallido',
      `${text} Reintentá, cargalo a mano o devolvé la plata.`,
      'reintentar_o_devolver',
    );
  }
  if (units.some((u) => u.status === 'REVIEW')) {
    return r(
      'revision_jadh',
      'JADH lo tiene en revisión: NO reenviar, se resuelve solo.',
      'esperar',
    );
  }
  if (units.some((u) => u.status === 'PROCESSING' || u.status === 'SENDING')) {
    return r('procesando', 'JADH lo está procesando.', 'esperar');
  }
  if (units.length === 0)
    return r('preparando', 'Recién pagado: se está preparando la recarga.', 'esperar');
  if (ctx.manual) {
    return r(
      'carga_manual',
      'Cargas automáticas apagadas: cargalo a mano y tocá "Ya lo cargué".',
      'cargar_a_mano',
    );
  }
  if (ctx.jadhDown) return r('jadh_caido', 'JADH no responde: sale solo cuando vuelva.', 'esperar');
  if (ctx.noBalance)
    return r('sin_saldo', 'Sin saldo en JADH: cargá saldo y sale solo.', 'esperar');
  if (ctx.paused) {
    return r(
      'pausa_fallas',
      'Recargas en pausa por muchas fallas seguidas (¿IDs mal escritos?).',
      'esperar',
    );
  }
  const retrying = units.find((u) => u.status === 'QUEUED' && u.lastError);
  if (retrying)
    return r('reintentando', `Reintentando (último error: ${retrying.lastError}).`, 'esperar');
  return r(
    'en_cola',
    'En cola para mandar a JADH (o esperando otra recarga del mismo ID).',
    'esperar',
  );
}

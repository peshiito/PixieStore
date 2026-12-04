import { logger } from '../../lib/logger.js';
import { chyDownFor } from '../payments/chy-health.js';
import { jadhDownFor } from '../providers/jadh-balance.js';
import { readSetting } from '../settings/settings.store.js';
import { getMaintenance, setAutoMaintenance, type MaintenanceReason } from './maintenance.js';

interface WatchInput {
  maintenance: { enabled: boolean; auto: boolean; reason: MaintenanceReason | null };
  /** Con las cargas a mano JADH no importa: se vende igual. */
  manualFulfillment: boolean;
  jadhDown: boolean;
  chytapayDown: boolean;
}

/**
 * Qué hacer con el mantenimiento (pura, testeada). `undefined` = no tocar nada; `null` = apagar el
 * automático; un motivo = prender (o actualizar el motivo). NUNCA toca uno puesto a mano.
 */
export function nextAutoMaintenance(s: WatchInput): MaintenanceReason | null | undefined {
  if (s.maintenance.enabled && !s.maintenance.auto) return undefined;
  const reason: MaintenanceReason | null = s.chytapayDown
    ? 'chytapay_down'
    : s.jadhDown && !s.manualFulfillment
      ? 'jadh_down'
      : null;
  if (reason) return s.maintenance.enabled && s.maintenance.reason === reason ? undefined : reason;
  return s.maintenance.enabled ? null : undefined;
}

/** Job (1 min): con JADH o Chytapay caídos unos minutos la tienda pasa sola a mantenimiento. */
export async function watchStore(now = Date.now()): Promise<void> {
  const [maintenance, fulfillment, watch] = await Promise.all([
    getMaintenance(),
    readSetting('fulfillment'),
    readSetting('watch'),
  ]);
  const next = nextAutoMaintenance({
    maintenance,
    manualFulfillment: fulfillment.mode === 'MANUAL',
    jadhDown: jadhDownFor(watch.downMinutes, now),
    chytapayDown: chyDownFor(watch.downMinutes, now),
  });
  if (next === undefined) return;
  await setAutoMaintenance(next);
  if (next) logger.error({ reason: next }, 'Tienda en MANTENIMIENTO automático');
  else logger.warn('Se apagó el mantenimiento automático: la tienda vuelve a vender');
}

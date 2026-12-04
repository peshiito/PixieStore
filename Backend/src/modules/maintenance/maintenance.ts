import { AppError } from '../../shared/errors/app-error.js';
import { readSetting, writeSetting } from '../settings/settings.store.js';
import type { MAINTENANCE_REASONS } from '../settings/settings.schemas.js';

export type MaintenanceReason = (typeof MAINTENANCE_REASONS)[number];

export const getMaintenance = () => readSetting('maintenance');

/** Lo que ve la tienda (sin quién lo prendió ni por qué). */
export async function publicMaintenance() {
  const m = await getMaintenance();
  return { on: m.enabled, message: m.enabled ? m.message : null };
}

/** Mantenimiento a mano desde el panel: manda sobre el automático. */
export async function setManualMaintenance(enabled: boolean, message: string | null) {
  const before = await getMaintenance();
  const since = enabled ? (before.enabled ? before.since : new Date().toISOString()) : null;
  return writeSetting('maintenance', { enabled, message, since, auto: false, reason: null });
}

/** Mantenimiento automático (job store-watch). */
export const setAutoMaintenance = (reason: MaintenanceReason | null) =>
  writeSetting('maintenance', {
    enabled: reason !== null,
    message: null,
    since: reason ? new Date().toISOString() : null,
    auto: reason !== null,
    reason,
  });

/** Corta los pedidos nuevos mientras está en mantenimiento (lo ya pagado sigue su curso). */
export async function assertOpen(): Promise<void> {
  const m = await getMaintenance();
  if (m.enabled) {
    throw new AppError(503, 'MAINTENANCE', 'La tienda está en mantenimiento. Volvé en un rato.', {
      message: m.message,
    });
  }
}

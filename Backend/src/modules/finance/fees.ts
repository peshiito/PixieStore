import { readSetting } from '../settings/settings.store.js';

/** Comisión de Chytapay de un cobro: % del total + monto fijo, redondeada al peso. */
export const feeFor = (
  totalArs: number,
  fees: { chytapayPercent: number; chytapayFixedArs: number },
) => Math.round((totalArs * fees.chytapayPercent) / 100 + fees.chytapayFixedArs);

export async function currentFeeFor(totalArs: number): Promise<number> {
  return feeFor(totalArs, await readSetting('fees'));
}

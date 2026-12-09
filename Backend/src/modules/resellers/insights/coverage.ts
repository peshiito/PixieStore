import { prisma } from '../../../lib/prisma.js';
import { currentUsdRate } from '../../finance/usd-rate.js';
import { refreshStock } from '../../providers/stock-state.js';
import { walletCheck } from '../wallet/wallet-reconcile.js';

/**
 * ¿Alcanza el saldo de JADH para lo que los revendedores ya tienen cargado? Las cargas se aceptan
 * igual (decisión del 8/12): esto solo avisa para que Ezequiel cargue JADH a tiempo.
 */
/** `canSeeProvider` = permiso provider.view: sin él no sale nada derivado del saldo de JADH. */
export async function resellerCoverage(canSeeProvider: boolean) {
  const [sum, stock, rate] = await Promise.all([
    prisma.reseller.aggregate({ _sum: { balanceArs: true } }),
    refreshStock(),
    currentUsdRate(),
  ]);
  const owedArs = sum._sum.balanceArs ?? 0;
  const coverArs =
    canSeeProvider && stock.limited && stock.free !== null && rate
      ? Math.floor(stock.free * rate.value)
      : null;
  return {
    owedArs,
    coverArs,
    short: coverArs !== null && owedArs > coverArs,
    walletMismatches: walletCheck.mismatches.length,
  };
}

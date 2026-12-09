import { AppError } from '../../../shared/errors/app-error.js';
import type { PlayerResult } from '../../players/player-cache.js';

interface SellablePackage {
  id: string;
  active: boolean;
  jadhAvailable: boolean;
  resellerPriceArs: number | null;
}

/** Precio de revendedor del paquete, o error si no se vende en Pixie Revendedores ahora. */
export function resellerPrice(p: SellablePackage | null): number {
  if (!p || !p.active || !p.jadhAvailable || !p.resellerPriceArs) {
    throw new AppError(409, 'PACKAGE_UNAVAILABLE', 'Este paquete no está disponible', {
      packageId: p?.id,
    });
  }
  return p.resellerPriceArs;
}

/**
 * ID inválido: no se cobra nunca. Si JADH no puede verificarlo (Free Fire), el revendedor tiene que
 * haber tildado "Revisé el ID". Devuelve el nick si se conoce.
 */
export function checkPlayer(player: PlayerResult, idChecked: boolean): string | null {
  if (player.status === 'invalid') {
    throw new AppError(422, 'PLAYER_NOT_FOUND', 'No encontramos ese ID de jugador. Revisalo.');
  }
  if (player.status === 'valid') return player.name;
  if (!idChecked) {
    throw new AppError(
      422,
      'VALIDATION_ERROR',
      'No se pudo verificar el ID: confirmá que lo revisaste',
      {
        needsIdCheck: true,
      },
    );
  }
  return null;
}

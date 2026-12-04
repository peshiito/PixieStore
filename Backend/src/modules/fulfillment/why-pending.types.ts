/** Tipos y textos de why-pending.ts. */

export interface PendingContext {
  manual: boolean;
  jadhDown: boolean;
  noBalance: boolean;
  paused: boolean;
}

/** Qué puede hacer el equipo: esperar, aprobar o devolver el pago, reintentar o cargar a mano. */
export type PendingAction =
  'esperar' | 'aprobar_o_devolver' | 'reintentar_o_devolver' | 'cargar_a_mano';

export interface PendingReason {
  code: string;
  text: string;
  action: PendingAction;
}

export const FAIL_TEXT: Record<string, string> = {
  ID_INVALIDO: 'El ID de jugador no existe: hay que pedirle el correcto al cliente.',
  SIN_EQUIVALENTE_EN_JADH: 'El paquete no tiene equivalente en JADH: revisá la configuración.',
};

export const r = (code: string, text: string, action: PendingAction): PendingReason => ({
  code,
  text,
  action,
});

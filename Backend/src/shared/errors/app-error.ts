/** Códigos estables de error de nuestra API. El frontend programa contra estos, no contra el texto. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'PAYLOAD_TOO_LARGE'
  | 'ROUTE_NOT_FOUND'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'PACKAGE_UNAVAILABLE'
  | 'PLAYER_NOT_FOUND'
  | 'CONFLICT'
  | 'INVALID_FILE'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INVALID_CREDENTIALS'
  | 'CSRF_HEADER_MISSING'
  | 'INVALID_ORDER_STATE'
  | 'MAINTENANCE'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'INSUFFICIENT_BALANCE'
  | 'TOPUPS_OFF'
  | 'BINANCE_NAME_MISSING'
  | 'BELOW_MIN'
  | 'TOO_MANY_PENDING'
  | 'INTERNAL_ERROR';

/** Error esperado de negocio: se responde al cliente con su status y code. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

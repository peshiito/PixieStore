/** Fallos de una cuenta en 15 min (sumando todas las IPs) antes de bloquearla 15 min. */
export const MAX_RESELLER_FAILS = 10;
export const FAIL_WINDOW_MS = 15 * 60_000;
export const LOCK_MS = 15 * 60_000;

interface LockState {
  failedLogins: number;
  failWindowAt: Date | null;
}

/** Regla pura: el estado nuevo después de un intento fallido (la ventana se reinicia sola). */
export function afterFailure(s: LockState, now: Date) {
  const fresh = !s.failWindowAt || now.getTime() - s.failWindowAt.getTime() > FAIL_WINDOW_MS;
  const failedLogins = fresh ? 1 : s.failedLogins + 1;
  if (failedLogins >= MAX_RESELLER_FAILS) {
    return {
      failedLogins: 0,
      failWindowAt: null,
      lockedUntil: new Date(now.getTime() + LOCK_MS),
    };
  }
  return { failedLogins, failWindowAt: fresh ? now : s.failWindowAt, lockedUntil: null };
}

export const isLocked = (lockedUntil: Date | null, now = new Date()) =>
  Boolean(lockedUntil && lockedUntil > now);

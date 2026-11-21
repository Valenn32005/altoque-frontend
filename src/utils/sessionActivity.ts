/**
 * Vencimiento por inactividad de la sesión: si la web estuvo cerrada (o sin abrir)
 * más de `SESSION_IDLE_LIMIT_MS`, la sesión se descarta y el usuario vuelve a ver
 * la presentación del sitio al entrar. Mientras la página está abierta se renueva
 * la marca de actividad, así que no corta a quien la está usando.
 */
export const LAST_ACTIVE_STORAGE_KEY = 'al_toque_last_active';
export const SESSION_IDLE_LIMIT_MS = 12 * 60 * 60 * 1000;
export const ACTIVITY_HEARTBEAT_MS = 60 * 1000;

export function readLastActive(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVE_STORAGE_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function touchLastActive(now: number = Date.now()): void {
  try {
    window.localStorage.setItem(LAST_ACTIVE_STORAGE_KEY, String(now));
  } catch {
    // Sin almacenamiento: no hay forma de medir la inactividad.
  }
}

export function clearLastActive(): void {
  try {
    window.localStorage.removeItem(LAST_ACTIVE_STORAGE_KEY);
  } catch {
    // Sin acción.
  }
}

/** `true` si la última actividad registrada supera el límite. Sin registro = vigente. */
export function isSessionIdleExpired(now: number = Date.now()): boolean {
  const last = readLastActive();
  return last !== null && now - last > SESSION_IDLE_LIMIT_MS;
}

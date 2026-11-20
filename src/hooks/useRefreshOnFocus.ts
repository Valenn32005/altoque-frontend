import { useCallback, useEffect, useRef } from 'react';

const MIN_REFRESH_INTERVAL_MS = 30_000;

/**
 * Ejecuta `onRefresh` cuando la pestaña vuelve a estar visible o recupera el foco, para que
 * los resúmenes no queden con datos viejos si algo cambió mientras el usuario estaba en otra
 * pestaña (por ejemplo, una solicitud que pasó a ser un trabajo activo).
 *
 * `focus` y `visibilitychange` suelen dispararse juntos, así que se ignora un
 * refresco que llegue antes de 30 s del anterior.
 */
export function useRefreshOnFocus(onRefresh: () => void): void {
  const callbackRef = useRef(onRefresh);
  callbackRef.current = onRefresh;
  const lastRefreshRef = useRef(Date.now());

  const refresh = useCallback(() => {
    const now = Date.now();
    if (now - lastRefreshRef.current < MIN_REFRESH_INTERVAL_MS) {
      return;
    }
    lastRefreshRef.current = now;
    callbackRef.current();
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);
}

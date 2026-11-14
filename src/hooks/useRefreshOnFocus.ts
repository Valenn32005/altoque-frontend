import { useEffect, useRef } from 'react';

/**
 * Ejecuta `onRefresh` cuando la pestaña vuelve a estar visible o recupera el foco, para que
 * los resúmenes no queden con datos viejos si algo cambió mientras el usuario estaba en otra
 * pestaña (por ejemplo, una solicitud que pasó a ser un trabajo activo).
 */
export function useRefreshOnFocus(onRefresh: () => void): void {
  const callbackRef = useRef(onRefresh);
  callbackRef.current = onRefresh;

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        callbackRef.current();
      }
    };
    const handleFocus = () => callbackRef.current();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);
}

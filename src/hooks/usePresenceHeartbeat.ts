/**
 * Heartbeat de presencia del chat (US 16).
 *
 * Mientras hay una sesión activa envía una señal al backend cada 30 s para
 * que la contraparte pueda ver "En línea". Los errores se ignoran: la
 * presencia es un dato auxiliar y nunca debe interrumpir la navegación.
 */
import { useEffect } from 'react';
import { chatService } from '../services/chatService';
import { useAuth } from './useAuth';

export const PRESENCE_HEARTBEAT_MS = 30_000;

export function usePresenceHeartbeat(): void {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;
    const ping = () => {
      if (cancelled) {
        return;
      }
      void chatService.sendPresencePing().catch(() => {
        // La presencia es auxiliar: un fallo no afecta la experiencia.
      });
    };

    ping();
    const interval = window.setInterval(ping, PRESENCE_HEARTBEAT_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [isAuthenticated]);
}

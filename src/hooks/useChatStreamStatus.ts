/**
 * Estado de la conexión SSE del chat (US 16) para mostrar el aviso de
 * reconexión. `null` = todavía no se intentó conectar.
 */
import { useEffect, useState } from 'react';
import { subscribeChatStream } from '../services/chatStream';

export type ChatStreamStatus = 'connected' | 'disconnected' | null;

export function useChatStreamStatus(): ChatStreamStatus {
  const [status, setStatus] = useState<ChatStreamStatus>(null);

  useEffect(() => {
    const unsubscribe = subscribeChatStream((event) => {
      if (event.type === 'connected') {
        setStatus('connected');
      } else if (event.type === 'disconnected') {
        setStatus('disconnected');
      }
    });
    return unsubscribe;
  }, []);

  return status;
}

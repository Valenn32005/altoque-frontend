import { useState, useCallback, useRef } from 'react';
import { assistantChatService } from '../services/assistantChatService';
import {
  type AssistantChatMessage,
  type HistoryMessageItem,
} from '../types/assistantChat';

export interface UseAssistantChatResult {
  readonly messages: readonly AssistantChatMessage[];
  readonly isProcessing: boolean;
  readonly error: string | null;
  sendMessage: (text: string) => Promise<void>;
  retryLastMessage: () => Promise<void>;
  resetChat: () => void;
}

/** US-39: topes alineados con la validación del backend. */
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_CONTENT_LENGTH = 4000;

export function useAssistantChat(requestId: number): UseAssistantChatResult {
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Guarda el último mensaje intentado para permitir reintento
  const lastFailedMessageRef = useRef<string | null>(null);

  // Identifica la conversación vigente. Al resetear se incrementa para invalidar
  // cualquier respuesta que todavía esté en vuelo (evita mensajes huérfanos).
  const sessionIdRef = useRef(0);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isProcessing) {
        return;
      }

      const sessionId = sessionIdRef.current;

      setError(null);
      lastFailedMessageRef.current = null;
      setIsProcessing(true);

      const userMessageId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const optimisticUserMessage: AssistantChatMessage = {
        id: userMessageId,
        role: 'user',
        content: trimmed,
        status: 'sending',
        timestamp: Date.now(),
      };

      // Construir historial previo a partir de los mensajes entregados. Se
      // recortan cantidad y longitud para no superar los límites del backend.
      const previousHistory: HistoryMessageItem[] = messages
        .filter((msg) => msg.status === 'delivered')
        .slice(-MAX_HISTORY_MESSAGES)
        .map((msg) => ({
          role: msg.role,
          content: msg.content.slice(0, MAX_HISTORY_CONTENT_LENGTH),
        }));

      setMessages((prev) => [...prev, optimisticUserMessage]);

      try {
        const response = await assistantChatService.sendMessage(requestId, {
          message: trimmed,
          conversationHistory: previousHistory,
        });

        // Si la conversación se reseteó mientras la request estaba en vuelo,
        // se descarta la respuesta para no dejar un mensaje huérfano.
        if (sessionIdRef.current !== sessionId) {
          return;
        }

        // Marcar mensaje de usuario como delivered
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === userMessageId ? { ...msg, status: 'delivered' } : msg
          )
        );

        // Agregar respuesta del asistente
        const assistantMessage: AssistantChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          content: response.reply,
          status: 'delivered',
          quotationCards: response.quotationCards ?? [],
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err: unknown) {
        if (sessionIdRef.current !== sessionId) {
          return;
        }

        lastFailedMessageRef.current = trimmed;
        const fallbackMsg =
          err instanceof Error && err.message
            ? err.message
            : 'Error al enviar el mensaje al asistente';
        setError(fallbackMsg);

        // Marcar mensaje como error
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === userMessageId
              ? { ...msg, status: 'error', errorMessage: fallbackMsg }
              : msg
          )
        );
      } finally {
        if (sessionIdRef.current === sessionId) {
          setIsProcessing(false);
        }
      }
    },
    [requestId, isProcessing, messages]
  );

  const retryLastMessage = useCallback(async () => {
    const textToRetry = lastFailedMessageRef.current;
    if (!textToRetry || isProcessing) {
      return;
    }
    // Remover el último mensaje que falló del estado para no duplicar en UI
    setMessages((prev) => {
      const lastIndex = prev.length - 1;
      if (lastIndex >= 0 && prev[lastIndex].status === 'error') {
        return prev.slice(0, lastIndex);
      }
      return prev;
    });

    await sendMessage(textToRetry);
  }, [sendMessage, isProcessing]);

  const resetChat = useCallback(() => {
    // Invalida cualquier request en vuelo antes de limpiar el estado.
    sessionIdRef.current += 1;
    setMessages([]);
    setError(null);
    setIsProcessing(false);
    lastFailedMessageRef.current = null;
  }, []);

  return {
    messages,
    isProcessing,
    error,
    sendMessage,
    retryLastMessage,
    resetChat,
  };
}

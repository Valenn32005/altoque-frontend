/**
 * Hooks de chat interno mínimo (US 9): listado de conversaciones y mensajes
 * con polling ligero (5s en conversación abierta, 30s en la bandeja).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { chatService } from '../services/chatService';
import type { ChatMessage, ChatUiError, ConversationSummary } from '../types/chat';

function toUiError(error: unknown): ChatUiError {
  if (error instanceof Error && error instanceof Object && 'code' in error) {
    const chatError = error as { code: ChatUiError['code']; message: string };
    return { code: chatError.code, message: chatError.message };
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message };
  }
  return { code: 'UNKNOWN', message: 'Ocurrió un error inesperado en el chat.' };
}

export type ChatListStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseChatConversationsResult {
  readonly status: ChatListStatus;
  readonly conversations: readonly ConversationSummary[];
  readonly error: ChatUiError | null;
  readonly reload: () => void;
}

const CONVERSATIONS_POLL_MS = 30_000;

export function useChatConversations(): UseChatConversationsResult {
  const [status, setStatus] = useState<ChatListStatus>('loading');
  const [conversations, setConversations] = useState<readonly ConversationSummary[]>([]);
  const [error, setError] = useState<ChatUiError | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (): Promise<void> => {
    try {
      const data = await chatService.listConversations();
      if (!mounted.current) {
        return;
      }
      setConversations(data);
      setError(null);
      setStatus('success');
    } catch (cause) {
      if (!mounted.current) {
        return;
      }
      setError(toUiError(cause));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), CONVERSATIONS_POLL_MS);
    return () => window.clearInterval(interval);
  }, [load]);

  const reload = useCallback((): void => {
    void load();
  }, [load]);

  return { status, conversations, error, reload };
}

export interface UseChatMessagesResult {
  readonly status: ChatListStatus;
  readonly messages: readonly ChatMessage[];
  readonly error: ChatUiError | null;
  /** Error del último envío, independiente del polling. */
  readonly sendError: ChatUiError | null;
  readonly isSending: boolean;
  readonly send: (content: string) => Promise<boolean>;
  readonly reload: () => void;
}

const MESSAGES_POLL_MS = 5_000;

export function useChatMessages(
  conversationId: number | null,
): UseChatMessagesResult {
  const [status, setStatus] = useState<ChatListStatus>('loading');
  const [messages, setMessages] = useState<readonly ChatMessage[]>([]);
  const [error, setError] = useState<ChatUiError | null>(null);
  const [sendError, setSendError] = useState<ChatUiError | null>(null);
  const [isSending, setIsSending] = useState(false);
  const mounted = useRef(true);
  const isLoadingRef = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (conversationId === null) {
      setStatus('idle');
      setMessages([]);
      setError(null);
      return;
    }
    const load = async (): Promise<void> => {
      if (isLoadingRef.current) {
        return;
      }
      isLoadingRef.current = true;
      try {
        const data = await chatService.listMessages(conversationId);
        if (!mounted.current) {
          return;
        }
        setMessages(data);
        setError(null);
        setStatus('success');
      } catch (cause) {
        if (!mounted.current) {
          return;
        }
        setError(toUiError(cause));
        setStatus('error');
      } finally {
        isLoadingRef.current = false;
      }
    };
    void load();
    const interval = window.setInterval(() => void load(), MESSAGES_POLL_MS);
    return () => window.clearInterval(interval);
  }, [conversationId]);

  const send = useCallback(
    async (content: string): Promise<boolean> => {
      if (conversationId === null) {
        return false;
      }
      setIsSending(true);
      setSendError(null);
      try {
        const message = await chatService.sendMessage(conversationId, content);
        if (mounted.current) {
          setMessages((current) => [...current, message]);
        }
        return true;
      } catch (cause) {
        if (mounted.current) {
          setSendError(toUiError(cause));
        }
        return false;
      } finally {
        if (mounted.current) {
          setIsSending(false);
        }
      }
    },
    [conversationId],
  );

  const reload = useCallback((): void => {
    if (conversationId !== null) {
      void chatService
        .listMessages(conversationId)
        .then((data) => {
          if (mounted.current) {
            setMessages(data);
            setError(null);
            setStatus('success');
          }
        })
        .catch(() => {
          // El polling reintenta; se mantiene el último estado correcto.
        });
    }
  }, [conversationId]);

  return { status, messages, error, sendError, isSending, send, reload };
}

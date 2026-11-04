/**
 * Hooks del chat interno Cliente–Profesional (US 9, extendido en US 16).
 *
 * Polling ligero: 5 s en la conversación abierta y 30 s en la bandeja.
 * El modo solo lectura se activa cuando el backend responde `CHAT_READ_ONLY`
 * (contratación finalizada o cancelada) y se mantiene durante la sesión de la
 * página.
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

function isReadOnlyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'CHAT_READ_ONLY'
  );
}

/** Une mensajes por `id` y los ordena cronológicamente (createdAt, id). */
function mergeMessages(
  current: readonly ChatMessage[],
  incoming: readonly ChatMessage[],
): readonly ChatMessage[] {
  const byId = new Map<number, ChatMessage>();
  for (const message of current) {
    byId.set(message.id, message);
  }
  for (const message of incoming) {
    byId.set(message.id, message);
  }
  return [...byId.values()].sort((first, second) => {
    if (first.createdAt === second.createdAt) {
      return first.id - second.id;
    }
    return first.createdAt.localeCompare(second.createdAt);
  });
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
  readonly isUploading: boolean;
  /** `true` cuando la contratación finalizó o fue cancelada. */
  readonly readOnly: boolean;
  readonly send: (content: string) => Promise<boolean>;
  readonly sendImage: (file: File) => Promise<boolean>;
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
  const [isUploading, setIsUploading] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const mounted = useRef(true);
  const isLoadingRef = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    setReadOnly(false);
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
        setMessages((current) => mergeMessages(current, data));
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

  const handleSendFailure = useCallback((cause: unknown): void => {
    if (isReadOnlyError(cause)) {
      setReadOnly(true);
    }
    if (mounted.current) {
      setSendError(toUiError(cause));
    }
  }, []);

  const send = useCallback(
    async (content: string): Promise<boolean> => {
      if (conversationId === null || readOnly) {
        return false;
      }
      setIsSending(true);
      setSendError(null);
      try {
        const message = await chatService.sendMessage(conversationId, content);
        if (mounted.current) {
          setMessages((current) => mergeMessages(current, [message]));
        }
        return true;
      } catch (cause) {
        handleSendFailure(cause);
        return false;
      } finally {
        if (mounted.current) {
          setIsSending(false);
        }
      }
    },
    [conversationId, handleSendFailure, readOnly],
  );

  const sendImage = useCallback(
    async (file: File): Promise<boolean> => {
      if (conversationId === null || readOnly) {
        return false;
      }
      setIsUploading(true);
      setSendError(null);
      try {
        const message = await chatService.sendImage(conversationId, file);
        if (mounted.current) {
          setMessages((current) => mergeMessages(current, [message]));
        }
        return true;
      } catch (cause) {
        handleSendFailure(cause);
        return false;
      } finally {
        if (mounted.current) {
          setIsUploading(false);
        }
      }
    },
    [conversationId, handleSendFailure, readOnly],
  );

  const reload = useCallback((): void => {
    if (conversationId !== null) {
      void chatService
        .listMessages(conversationId)
        .then((data) => {
          if (mounted.current) {
            setMessages((current) => mergeMessages(current, data));
            setError(null);
            setStatus('success');
          }
        })
        .catch(() => {
          // El polling reintenta; se mantiene el último estado correcto.
        });
    }
  }, [conversationId]);

  return {
    status,
    messages,
    error,
    sendError,
    isSending,
    isUploading,
    readOnly,
    send,
    sendImage,
    reload,
  };
}

/**
 * Hooks del chat interno Cliente–Profesional (US 9, extendido en US 16).
 *
 * Los datos iniciales se cargan por REST y los cambios llegan por SSE
 * (`chatStream`): no hay polling periódico. Al reconectar el stream se
 * resincroniza el historial y la bandeja para cubrir el intervalo sin
 * conexión.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { chatService } from '../services/chatService';
import { subscribeChatStream } from '../services/chatStream';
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

function previewOf(message: ChatMessage): string | null {
  return message.type === 'IMAGE' ? '[Imagen]' : message.content;
}

function applyIncomingMessage(
  current: readonly ConversationSummary[],
  message: ChatMessage,
): readonly ConversationSummary[] {
  let found = false;
  const updated = current.map((conversation) => {
    if (conversation.id !== message.conversationId) {
      return conversation;
    }
    found = true;
    return {
      ...conversation,
      lastMessageType: message.type,
      lastMessagePreview: previewOf(message),
      lastMessageAt: message.createdAt,
    };
  });
  if (!found) {
    return current;
  }
  return [...updated].sort((first, second) => {
    if (first.lastMessageAt === second.lastMessageAt) {
      return second.id - first.id;
    }
    if (first.lastMessageAt === null) {
      return 1;
    }
    if (second.lastMessageAt === null) {
      return -1;
    }
    return second.lastMessageAt.localeCompare(first.lastMessageAt);
  });
}

export type ChatListStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseChatConversationsResult {
  readonly status: ChatListStatus;
  readonly conversations: readonly ConversationSummary[];
  readonly error: ChatUiError | null;
  readonly reload: () => void;
}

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
  }, [load]);

  useEffect(() => {
    return subscribeChatStream((event) => {
      if (event.type === 'chat-message') {
        setConversations((current) =>
          applyIncomingMessage(current, event.payload),
        );
      } else if (event.type === 'presence') {
        setConversations((current) =>
          current.map((conversation) =>
            conversation.counterpartUserId === event.payload.userId
              ? { ...conversation, counterpartOnline: event.payload.online }
              : conversation,
          ),
        );
      } else if (event.type === 'connected' && event.reconnected) {
        void load();
      }
    });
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
  /** Error del último envío, independiente de la carga del historial. */
  readonly sendError: ChatUiError | null;
  readonly isSending: boolean;
  readonly isUploading: boolean;
  /** `true` cuando la contratación finalizó o fue cancelada. */
  readonly readOnly: boolean;
  readonly send: (content: string) => Promise<boolean>;
  readonly sendImage: (file: File) => Promise<boolean>;
  readonly reload: () => void;
}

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
  const activeConversationRef = useRef<number | null>(conversationId);
  const loadRequestRef = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (): Promise<void> => {
    if (conversationId === null) {
      return;
    }
    const requestedConversationId = conversationId;
    const requestId = loadRequestRef.current + 1;
    loadRequestRef.current = requestId;
    try {
      const data = await chatService.listMessages(requestedConversationId);
      if (
        !mounted.current ||
        loadRequestRef.current !== requestId ||
        activeConversationRef.current !== requestedConversationId
      ) {
        return;
      }
      setMessages((current) =>
        mergeMessages(
          current.filter(
            (message) => message.conversationId === requestedConversationId,
          ),
          data,
        ),
      );
      setError(null);
      setStatus('success');
    } catch (cause) {
      if (
        !mounted.current ||
        loadRequestRef.current !== requestId ||
        activeConversationRef.current !== requestedConversationId
      ) {
        return;
      }
      setError(toUiError(cause));
      setStatus('error');
    }
  }, [conversationId]);

  useEffect(() => {
    activeConversationRef.current = conversationId;
    setMessages([]);
    setError(null);
    setSendError(null);
    setReadOnly(false);
    setIsSending(false);
    setIsUploading(false);
    if (conversationId === null) {
      setStatus('idle');
      return;
    }
    setStatus('loading');
    void load();
  }, [conversationId, load]);

  useEffect(() => {
    if (conversationId === null) {
      return;
    }
    return subscribeChatStream((event) => {
      const isActive = activeConversationRef.current === conversationId;
      if (
        isActive &&
        event.type === 'chat-message' &&
        event.payload.conversationId === conversationId
      ) {
        setMessages((current) => mergeMessages(current, [event.payload]));
      } else if (isActive && event.type === 'connected' && event.reconnected) {
        void load();
      }
    });
  }, [conversationId, load]);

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
      const requestedConversationId = conversationId;
      const isStillActive = (): boolean =>
        mounted.current &&
        activeConversationRef.current === requestedConversationId;
      setIsSending(true);
      setSendError(null);
      try {
        const message = await chatService.sendMessage(
          requestedConversationId,
          content,
        );
        if (isStillActive()) {
          setMessages((current) =>
            mergeMessages(
              current.filter(
                (currentMessage) =>
                  currentMessage.conversationId === requestedConversationId,
              ),
              [message],
            ),
          );
        }
        return true;
      } catch (cause) {
        if (isStillActive()) {
          handleSendFailure(cause);
        }
        return false;
      } finally {
        if (isStillActive()) {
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
      const requestedConversationId = conversationId;
      const isStillActive = (): boolean =>
        mounted.current &&
        activeConversationRef.current === requestedConversationId;
      setIsUploading(true);
      setSendError(null);
      try {
        const message = await chatService.sendImage(
          requestedConversationId,
          file,
        );
        if (isStillActive()) {
          setMessages((current) =>
            mergeMessages(
              current.filter(
                (currentMessage) =>
                  currentMessage.conversationId === requestedConversationId,
              ),
              [message],
            ),
          );
        }
        return true;
      } catch (cause) {
        if (isStillActive()) {
          handleSendFailure(cause);
        }
        return false;
      } finally {
        if (isStillActive()) {
          setIsUploading(false);
        }
      }
    },
    [conversationId, handleSendFailure, readOnly],
  );

  const reload = useCallback((): void => {
    void load();
  }, [load]);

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

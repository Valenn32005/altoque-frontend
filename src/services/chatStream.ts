/**
 * Canal SSE del chat (US 16): mensajes, notificaciones y presencia.
 *
 * El envío de mensajes sigue por REST; este módulo solo recibe eventos del
 * backend. `EventSource` se reconecta con backoff exponencial y, al volver,
 * emite `connected` con `reconnected: true` para que los hooks resincronicen
 * el historial y la bandeja (sin polling periódico).
 */
import { getAuthToken } from './apiClient';
import { isChatMessage, type ChatMessage } from '../types/chat';
import {
  isAppNotification,
  type AppNotification,
} from '../types/notification';

export interface ChatPresenceEvent {
  readonly userId: number;
  readonly online: boolean;
}

export interface NotificationsReadEvent {
  readonly conversationId: number;
}

export interface PendingReviewStreamEvent {
  readonly serviceRequestId: number;
  readonly serviceTitle?: string;
  readonly tradeName?: string;
  readonly role?: 'CLIENT' | 'PROFESSIONAL';
  readonly targetName?: string;
  readonly completedAt?: string;
}

export interface RatingSubmittedStreamEvent {
  readonly serviceRequestId: number;
  readonly role?: string;
}

export type ChatStreamEvent =
  | { readonly type: 'connected'; readonly reconnected: boolean }
  | { readonly type: 'disconnected' }
  | { readonly type: 'chat-message'; readonly payload: ChatMessage }
  | { readonly type: 'notification'; readonly payload: AppNotification }
  | { readonly type: 'presence'; readonly payload: ChatPresenceEvent }
  | { readonly type: 'notifications-read'; readonly payload: NotificationsReadEvent }
  | { readonly type: 'pending-review'; readonly payload: PendingReviewStreamEvent }
  | { readonly type: 'rating-submitted'; readonly payload: RatingSubmittedStreamEvent };

type ChatStreamListener = (event: ChatStreamEvent) => void;

const STREAM_PATH = '/api/v1/chat/stream';
const MAX_RECONNECT_DELAY_MS = 30_000;
const BASE_RECONNECT_DELAY_MS = 1_000;

type EventSourceFactory = (url: string) => EventSource | null;

const listeners = new Set<ChatStreamListener>();
let source: EventSource | null = null;
let reconnectTimer: number | null = null;
let reconnectAttempt = 0;
let manualClose = false;
let connected = false;
let everConnected = false;
let eventSourceFactory: EventSourceFactory | null = null;

function defaultEventSourceFactory(url: string): EventSource | null {
  if (typeof EventSource === 'undefined') {
    return null;
  }
  return new EventSource(url);
}

/** Inyecta una factoría de `EventSource` (tests). */
export function setEventSourceFactory(
  factory: EventSourceFactory | null,
): void {
  eventSourceFactory = factory;
}

function buildStreamUrl(token: string): string {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
  return `${base}${STREAM_PATH}?token=${encodeURIComponent(token)}`;
}

function emit(event: ChatStreamEvent): void {
  listeners.forEach((listener) => listener(event));
}

function parseEvent<T>(
  raw: string,
  guard: (value: unknown) => value is T,
): T | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return guard(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isPresenceEvent(value: unknown): value is ChatPresenceEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.userId === 'number' && typeof candidate.online === 'boolean'
  );
}

function isNotificationsReadEvent(
  value: unknown,
): value is NotificationsReadEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return typeof (value as Record<string, unknown>).conversationId === 'number';
}

function isPendingReviewStreamEvent(
  value: unknown,
): value is PendingReviewStreamEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return typeof (value as Record<string, unknown>).serviceRequestId === 'number';
}

function isRatingSubmittedStreamEvent(
  value: unknown,
): value is RatingSubmittedStreamEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return typeof (value as Record<string, unknown>).serviceRequestId === 'number';
}

function handleEvent(eventName: string, raw: string): void {
  switch (eventName) {
    case 'chat-message': {
      const payload = parseEvent(raw, isChatMessage);
      if (payload !== null) {
        emit({ type: 'chat-message', payload });
      }
      break;
    }
    case 'notification': {
      const payload = parseEvent(raw, isAppNotification);
      if (payload !== null) {
        emit({ type: 'notification', payload });
      }
      break;
    }
    case 'presence': {
      const payload = parseEvent(raw, isPresenceEvent);
      if (payload !== null) {
        emit({ type: 'presence', payload });
      }
      break;
    }
    case 'notifications-read': {
      const payload = parseEvent(raw, isNotificationsReadEvent);
      if (payload !== null) {
        emit({ type: 'notifications-read', payload });
      }
      break;
    }
    case 'pending-review': {
      const payload = parseEvent(raw, isPendingReviewStreamEvent);
      if (payload !== null) {
        emit({ type: 'pending-review', payload });
      }
      break;
    }
    case 'rating-submitted': {
      const payload = parseEvent(raw, isRatingSubmittedStreamEvent);
      if (payload !== null) {
        emit({ type: 'rating-submitted', payload });
      }
      break;
    }
    default:
      break;
  }
}

function scheduleReconnect(): void {
  if (manualClose || reconnectTimer !== null) {
    return;
  }
  if (getAuthToken() === null) {
    return;
  }
  const delay = Math.min(
    MAX_RECONNECT_DELAY_MS,
    BASE_RECONNECT_DELAY_MS * 2 ** reconnectAttempt,
  );
  reconnectAttempt += 1;
  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    openSource();
  }, delay);
}

function openSource(): void {
  const token = getAuthToken();
  if (token === null) {
    return;
  }
  const createSource = eventSourceFactory ?? defaultEventSourceFactory;
  const next = createSource(buildStreamUrl(token));
  if (next === null) {
    return;
  }
  source = next;

  next.onopen = () => {
    connected = true;
    reconnectAttempt = 0;
    const reconnected = everConnected;
    everConnected = true;
    emit({ type: 'connected', reconnected });
  };

  next.onerror = () => {
    connected = false;
    emit({ type: 'disconnected' });
    next.close();
    if (source === next) {
      source = null;
    }
    scheduleReconnect();
  };

  for (const eventName of [
    'chat-message',
    'notification',
    'presence',
    'notifications-read',
    'pending-review',
    'rating-submitted',
  ]) {
    next.addEventListener(eventName, (event) => {
      const data = (event as MessageEvent).data;
      if (typeof data === 'string') {
        handleEvent(eventName, data);
      }
    });
  }
}

/** Abre el canal si hay sesión; idempotente. */
export function connectChatStream(): void {
  manualClose = false;
  if (source !== null || reconnectTimer !== null) {
    return;
  }
  openSource();
}

/** Cierra el canal y detiene las reconexiones (logout o desmontaje). */
export function disconnectChatStream(): void {
  manualClose = true;
  connected = false;
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (source !== null) {
    source.close();
    source = null;
  }
  emit({ type: 'disconnected' });
}

export function subscribeChatStream(
  listener: ChatStreamListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isChatStreamConnected(): boolean {
  return connected;
}

/** Limpia el singleton entre tests. */
export function resetChatStreamForTests(): void {
  disconnectChatStream();
  listeners.clear();
  everConnected = false;
  reconnectAttempt = 0;
  eventSourceFactory = null;
}

/**
 * Bus interno de eventos de UI en tiempo real (US 16).
 *
 * Desacopla el canal SSE de los componentes: `useChat`, `useNotifications` y
 * los toasts se suscriben acá sin conocerse entre sí.
 */

export interface RealtimeToast {
  readonly id: number;
  readonly title: string;
  readonly message: string;
  readonly conversationId: number | null;
}

export interface RatingSubmittedEvent {
  readonly serviceRequestId: number;
  readonly role?: 'CLIENT' | 'PROFESSIONAL';
}

type ToastListener = (toast: RealtimeToast) => void;
type ChatOpenedListener = (conversationId: number) => void;
type RatingSubmittedListener = (event: RatingSubmittedEvent) => void;

const toastListeners = new Set<ToastListener>();
const chatOpenedListeners = new Set<ChatOpenedListener>();
const ratingSubmittedListeners = new Set<RatingSubmittedListener>();

let toastSequence = 0;
let activeConversationId: number | null = null;

export function setActiveConversationId(conversationId: number | null): void {
  activeConversationId = conversationId;
}

export function getActiveConversationId(): number | null {
  return activeConversationId;
}

export function emitRealtimeToast(
  input: Omit<RealtimeToast, 'id'>,
): void {
  toastSequence += 1;
  const toast: RealtimeToast = { ...input, id: toastSequence };
  toastListeners.forEach((listener) => listener(toast));
}

export function subscribeRealtimeToasts(listener: ToastListener): () => void {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
}

/** Avisa que el usuario abrió una conversación (marca sus notificaciones leídas). */
export function emitChatOpened(conversationId: number): void {
  chatOpenedListeners.forEach((listener) => listener(conversationId));
}

export function subscribeChatOpened(listener: ChatOpenedListener): () => void {
  chatOpenedListeners.add(listener);
  return () => {
    chatOpenedListeners.delete(listener);
  };
}

/**
 * Avisa localmente que el usuario ya calificó un servicio. Complementa al
 * evento SSE `rating-submitted`: si el stream está caído, los demás
 * consumidores de pendientes (por ejemplo el gate global) se enteran igual.
 */
export function emitRatingSubmitted(event: RatingSubmittedEvent): void {
  ratingSubmittedListeners.forEach((listener) => listener(event));
}

export function subscribeRatingSubmitted(
  listener: RatingSubmittedListener,
): () => void {
  ratingSubmittedListeners.add(listener);
  return () => {
    ratingSubmittedListeners.delete(listener);
  };
}

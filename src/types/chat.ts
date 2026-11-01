/**
 * Tipos y errores del chat interno mínimo (US 9).
 * Contratos fuente:
 * `GET  /api/v1/chat/conversations`
 * `GET  /api/v1/chat/conversations/{id}/messages`
 * `POST /api/v1/chat/conversations/{id}/messages`
 */
import type { ApiErrorResponse } from './clientProfile';

export interface ConversationSummary {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly counterpartUserId: number | null;
  readonly counterpartName: string;
  /** Rol del usuario autenticado dentro de la conversación. */
  readonly myRole: 'CLIENT' | 'PROFESSIONAL';
  /** Vista previa del último mensaje (null si aún no hay mensajes). */
  readonly lastMessagePreview: string | null;
  readonly lastMessageAt: string | null;
  readonly createdAt: string;
}

export interface ChatMessage {
  readonly id: number;
  readonly conversationId: number;
  readonly senderUserId: number | null;
  /** `true` si el mensaje fue enviado por el usuario autenticado. */
  readonly mine: boolean;
  readonly content: string;
  readonly readAt: string | null;
  readonly createdAt: string;
}

export type ChatErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export const CHAT_ERROR_MESSAGES: Record<ChatErrorCode, string> = {
  VALIDATION_ERROR: 'El mensaje no puede estar vacío.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  NOT_FOUND: 'La conversación no existe o no participás de ella.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado en el chat.',
};

export class ChatApiError extends Error {
  readonly code: ChatErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly apiError?: ApiErrorResponse;

  constructor(
    message: string,
    code: ChatErrorCode,
    statusCode?: number,
    isNetworkError = false,
    apiError?: ApiErrorResponse,
  ) {
    super(message);
    this.name = 'ChatApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    this.apiError = apiError;
  }
}

export interface ChatUiError {
  readonly code: ChatErrorCode;
  readonly message: string;
}

export function isConversationSummary(value: unknown): value is ConversationSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.serviceRequestId === 'number' &&
    typeof candidate.serviceRequestTitle === 'string' &&
    (candidate.counterpartUserId === null ||
      typeof candidate.counterpartUserId === 'number') &&
    typeof candidate.counterpartName === 'string' &&
    (candidate.myRole === 'CLIENT' || candidate.myRole === 'PROFESSIONAL') &&
    (candidate.lastMessagePreview === null ||
      typeof candidate.lastMessagePreview === 'string') &&
    (candidate.lastMessageAt === null || typeof candidate.lastMessageAt === 'string') &&
    typeof candidate.createdAt === 'string'
  );
}

export function isConversationSummaryList(
  value: unknown,
): value is readonly ConversationSummary[] {
  return Array.isArray(value) && value.every(isConversationSummary);
}

export function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.conversationId === 'number' &&
    (candidate.senderUserId === null || typeof candidate.senderUserId === 'number') &&
    typeof candidate.mine === 'boolean' &&
    typeof candidate.content === 'string' &&
    (candidate.readAt === null || typeof candidate.readAt === 'string') &&
    typeof candidate.createdAt === 'string'
  );
}

export function isChatMessageList(value: unknown): value is readonly ChatMessage[] {
  return Array.isArray(value) && value.every(isChatMessage);
}

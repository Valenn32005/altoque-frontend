/**
 * Tipos y errores del chat interno Cliente–Profesional (US 9, extendido en US 16).
 * Contratos fuente:
 * `GET  /api/v1/chat/conversations`
 * `GET  /api/v1/chat/conversations/{id}/messages`
 * `POST /api/v1/chat/conversations/{id}/messages`
 * `POST /api/v1/chat/conversations/{id}/messages/images`
 */
import type { ApiErrorResponse } from './clientProfile';

/** Tipo de contenido de un mensaje de chat. */
export type MessageType = 'TEXT' | 'IMAGE';

/** Metadatos de una imagen adjunta a un mensaje de chat. */
export interface ChatAttachment {
  /** URL pública de la imagen (`/media/{storageKey}`). */
  readonly imageUrl: string;
  readonly contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  /** Tamaño en bytes; entero entre 1 y 5 242 880 (5 MB). */
  readonly sizeBytes: number;
  readonly originalFilename: string | null;
}

export interface ConversationSummary {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly counterpartUserId: number | null;
  readonly counterpartName: string;
  /** Rol del usuario autenticado dentro de la conversación. */
  readonly myRole: 'CLIENT' | 'PROFESSIONAL';
  /** Tipo del último mensaje (null si aún no hay mensajes). */
  readonly lastMessageType: MessageType | null;
  /** Vista previa del último mensaje (`[Imagen]` si es una imagen). */
  readonly lastMessagePreview: string | null;
  readonly lastMessageAt: string | null;
  readonly createdAt: string;
  /** `true` si la contraparte registró actividad en los últimos 60 s. */
  readonly counterpartOnline: boolean;
  /** Foto de perfil de la contraparte; null si no tiene. */
  readonly counterpartImageUrl?: string | null;
  /** UUID público del profesional cuando la contraparte es profesional. */
  readonly counterpartPublicId?: string | null;
  /** Plan del profesional cuando la contraparte lo es (US 30). */
  readonly counterpartBadge?: 'PRO' | 'MAX' | null;
  /** Identidad verificada del profesional contraparte (US 34). */
  readonly counterpartIdentityVerified?: boolean | null;
}

export interface ChatMessage {
  readonly id: number;
  readonly conversationId: number;
  readonly senderUserId: number | null;
  /** `true` si el mensaje fue enviado por el usuario autenticado. */
  readonly mine: boolean;
  readonly type: MessageType;
  /** Texto del mensaje; `null` cuando `type === 'IMAGE'`. */
  readonly content: string | null;
  /** Adjunto presente solo cuando `type === 'IMAGE'`. */
  readonly attachment: ChatAttachment | null;
  readonly readAt: string | null;
  readonly createdAt: string;
}

export type ChatErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CHAT_READ_ONLY'
  | 'IMAGE_TOO_LARGE'
  | 'UNSUPPORTED_IMAGE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export const CHAT_ERROR_MESSAGES: Record<ChatErrorCode, string> = {
  VALIDATION_ERROR: 'El mensaje no puede estar vacío.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permisos para acceder a esta conversación.',
  NOT_FOUND: 'La conversación no existe o no participás de ella.',
  CHAT_READ_ONLY:
    'La contratación finalizó o fue cancelada: el chat es de solo lectura.',
  IMAGE_TOO_LARGE: 'La imagen supera el tamaño máximo permitido de 5 MB.',
  UNSUPPORTED_IMAGE:
    'Formato no permitido. Solo se aceptan imágenes .jpg, .jpeg, .png o .webp.',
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

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

function isMessageType(value: unknown): value is MessageType {
  return value === 'TEXT' || value === 'IMAGE';
}

export function isChatAttachment(value: unknown): value is ChatAttachment {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.imageUrl === 'string' &&
    candidate.imageUrl.trim().length > 0 &&
    (candidate.contentType === 'image/jpeg' ||
      candidate.contentType === 'image/png' || candidate.contentType === 'image/webp') &&
    typeof candidate.sizeBytes === 'number' &&
    Number.isInteger(candidate.sizeBytes) &&
    candidate.sizeBytes > 0 &&
    candidate.sizeBytes <= MAX_ATTACHMENT_BYTES &&
    (candidate.originalFilename === null ||
      typeof candidate.originalFilename === 'string')
  );
}

export function isConversationSummary(value: unknown): value is ConversationSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const lastMessageType = candidate.lastMessageType;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.serviceRequestId === 'number' &&
    typeof candidate.serviceRequestTitle === 'string' &&
    (candidate.counterpartUserId === null ||
      typeof candidate.counterpartUserId === 'number') &&
    typeof candidate.counterpartName === 'string' &&
    (candidate.myRole === 'CLIENT' || candidate.myRole === 'PROFESSIONAL') &&
    (lastMessageType === undefined ||
      lastMessageType === null ||
      isMessageType(lastMessageType)) &&
    (candidate.lastMessagePreview === null ||
      typeof candidate.lastMessagePreview === 'string') &&
    (candidate.lastMessageAt === null || typeof candidate.lastMessageAt === 'string') &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.counterpartOnline === 'boolean' &&
    (candidate.counterpartImageUrl === undefined ||
      candidate.counterpartImageUrl === null ||
      typeof candidate.counterpartImageUrl === 'string') &&
    (candidate.counterpartPublicId === undefined ||
      candidate.counterpartPublicId === null ||
      typeof candidate.counterpartPublicId === 'string')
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
  const rawType = candidate.type;
  const type: MessageType | null =
    rawType === undefined ? 'TEXT' : isMessageType(rawType) ? rawType : null;
  if (type === null) {
    return false;
  }
  const baseIsValid =
    typeof candidate.id === 'number' &&
    typeof candidate.conversationId === 'number' &&
    (candidate.senderUserId === null || typeof candidate.senderUserId === 'number') &&
    typeof candidate.mine === 'boolean' &&
    (candidate.readAt === null || typeof candidate.readAt === 'string') &&
    typeof candidate.createdAt === 'string';
  if (!baseIsValid) {
    return false;
  }
  if (type === 'IMAGE') {
    return candidate.content === null && isChatAttachment(candidate.attachment);
  }
  return (
    typeof candidate.content === 'string' &&
    (candidate.attachment === null || candidate.attachment === undefined)
  );
}

export function isChatMessageList(value: unknown): value is readonly ChatMessage[] {
  return Array.isArray(value) && value.every(isChatMessage);
}

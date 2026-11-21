/**
 * Tipos y errores de la bandeja de notificaciones in-app (US 9, extendido en US 28).
 * Contrato fuente: `GET /api/v1/notifications`, `GET /api/v1/notifications/{id}`,
 * `PATCH /api/v1/notifications/{id}/leida`, `PATCH /api/v1/notifications/leidas`.
 */
import type { ApiErrorResponse } from './clientProfile';

export type NotificationType =
  | 'QUOTATION_RECEIVED'
  | 'QUOTATION_ACCEPTED'
  | 'QUOTATION_REJECTED'
  | 'CHAT_MESSAGE'
  | 'SERVICE_REQUEST_OFFER'
  /** US 37: nueva solicitud urgente elegible en la zona del profesional. */
  | 'URGENT_REQUEST'
  /** US 30: nueva solicitud elegible con ventana anticipada según el plan. */
  | 'NEW_SERVICE_REQUEST'
  /** US 17: el cliente modificó una solicitud con cotizaciones enviadas. */
  | 'SERVICE_REQUEST_UPDATED'
  /** US 13: liquidación transferida a la cuenta del profesional. */
  | 'PAYMENT_SETTLED'
  /** US 13: se acreditó un pago pero falta vincular la cuenta bancaria. */
  | 'PAYMENT_BANK_ACCOUNT_REQUIRED'
  /** Un administrador cambió la comisión de la plataforma: aviso a todos los profesionales. */
  | 'PLATFORM_COMMISSION_UPDATED'
  /** Un administrador cambió los precios de los planes premium: aviso a todos los profesionales. */
  | 'PLATFORM_PLANS_UPDATED'
  /** US 15: un cliente inició un reclamo sobre un trabajo del profesional. */
  | 'DISPUTE_OPENED'
  | 'DISPUTE_RESOLVED';

/**
 * Categorías de filtrado de la bandeja de notificaciones (US 26).
 * Agrupa los `NotificationType` en secciones presentables al usuario.
 */
export type NotificationCategory =
  | 'ALL'
  | 'MESSAGES'
  | 'QUOTES'
  | 'REQUEST_STATUS'
  | 'PAYMENTS';

export interface AppNotification {
  readonly id: number;
  readonly type: NotificationType | string;
  readonly title: string;
  readonly message: string;
  readonly quotationId: number | null;
  readonly serviceRequestId: number | null;
  /** Conversación de chat asociada (US 16), si corresponde. */
  readonly conversationId: number | null;
  readonly readAt: string | null;
  readonly createdAt: string;
  /** Metadatos contextuales extendidos para US 26 y US 27 */
  readonly requestTitle?: string | null;
  readonly professionalName?: string | null;
  readonly clientName?: string | null;
  readonly amount?: number | null;
  readonly isUrgent?: boolean;
  readonly urgencyDistanceKm?: number | null;
  readonly targetUrl?: string | null;
  /** Ruta de navegación calculada por el backend (solo se usa para DISPUTE_OPENED). */
  readonly deepLink?: string | null;
}

export type NotificationErrorCode =
  | 'UNAUTHORIZED'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export const NOTIFICATION_ERROR_MESSAGES: Record<NotificationErrorCode, string> = {
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado con las notificaciones.',
};

export class NotificationApiError extends Error {
  readonly code: NotificationErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly apiError?: ApiErrorResponse;

  constructor(
    message: string,
    code: NotificationErrorCode,
    statusCode?: number,
    isNetworkError = false,
    apiError?: ApiErrorResponse,
  ) {
    super(message);
    this.name = 'NotificationApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    this.apiError = apiError;
  }
}

export function isAppNotification(value: unknown): value is AppNotification {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.type === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.message === 'string' &&
    (candidate.quotationId === null || typeof candidate.quotationId === 'number') &&
    (candidate.serviceRequestId === null ||
      typeof candidate.serviceRequestId === 'number') &&
    (candidate.conversationId === null ||
      typeof candidate.conversationId === 'number') &&
    (candidate.readAt === null || typeof candidate.readAt === 'string') &&
    typeof candidate.createdAt === 'string' &&
    (candidate.requestTitle === undefined ||
      candidate.requestTitle === null ||
      typeof candidate.requestTitle === 'string') &&
    (candidate.professionalName === undefined ||
      candidate.professionalName === null ||
      typeof candidate.professionalName === 'string') &&
    (candidate.amount === undefined ||
      candidate.amount === null ||
      typeof candidate.amount === 'number') &&
    (candidate.clientName === undefined ||
      candidate.clientName === null ||
      typeof candidate.clientName === 'string') &&
    (candidate.isUrgent === undefined ||
      candidate.isUrgent === null ||
      typeof candidate.isUrgent === 'boolean') &&
    (candidate.urgencyDistanceKm === undefined ||
      candidate.urgencyDistanceKm === null ||
      typeof candidate.urgencyDistanceKm === 'number') &&
    (candidate.targetUrl === undefined ||
      candidate.targetUrl === null ||
      typeof candidate.targetUrl === 'string')
  );
}

export function isAppNotificationList(value: unknown): value is readonly AppNotification[] {
  return Array.isArray(value) && value.every(isAppNotification);
}

/** Error ya normalizado para la UI. */
export interface NotificationUiError {
  readonly code: string;
  readonly message: string;
}

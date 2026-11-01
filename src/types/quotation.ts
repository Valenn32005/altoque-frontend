/**
 * Tipos, errores y type guards del módulo de cotizaciones (US-4B).
 * Contrato fuente:
 * `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`.
 */
import type { ApiErrorResponse } from './clientProfile';

export type QuotationStatus = 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

const QUOTATION_STATUSES: readonly QuotationStatus[] = [
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'CANCELLED',
];

export interface CreateQuotationRequest {
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note?: string;
}

export interface QuotationResponse {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note?: string | null;
  readonly distanceKm: number | null;
  readonly status: QuotationStatus;
  /** Fecha ISO-8601 informada por el backend. */
  readonly createdAt: string;
}

/**
 * Presupuesto recibido por el Cliente (US 19C).
 * Paridad con `QuotationSummaryDTO` del backend. Incluye la distancia
 * congelada al envío y nunca coordenadas del profesional.
 */
export interface QuotationSummary {
  readonly id: number;
  readonly professionalId: string;
  readonly professionalName: string;
  readonly professionalImageUrl: string | null;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note: string | null;
  readonly distanceKm: number | null;
  readonly status: QuotationStatus;
  /** Fecha ISO-8601 informada por el backend. */
  readonly createdAt: string;
  /** US 9: chat habilitado; presente solo cuando la cotización está aceptada. */
  readonly conversationId?: number | null;
}

/**
 * Resultado de la aceptación de una cotización por el Cliente (US 9).
 * Paridad con `AcceptQuotationResponseDTO` del backend. `conversationId`
 * identifica el chat interno habilitado por la contratación.
 */
export interface AcceptQuotationResponse {
  readonly quotationId: number;
  readonly serviceRequestId: number;
  readonly serviceRequestStatus: string;
  readonly conversationId: number;
  readonly amount: number;
  readonly acceptedAt: string;
}

/**
 * Resumen del presupuesto propio que el backend incluye en el detalle de la
 * solicitud (`hasQuotation` / `myQuotation`) para mostrar el indicador al
 * reabrir la pantalla.
 */
export interface ProfessionalQuotationPreview {
  readonly id: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  /** US 19C: distancia congelada; opcional por compatibilidad. */
  readonly distanceKm?: number | null;
  readonly status: QuotationStatus;
  readonly createdAt: string;
  /** US 9: chat habilitado; presente solo cuando la cotización está aceptada. */
  readonly conversationId?: number | null;
}

export type QuotationErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'NOT_QUOTABLE'
  | 'DUPLICATE'
  | 'ALREADY_PROCESSED'
  | 'REQUEST_NOT_ACTIVE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class QuotationApiError extends Error {
  readonly code: QuotationErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly apiError?: ApiErrorResponse;

  constructor(
    message: string,
    code: QuotationErrorCode,
    statusCode?: number,
    isNetworkError = false,
    apiError?: ApiErrorResponse,
  ) {
    super(message);
    this.name = 'QuotationApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    this.apiError = apiError;
  }
}

export interface QuotationUiError {
  readonly code: QuotationErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

/**
 * Mensajes de respaldo por código. El `message` del backend siempre tiene
 * prioridad cuando es un string no vacío.
 */
export const QUOTATION_ERROR_MESSAGES: Record<QuotationErrorCode, string> = {
  VALIDATION_ERROR: 'Revisá los datos del presupuesto e intentá nuevamente.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para enviar presupuestos.',
  NOT_FOUND: 'La solicitud ya no está disponible.',
  NOT_QUOTABLE: 'Esta solicitud ya no acepta presupuestos.',
  DUPLICATE: 'Ya enviaste un presupuesto para esta solicitud.',
  ALREADY_PROCESSED: 'Esta cotización ya fue procesada.',
  REQUEST_NOT_ACTIVE:
    'La solicitud ya está contratada, completada o cancelada.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

export function isQuotationStatus(value: unknown): value is QuotationStatus {
  return (
    typeof value === 'string' &&
    QUOTATION_STATUSES.some((status) => status === value)
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPositiveInteger(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isInteger(value) && value > 0;
}

export function isProfessionalQuotationPreview(
  value: unknown,
): value is ProfessionalQuotationPreview {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isFiniteNumber(candidate.id) &&
    isFiniteNumber(candidate.amount) &&
    isPositiveInteger(candidate.estimatedMinutes) &&
    (candidate.distanceKm === undefined ||
      candidate.distanceKm === null ||
      isFiniteNumber(candidate.distanceKm)) &&
    isQuotationStatus(candidate.status) &&
    typeof candidate.createdAt === 'string' &&
    (candidate.conversationId === undefined ||
      candidate.conversationId === null ||
      isFiniteNumber(candidate.conversationId))
  );
}

export function isQuotationSummary(value: unknown): value is QuotationSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isFiniteNumber(candidate.id) &&
    typeof candidate.professionalId === 'string' &&
    candidate.professionalId.trim().length > 0 &&
    typeof candidate.professionalName === 'string' &&
    (candidate.professionalImageUrl === null ||
      typeof candidate.professionalImageUrl === 'string') &&
    isFiniteNumber(candidate.amount) &&
    isPositiveInteger(candidate.estimatedMinutes) &&
    (candidate.note === null || typeof candidate.note === 'string') &&
    (candidate.distanceKm === null || isFiniteNumber(candidate.distanceKm)) &&
    isQuotationStatus(candidate.status) &&
    typeof candidate.createdAt === 'string' &&
    (candidate.conversationId === undefined ||
      candidate.conversationId === null ||
      isFiniteNumber(candidate.conversationId))
  );
}

export function isQuotationSummaryList(
  value: unknown,
): value is readonly QuotationSummary[] {
  return Array.isArray(value) && value.every(isQuotationSummary);
}

export function isQuotationResponse(value: unknown): value is QuotationResponse {  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isFiniteNumber(candidate.id) &&
    isFiniteNumber(candidate.serviceRequestId) &&
    isFiniteNumber(candidate.amount) &&
    isPositiveInteger(candidate.estimatedMinutes) &&
    (candidate.note === undefined ||
      candidate.note === null ||
      typeof candidate.note === 'string') &&
    (candidate.distanceKm === null || isFiniteNumber(candidate.distanceKm)) &&
    isQuotationStatus(candidate.status) &&
    typeof candidate.createdAt === 'string'
  );
}

export function isAcceptQuotationResponse(
  value: unknown,
): value is AcceptQuotationResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isFiniteNumber(candidate.quotationId) &&
    isFiniteNumber(candidate.serviceRequestId) &&
    isFiniteNumber(candidate.conversationId) &&
    typeof candidate.serviceRequestStatus === 'string' &&
    isFiniteNumber(candidate.amount) &&
    typeof candidate.acceptedAt === 'string'
  );
}

/** Convierte un error cualquiera al modelo de error de la UI. */
export function toQuotationUiError(error: unknown): QuotationUiError {
  if (error instanceof QuotationApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message };
  }

  return { code: 'UNKNOWN', message: QUOTATION_ERROR_MESSAGES.UNKNOWN };
}

/**
 * Tipos y errores del panel de solicitudes del profesional (US-4A).
 * Paridad exacta con los DTOs del contrato:
 * `GET /api/v1/professionals/me/service-requests`.
 */
import type { ApiErrorResponse } from './clientProfile';
import type { ProfessionalQuotationPreview } from './quotation';

export type ProfessionalServiceRequestStatus =
  | 'OPEN'
  | 'IN_QUOTATION'
  | 'HIRED'
  /** US 15: el cliente inició un reclamo y el trabajo quedó retenido. */
  | 'IN_DISPUTE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CLOSED';

export interface ProfessionalServiceRequestPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

export interface ProfessionalServiceRequestSummary {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  /** `null` cuando la solicitud no tiene coordenadas registradas. */
  readonly distanceKm: number | null;
  readonly status: ProfessionalServiceRequestStatus;
  /** US 19A: destaca la solicitud como urgente en el feed. */
  readonly isUrgent?: boolean;
  readonly clientRating?: number | null;
  /** Fecha ISO-8601 informada por el backend. */
  readonly createdAt: string;
}

export interface ProfessionalServiceRequestDetail
  extends ProfessionalServiceRequestSummary {
  /**
   * Identificador del cliente solicitante.
   * Permite consultar el perfil del cliente vía GET /api/v1/clients/{clientId}/profile.
   */
  readonly clientId: number;
  readonly availability: string;
  readonly preferredDate?: string | null;
  readonly preferredTimeSlots?: readonly string[];
  readonly preferredDaysOfWeek?: readonly string[];
  readonly preferredHours?: readonly number[];
  readonly photos: readonly ProfessionalServiceRequestPhoto[];
  /**
   * US 4B: indica si el profesional autenticado ya envió una cotización.
   * Opcional para tolerar respuestas de backends previos.
   */
  readonly hasQuotation?: boolean;
  /** US 4B: resumen de la cotización propia, si existe. */
  readonly myQuotation?: ProfessionalQuotationPreview | null;
  /**
   * US 15: identificador de la disputa abierta sobre el trabajo, si existe.
   * Opcional para tolerar respuestas de backends previos a la US 15.
   */
  readonly disputeId?: number | null;
}

/** US 11: resultado de marcar el trabajo como finalizado. */
export interface ServiceCompletionResponse {
  readonly serviceRequestId: number;
  readonly status: string;
  /** Oficio/categoría del trabajo finalizado; ausente si no tiene uno. */
  readonly tradeName?: string | null;
  /** Instante de conformidad del cliente al validar el código. */
  readonly completedAt?: string | null;
}

export function isServiceCompletionResponse(
  value: unknown,
): value is ServiceCompletionResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.serviceRequestId === 'number' &&
    Number.isFinite(candidate.serviceRequestId) &&
    typeof candidate.status === 'string' &&
    candidate.status.trim().length > 0
  );
}

export interface ServiceRequestPage<T> {
  /** Puede ser `[]` con `totalElements > 0` (página fuera de rango). */
  readonly content: readonly T[];
  /** Página base 0 confirmada por el backend. */
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
}

export type ProfessionalServiceRequestPage =
  ServiceRequestPage<ProfessionalServiceRequestSummary>;

export type ProfessionalSolicitudErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'COVERAGE_NOT_CONFIGURED'
  | 'INVALID_CONFIRMATION_CODE'
  | 'SERVICE_NOT_COMPLETABLE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class ProfessionalSolicitudApiError extends Error {
  readonly code: ProfessionalSolicitudErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly apiError?: ApiErrorResponse;

  constructor(
    message: string,
    code: ProfessionalSolicitudErrorCode,
    statusCode?: number,
    isNetworkError = false,
    apiError?: ApiErrorResponse,
  ) {
    super(message);
    this.name = 'ProfessionalSolicitudApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    this.apiError = apiError;
  }
}

export interface ProfessionalSolicitudUiError {
  readonly code: ProfessionalSolicitudErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

/**
 * Mensajes de respaldo por código. El `message` del backend siempre tiene
 * prioridad cuando es un string no vacío.
 */
export const PROFESSIONAL_SOLICITUD_ERROR_MESSAGES: Record<
  ProfessionalSolicitudErrorCode,
  string
> = {
  VALIDATION_ERROR:
    'Error en la solicitud. Revisá los parámetros e intentá nuevamente.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para ver estas solicitudes.',
  NOT_FOUND: 'La solicitud solicitada no está disponible.',
  COVERAGE_NOT_CONFIGURED:
    'Configurá tu ubicación y tu radio de cobertura para ver solicitudes compatibles.',
  INVALID_CONFIRMATION_CODE:
    'El código de confirmación es incorrecto. Verificalo con el cliente e intentá nuevamente.',
  SERVICE_NOT_COMPLETABLE:
    'El trabajo ya no está pendiente de realización o está en disputa.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

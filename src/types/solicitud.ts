/**
 * Tipos y errores del módulo de solicitudes de servicio (US 5).
 * Paridad con los DTOs JSON de `ServiceRequestDTO` (backend, camelCase).
 */
import type { Trade } from './auth';

export type ServiceRequestStatus =
  | 'OPEN'
  | 'IN_QUOTATION'
  | 'HIRED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ServiceRequestPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

export interface ServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly status: ServiceRequestStatus;
  readonly photos: readonly ServiceRequestPhoto[];
  /** Fecha ISO 8601 informada por el backend. */
  readonly createdAt: string;
  /** US 18: motivo de la cancelación; null si no está cancelada. */
  readonly cancelReason: ServiceRequestCancelReason | null;
  /** US 18: instante de la cancelación; null si no está cancelada. */
  readonly cancelledAt: string | null;
}

/** Oficio del catálogo mostrado en la pantalla de nueva solicitud. */
export type RequestTrade = Trade;

export interface CreateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
  /** US 19B: coordenadas capturadas por geolocalización al publicar. */
  readonly serviceLatitude?: number;
  readonly serviceLongitude?: number;
}

/**
 * US 17: edición de una solicitud activa. `photos` en `null` conserva las
 * fotos actuales; una lista reemplaza por completo el conjunto adjunto.
 */
export interface UpdateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[] | null;
}

export type ServiceRequestErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'FILE_TOO_LARGE'
  | 'INVALID_FORMAT'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

/** US 18: motivos predefinidos de cancelación (paridad con el backend). */
export type ServiceRequestCancelReason =
  | 'NO_LONGER_NEEDED'
  | 'FOUND_OTHER_PROFESSIONAL'
  | 'DELAYED_QUOTES'
  | 'BUDGET_TOO_HIGH'
  | 'OTHER';

export const CANCEL_REASON_OPTIONS: readonly {
  readonly value: ServiceRequestCancelReason;
  readonly label: string;
}[] = [
  { value: 'NO_LONGER_NEEDED', label: 'Ya no necesito el servicio' },
  { value: 'FOUND_OTHER_PROFESSIONAL', label: 'Encontré un profesional por otro medio' },
  { value: 'DELAYED_QUOTES', label: 'Demora en recibir cotizaciones' },
  { value: 'BUDGET_TOO_HIGH', label: 'El presupuesto fue muy alto' },
  { value: 'OTHER', label: 'Otro motivo' },
];

export class ServiceRequestApiError extends Error {
  readonly statusCode?: number;
  readonly code: ServiceRequestErrorCode;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    code: ServiceRequestErrorCode,
    statusCode?: number,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'ServiceRequestApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

export interface ServiceRequestUiError {
  readonly code: ServiceRequestErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

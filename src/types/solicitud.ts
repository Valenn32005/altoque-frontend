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
  readonly availability: string | null;
  readonly status: ServiceRequestStatus;
  readonly photos: readonly ServiceRequestPhoto[];
  /** Fecha ISO 8601 informada por el backend. */
  readonly createdAt: string;
  /** US 18: motivo de la cancelación; null si no está cancelada. */
  readonly cancelReason: ServiceRequestCancelReason | null;
  /** US 18: instante de la cancelación; null si no está cancelada. */
  readonly cancelledAt: string | null;
  /** US 4B: dirección normalizada por Georef; null en ingreso manual o legado. */
  readonly serviceAddressNormalized?: string | null;
  /** US 4B: aclaraciones de ubicación ("Timbre 3B"); opcional. */
  readonly serviceLocationNotes?: string | null;
  /** US 4B: origen de la coordenada (BROWSER o GEOCODED); null si no hay. */
  readonly locationSource?: ServiceRequestLocationSource | null;
  readonly serviceLatitude?: number | null;
  readonly serviceLongitude?: number | null;
  /** US 4B: fecha deseada (ISO yyyy-MM-dd); null en registros legados. */
  readonly preferredDate?: string | null;
  /** US 4B: franja horaria; null en registros legados. */
  readonly preferredTimeSlot?: ServiceRequestTimeSlot | null;
}

/** US 4B: franjas horarias predefinidas (paridad con el backend). */
export type ServiceRequestTimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

/** US 4B: origen de la geolocalización capturada. */
export type ServiceRequestLocationSource = 'BROWSER' | 'GEOCODED';

/** US 4B: opciones de franja horaria en es-AR. */
export const TIME_SLOT_OPTIONS: readonly {
  readonly value: ServiceRequestTimeSlot;
  readonly label: string;
}[] = [
  { value: 'MORNING', label: 'Mañana (8 a 12)' },
  { value: 'AFTERNOON', label: 'Tarde (12 a 17)' },
  { value: 'EVENING', label: 'Noche (17 a 21)' },
];

/** Oficio del catálogo mostrado en la pantalla de nueva solicitud. */
export type RequestTrade = Trade;

export interface CreateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  /** US 4B: la creación nueva ya no usa el texto libre; queda por legado. */
  readonly availability?: string;
  readonly photos: readonly File[];
  /** US 19B: coordenadas capturadas por geolocalización al publicar. */
  readonly serviceLatitude?: number;
  readonly serviceLongitude?: number;
  /** US 4B: dirección normalizada por Georef (o undefined en ingreso manual). */
  readonly serviceAddressNormalized?: string;
  /** US 4B: aclaraciones de ubicación (opcional). */
  readonly serviceLocationNotes?: string;
  /** US 4B: origen de las coordenadas enviadas. */
  readonly locationSource?: ServiceRequestLocationSource;
  /** US 4B: fecha deseada (ISO yyyy-MM-dd). */
  readonly preferredDate?: string;
  /** US 4B: franja horaria elegida. */
  readonly preferredTimeSlot?: ServiceRequestTimeSlot;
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

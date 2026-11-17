/**
 * Tipos y errores del módulo de solicitudes de servicio (US 5).
 * Paridad con los DTOs JSON de `ServiceRequestDTO` (backend, camelCase).
 */
import type { Trade } from './auth';
import type { ScheduleDay } from './schedule';

export type ServiceRequestStatus =
  | 'OPEN'
  | 'IN_QUOTATION'
  | 'HIRED'
  /** US 14/15: el cliente inició un reclamo y el pago quedó retenido. */
  | 'IN_DISPUTE'
  | 'COMPLETED'
  | 'CANCELLED'
  /** US 13: servicio finalizado y liquidado; no admite editar ni cancelar. */
  | 'CLOSED';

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
  /** US 37: true si la solicitud se publicó como urgente. */
  readonly isUrgent?: boolean;
  readonly photos: readonly ServiceRequestPhoto[];
  /** Fecha ISO 8601 informada por el backend. */
  readonly createdAt: string;
  /** US 18: motivo de la cancelación; null si no está cancelada. */
  readonly cancelReason: ServiceRequestCancelReason | null;
  readonly cancelReasonOther?: string | null;
  /** US 18: instante de la cancelación; null si no está cancelada. */
  readonly cancelledAt: string | null;
  /** US 4B: dirección normalizada por Georef; null en ingreso manual o legado. */
  readonly serviceAddressNormalized?: string | null;
  /** Zona pública (localidad y provincia) visible para profesionales. */
  readonly servicePublicLocation?: string | null;
  /** US 4B: aclaraciones de ubicación ("Timbre 3B"); opcional. */
  readonly serviceLocationNotes?: string | null;
  /** US 4B: origen de la coordenada (BROWSER o GEOCODED); null si no hay. */
  readonly locationSource?: ServiceRequestLocationSource | null;
  readonly serviceLatitude?: number | null;
  readonly serviceLongitude?: number | null;
  /** US 4B: fecha deseada (ISO yyyy-MM-dd); solo en registros creados antes de V116. */
  readonly preferredDate?: string | null;
  /** US 4B: franja horaria; null en registros legados. */
  readonly preferredTimeSlot?: ServiceRequestTimeSlot | null;
  readonly preferredTimeSlots?: readonly ServiceRequestTimeSlot[] | null;
  /** US 4B (V116): días preferidos (nombres de DayOfWeek, ordenados); null en legados. */
  readonly preferredDaysOfWeek?: readonly (ScheduleDay | string)[] | null;
  /** US 4B (V116): horas fraccionadas dentro de la franja (8..20); null si solo franja. */
  readonly preferredHours?: readonly number[] | null;
  /** US 12: código de confirmación del servicio; solo visible para el cliente. */
  readonly confirmationCode?: string | null;
  /** US 12: instante en que se confirmó la conformidad del servicio. */
  readonly confirmedAt?: string | null;
  /** US 12: indica si el cliente inició un reclamo tentativo. */
  readonly claimInitiated?: boolean | null;
  /** US 12: instante en que se inició el reclamo tentativo. */
  readonly claimInitiatedAt?: string | null;
  /** US 12: motivo u observaciones preliminares del reclamo tentativo. */
  readonly claimReason?: string | null;
  /**
   * US 13: identificador del pago asociado (solo en el detalle del cliente).
   * null/ausente si la solicitud no tiene pago (anterior a la US 13 o sin contratar).
   */
  readonly paymentId?: number | null;
}

/**
 * US 37: respuesta de la creación. `notifiedProfessionalsCount` solo viene
 * poblado en el alta (cantidad de profesionales elegibles alertados).
 */
export interface CreateServiceRequestResponse extends ServiceRequest {
  readonly notifiedProfessionalsCount: number;
}

/** US 37: disponibilidad fija de toda solicitud urgente. */
export const IMMEDIATE_AVAILABILITY_LABEL = 'Lo antes posible';

/** US 4B: franjas horarias predefinidas (paridad con el backend). */
export type ServiceRequestTimeSlot = 'MORNING' | 'AFTERNOON' | 'EVENING';

/** US 4B (V116): rango de horas [inicio, fin) de cada franja (paridad backend). */
export const TIME_SLOT_HOURS: Readonly<Record<ServiceRequestTimeSlot, readonly number[]>> = {
  MORNING: [8, 9, 10, 11],
  AFTERNOON: [12, 13, 14, 15, 16],
  EVENING: [17, 18, 19, 20],
};

/** US 4B (V116): etiqueta compacta por hora ("9 hs", "17 hs"). */
export function getTimeSlotHoursLabel(hour: number): string {
  return `${hour} hs`;
}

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
  /** US 37: marca la solicitud como urgente (se envía `is_urgent=true`). */
  readonly isUrgent?: boolean;
  /** UUID público del profesional destinatario para una oferta directa. */
  readonly targetProfessionalId?: string;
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
  /** Zona pública (localidad y provincia) visible para profesionales. */
  readonly servicePublicLocation?: string;
  /** US 4B: aclaraciones de ubicación (opcional). */
  readonly serviceLocationNotes?: string;
  /** US 4B: origen de las coordenadas enviadas. */
  readonly locationSource?: ServiceRequestLocationSource;
  /**
   * US 4B (V116): disponibilidad semanal estructurada: días de la semana
   * (1 a 7, lunes a domingo). El backend aún acepta `preferredDate` legado,
   * pero la creación nueva ya no lo usa.
   */
  readonly preferredDaysOfWeek: readonly ScheduleDay[];
  /** US 4B (V116): horas fraccionadas dentro de la franja (opcional). */
  readonly preferredHours?: readonly number[];
  /** US 4B: franja horaria elegida. */
  readonly preferredTimeSlots?: readonly ServiceRequestTimeSlot[];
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
  /** Texto libre legado; la edición estructurada envía días y franjas. */
  readonly availability: string;
  readonly photos: readonly File[] | null;
  /** US 4B: coordenadas capturadas o geocodificadas de la ubicación. */
  readonly serviceLatitude?: number | null;
  readonly serviceLongitude?: number | null;
  readonly serviceAddressNormalized?: string | null;
  readonly serviceLocationNotes?: string | null;
  readonly locationSource?: ServiceRequestLocationSource | null;
  readonly preferredDaysOfWeek?: readonly ScheduleDay[];
  readonly preferredTimeSlots?: readonly ServiceRequestTimeSlot[];
  readonly preferredHours?: readonly number[];
  /** Zona pública (localidad y provincia) visible para profesionales. */
  readonly servicePublicLocation?: string;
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
  { value: 'BUDGET_TOO_HIGH', label: 'El monto de las cotizaciones fue muy alto' },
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

/** US 12: consulta de código de confirmación del servicio (paridad con ServiceConfirmationCodeResponseDTO). */
export interface ServiceConfirmationCodeResponse {
  readonly requestId: number;
  readonly confirmationCode: string;
  readonly status: string;
}

/** US 12: solicitud de inicio preliminar de reclamo (paridad con InitiateClaimRequestDTO). */
export interface InitiateClaimRequest {
  readonly reason?: string;
}

/** US 12: respuesta ante el inicio preliminar de reclamo (paridad con InitiateClaimResponseDTO). */
export interface InitiateClaimResponse {
  readonly requestId: number;
  readonly claimInitiated: boolean;
  readonly message: string;
}

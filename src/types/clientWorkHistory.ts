/**
 * Tipos y DTOs para la Enmienda US 22 (2026-11-15): Historial de trabajos
 * terminados del cliente. Paridad 1:1 con el contrato del backend en
 * ClientServiceRequestController (`GET /api/v1/clients/me/service-requests/history`).
 */
export type { DatePeriodFilter, DateFilterType } from './workHistory';

/**
 * Estado de un trabajo en el historial del cliente.
 * El endpoint no acepta parámetro `status`: devuelve los trabajos terminados
 * `COMPLETED` (pago pendiente de liberar) y `CLOSED` (pago ya liberado).
 */
export type ClientWorkHistoryStatus = 'COMPLETED' | 'CLOSED';

/**
 * Ítem del historial de trabajos terminados del cliente (contrato §Respuesta 200).
 * <p>
 * {@code professionalName} es el profesional de la cotización ACCEPTED del
 * trabajo (FR-016); {@code paymentId} es el pago asociado o {@code null} cuando
 * no existe (FR-013), y habilita la acción "Ver pago →" hacia
 * `clientPaymentDetailPath(paymentId)`.
 */
export interface ClientWorkHistoryItemDTO {
  readonly serviceRequestId: number;
  readonly title: string;
  readonly description: string;
  readonly professionalName: string;
  readonly status: ClientWorkHistoryStatus;
  readonly workDate: string; // Formato YYYY-MM-DD
  readonly paymentId: number | null;
}

/**
 * Respuesta paginada del listado de historial de trabajos del cliente.
 */
export interface PagedClientWorkHistoryDTO {
  readonly content: readonly ClientWorkHistoryItemDTO[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

/**
 * Parámetros de consulta del endpoint de historial del cliente.
 * Sin `status`: el backend lo fija a COMPLETED.
 */
export interface ClientWorkHistoryQueryParams {
  readonly page?: number;
  readonly size?: number;
  readonly from?: string; // YYYY-MM-DD
  readonly to?: string;   // YYYY-MM-DD
}

/**
 * Códigos de error de la API de historial de trabajos del cliente.
 */
export type ClientWorkHistoryErrorCode =
  | 'VALIDATION_ERROR'
  | 'RESOURCE_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export const CLIENT_WORK_HISTORY_ERROR_MESSAGES: Record<ClientWorkHistoryErrorCode, string> = {
  VALIDATION_ERROR: 'Los parámetros del historial o las fechas seleccionadas son inválidos.',
  RESOURCE_NOT_FOUND: 'No se encontró tu perfil de cliente o el historial solicitado.',
  UNAUTHORIZED: 'Tenés que iniciar sesión como cliente para consultar tu historial.',
  FORBIDDEN: 'Esta sección está reservada exclusivamente para clientes.',
  SERVER_ERROR: 'Ocurrió un error en el servidor al consultar tu historial. Por favor, reintentá.',
  NETWORK_ERROR: 'Hubo un problema de conexión. Conservamos el estado y el período que elegiste; volvé a intentarlo.',
  UNKNOWN: 'No se pudo procesar la consulta del historial de trabajos.',
};

export class ClientWorkHistoryApiError extends Error {
  public readonly code: ClientWorkHistoryErrorCode;
  public readonly statusCode?: number;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    code: ClientWorkHistoryErrorCode,
    statusCode?: number,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'ClientWorkHistoryApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    Object.setPrototypeOf(this, ClientWorkHistoryApiError.prototype);
  }
}

/**
 * Type guard para validar respuestas de historial paginado del cliente.
 */
export function isPagedClientWorkHistory(value: unknown): value is PagedClientWorkHistoryDTO {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.content) &&
    typeof candidate.page === 'number' &&
    typeof candidate.size === 'number' &&
    typeof candidate.totalElements === 'number' &&
    typeof candidate.totalPages === 'number'
  );
}

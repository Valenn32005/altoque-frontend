/**
 * Tipos y DTOs para US 22: Historial de trabajos y liquidaciones del profesional.
 * Paridad 1:1 con los contratos del backend en ProfessionalServiceRequestController
 * y ProfessionalSettlementController.
 */

/**
 * Estados posibles de un trabajo en el historial del profesional.
 * Coincide con los estados de ServiceRequest aceptados en el backend:
 * - 'HIRED': Trabajo contratado en curso (mostrado como 'En curso' en la UI;
 *   ya no se lista en el historial, pero el contrato de liquidación lo usa)
 * - 'COMPLETED': Trabajo concluido, pago pendiente de liberar ('Completado')
 * - 'CLOSED': Trabajo concluido con pago ya liberado ('Pagado')
 */
export type WorkHistoryStatus = 'HIRED' | 'COMPLETED' | 'CLOSED';

/**
 * Filtro de estado seleccionado en la UI del historial.
 * Acepta únicamente los estados terminados; cualquier otro valor (p. ej.
 * 'HIRED') es rechazado por el backend con 400.
 */
export type WorkHistoryStatusFilter = 'COMPLETED' | 'CLOSED';

/**
 * Ítem del historial de trabajos del profesional (US 22 - contrato §1).
 * <p>
 * Muestra la información principal del servicio: título/descripción, cliente
 * y fecha. {@code hasFinancialSummary} permite al frontend habilitar el acceso
 * directo a la liquidación del servicio.
 */
export interface ProfessionalWorkHistoryItemDTO {
  readonly serviceRequestId: number;
  readonly title: string;
  readonly description: string;
  readonly clientName: string;
  readonly status: WorkHistoryStatus;
  readonly workDate: string; // Formato YYYY-MM-DD
  readonly hasFinancialSummary: boolean;
}

/**
 * Respuesta paginada del listado de historial de trabajos.
 */
export interface PagedProfessionalWorkHistoryDTO {
  readonly content: readonly ProfessionalWorkHistoryItemDTO[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

/**
 * Resumen de la liquidación de la plataforma asociada al pago del trabajo (US 13).
 * {@code null} cuando el pago todavía no tiene liquidación.
 */
export interface WorkSettlementSummaryDTO {
  readonly netAmount: number;
  readonly status: 'TRANSFERRED' | 'PENDING_TRANSFER';
  readonly transferredAt: string | null; // ISO 8601
}

/**
 * Detalle financiero de un trabajo del profesional alcanzado desde el historial (US 22 - contrato §2).
 * <p>
 * {@code visitCharge} es el monto cobrado/liquidado por la visita técnica
 * (cuando aplicó); {@code settlement} es la liquidación de la plataforma
 * (US 13) o {@code null} cuando aún no existe; {@code directChargeAmount} es
 * el cobro por fuera declarado por el profesional o {@code null};
 * {@code totalCharged} es el monto total cobrado al final tras la conclusión
 * del servicio (para trabajos finalizados: COMPLETED, pago pendiente de
 * liberar, y CLOSED, pago ya liberado — Enmienda 2, 2026-11-15; {@code null}
 * para trabajos en curso); {@code paymentStatus} es el estado del pago
 * asociado ('RETAINED', 'PENDING_RELEASE', 'CREDITED', 'REFUNDED') o
 * {@code null} si no hubo pago — permite a la vista distinguir un $0 por pago
 * pendiente de liberar de un trabajo sin cobros (Enmienda 3, 2026-11-15).
 */
export interface WorkFinancialSummaryDTO {
  readonly serviceRequestId: number;
  readonly status: WorkHistoryStatus;
  readonly visitCharge: number | null;
  readonly settlement: WorkSettlementSummaryDTO | null;
  readonly directChargeAmount: number | null;
  readonly totalCharged: number | null;
  readonly paymentStatus?: string | null;
}

/**
 * Tipo de filtro de fecha aplicado.
 */
export type DateFilterType = 'all' | 'current_month' | 'custom_range';

/**
 * Modelo de filtro por período temporal.
 */
export interface DatePeriodFilter {
  readonly type: DateFilterType;
  readonly from?: string; // YYYY-MM-DD
  readonly to?: string; // YYYY-MM-DD
  readonly label: string; // ej: "1 nov – 30 nov 2026"
}

/**
 * Parámetros de consulta para el endpoint de historial de trabajos.
 */
export interface WorkHistoryQueryParams {
  readonly page?: number;
  readonly size?: number;
  readonly status?: WorkHistoryStatus;
  readonly from?: string; // YYYY-MM-DD
  readonly to?: string; // YYYY-MM-DD
}

/**
 * Códigos de error de la API de historial y liquidaciones.
 */
export type WorkHistoryErrorCode =
  | 'VALIDATION_ERROR'
  | 'RESOURCE_NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export const WORK_HISTORY_ERROR_MESSAGES: Record<WorkHistoryErrorCode, string> =
  {
    VALIDATION_ERROR:
      'Los parámetros del historial o las fechas seleccionadas son inválidos.',
    RESOURCE_NOT_FOUND:
      'No se encontró el trabajo o el detalle financiero solicitado.',
    UNAUTHORIZED:
      'Tenés que iniciar sesión como profesional para consultar tu historial.',
    FORBIDDEN: 'Esta sección está reservada exclusivamente para profesionales.',
    SERVER_ERROR:
      'Ocurrió un error en el servidor al consultar tu historial. Por favor, reintentá.',
    NETWORK_ERROR:
      'Hubo un problema de conexión. Conservamos el estado y el período que elegiste; volvé a intentarlo.',
    UNKNOWN: 'No se pudo procesar la consulta del historial de trabajos.',
  };

export class WorkHistoryApiError extends Error {
  public readonly code: WorkHistoryErrorCode;
  public readonly statusCode?: number;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    code: WorkHistoryErrorCode,
    statusCode?: number,
    isNetworkError = false
  ) {
    super(message);
    this.name = 'WorkHistoryApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
    Object.setPrototypeOf(this, WorkHistoryApiError.prototype);
  }
}

/**
 * Type guard para validar respuestas de historial paginado.
 */
export function isPagedProfessionalWorkHistory(
  value: unknown
): value is PagedProfessionalWorkHistoryDTO {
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

/**
 * Type guard para validar respuestas de detalle financiero del servicio.
 */
export function isWorkFinancialSummary(
  value: unknown
): value is WorkFinancialSummaryDTO {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.serviceRequestId === 'number' &&
    (candidate.status === 'HIRED' ||
      candidate.status === 'COMPLETED' ||
      candidate.status === 'CLOSED') &&
    (candidate.visitCharge === null ||
      typeof candidate.visitCharge === 'number') &&
    (candidate.directChargeAmount === null ||
      typeof candidate.directChargeAmount === 'number') &&
    (candidate.totalCharged === null ||
      typeof candidate.totalCharged === 'number') &&
    (candidate.paymentStatus === undefined ||
      candidate.paymentStatus === null ||
      typeof candidate.paymentStatus === 'string')
  );
}

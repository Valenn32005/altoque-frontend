/**
 * Tipos, errores y type guards del módulo de cotizaciones (US-4B).
 * Contrato fuente:
 * `POST /api/v1/professionals/me/service-requests/{requestId}/quotations`.
 */
import type { ApiErrorResponse } from './clientProfile';

export type QuotationStatus = 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

/** US 08: criterios de ordenamiento para cotizaciones recibidas por el cliente. */
export type QuotationSortBy =
  | 'PRICE_ASC'
  | 'PRICE_DESC'
  | 'RATING_DESC'
  | 'TIME_ASC'
  | 'DATE_DESC';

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
  /** TPGDSI-129: costo de visita propio; solo se envía en solicitudes urgentes. */
  readonly visitCost?: number;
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
 * Cotización recibido por el Cliente (US 19C).
 * Paridad con `QuotationSummaryDTO` del backend. Incluye la distancia
 * congelada al envío y nunca coordenadas del profesional.
 */
export interface QuotationSummary {
  readonly id: number;
  readonly professionalId: string;
  readonly professionalName: string;
  readonly professionalImageUrl: string | null;
  /** Descripción profesional cargada por el prestador; null si aún no la completó. */
  readonly professionalDescription?: string | null;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note: string | null;
  readonly distanceKm: number | null;
  readonly status: QuotationStatus;
  /** Fecha ISO-8601 informada por el backend. */
  readonly createdAt: string;
  /** US 9: chat habilitado; presente solo cuando la cotización está aceptada. */
  readonly conversationId?: number | null;
  /** US 08: calificación promedio del profesional (1.0 a 5.0) o null si es nuevo. */
  readonly averageRating?: number | null;
  /** US 08: total de reseñas o trabajos completados. */
  readonly totalReviews?: number;
  readonly visitCost?: number | null;
  /** US 30: insignia del plan vigente; `null` en Plan Estándar. */
  readonly badge?: 'PRO' | 'MAX' | null;
  /** US 34: identidad verificada. */
  readonly identityVerified?: boolean | null;
}

/** US 08: cabecera contextual de la solicitud para comparación de cotizaciones. */
export interface ServiceRequestComparisonHeader {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly status: string;
  readonly serviceLocation: string;
  readonly serviceAddressNormalized?: string | null;
  readonly tradeName?: string | null;
  readonly tradeCode?: string | null;
  readonly preferredDate?: string | null;
  readonly preferredTimeSlot?: string | null;
  readonly availability?: string | null;
  /** US 37: true si la solicitud es urgente. */
  readonly isUrgent?: boolean;
  readonly createdAt: string;
}

/** US 08: respuesta unificada con la solicitud y sus cotizaciones recibidas. */
export interface ServiceRequestQuotationsResponse {
  readonly serviceRequest: ServiceRequestComparisonHeader;
  readonly quotations: readonly QuotationSummary[];
}

/**
 * Resumen de cotización reciente recibida por el Cliente en el Dashboard.
 * Endpoint: `GET /api/v1/clients/me/quotations/recent?limit={limit}`.
 */
export interface RecentClientQuotation {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly serviceRequestTradeName?: string | null;
  readonly professionalId: string;
  readonly professionalName: string;
  readonly professionalImageUrl?: string | null;
  readonly amount: number;
  readonly visitCost?: number | null;
  readonly status: 'SENT' | 'ACCEPTED';
  readonly createdAt: string;
  readonly averageRating?: number | null;
  readonly totalReviews?: number;
  readonly conversationId?: number | null;
  /** US 30: insignia del plan vigente; `null` en Plan Estándar. */
  readonly badge?: 'PRO' | 'MAX' | null;
  /** US 34: identidad verificada. */
  readonly identityVerified?: boolean | null;
}

/**
 * Resumen de la cotización propia que el backend incluye en el detalle de la
 * solicitud (`hasQuotation` / `myQuotation`) para mostrar el indicador al
 * reabrir la pantalla.
 */
export interface ProfessionalQuotationPreview {
  readonly id: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  /** US 19C: distancia congelada; opcional por compatibilidad. */
  readonly distanceKm?: number | null;
  /** Estado visible para el profesional: incluye COMPLETED (aceptada con el trabajo finalizado). */
  readonly status: ProfessionalQuotationStatus;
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
  VALIDATION_ERROR: 'Revisá los datos de la cotización e intentá nuevamente.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para enviar cotizaciones.',
  NOT_FOUND: 'La solicitud ya no está disponible.',
  NOT_QUOTABLE: 'Esta solicitud ya no acepta cotizaciones.',
  DUPLICATE: 'Ya enviaste una cotización para esta solicitud.',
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
    isProfessionalQuotationStatus(candidate.status) &&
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
    (candidate.professionalDescription === undefined ||
      candidate.professionalDescription === null ||
      typeof candidate.professionalDescription === 'string') &&
    isFiniteNumber(candidate.amount) &&
    isPositiveInteger(candidate.estimatedMinutes) &&
    (candidate.note === null || typeof candidate.note === 'string') &&
    (candidate.distanceKm === null || isFiniteNumber(candidate.distanceKm)) &&
    isQuotationStatus(candidate.status) &&
    typeof candidate.createdAt === 'string' &&
    (candidate.conversationId === undefined ||
      candidate.conversationId === null ||
      isFiniteNumber(candidate.conversationId)) &&
    (candidate.averageRating === undefined ||
      candidate.averageRating === null ||
      isFiniteNumber(candidate.averageRating)) &&
    (candidate.totalReviews === undefined ||
      candidate.totalReviews === null ||
      isFiniteNumber(candidate.totalReviews)) &&
    (candidate.visitCost === undefined || candidate.visitCost === null || isFiniteNumber(candidate.visitCost))
  );
}

export function isQuotationSummaryList(
  value: unknown,
): value is readonly QuotationSummary[] {
  return Array.isArray(value) && value.every(isQuotationSummary);
}

export function isServiceRequestQuotationsResponse(
  value: unknown,
): value is ServiceRequestQuotationsResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.serviceRequest !== 'object' ||
    candidate.serviceRequest === null ||
    !Array.isArray(candidate.quotations)
  ) {
    return false;
  }

  const sr = candidate.serviceRequest as Record<string, unknown>;
  return (
    isFiniteNumber(sr.id) &&
    typeof sr.title === 'string' &&
    typeof sr.description === 'string' &&
    candidate.quotations.every(isQuotationSummary)
  );
}

export function isRecentClientQuotation(
  value: unknown,
): value is RecentClientQuotation {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    isFiniteNumber(candidate.id) &&
    isFiniteNumber(candidate.serviceRequestId) &&
    typeof candidate.serviceRequestTitle === 'string' &&
    (candidate.serviceRequestTradeName === undefined ||
      candidate.serviceRequestTradeName === null ||
      typeof candidate.serviceRequestTradeName === 'string') &&
    typeof candidate.professionalId === 'string' &&
    candidate.professionalId.trim().length > 0 &&
    typeof candidate.professionalName === 'string' &&
    (candidate.professionalImageUrl === undefined ||
      candidate.professionalImageUrl === null ||
      typeof candidate.professionalImageUrl === 'string') &&
    isFiniteNumber(candidate.amount) &&
    (candidate.status === 'SENT' || candidate.status === 'ACCEPTED') &&
    typeof candidate.createdAt === 'string' &&
    (candidate.averageRating === undefined ||
      candidate.averageRating === null ||
      isFiniteNumber(candidate.averageRating)) &&
    (candidate.totalReviews === undefined ||
      candidate.totalReviews === null ||
      isFiniteNumber(candidate.totalReviews)) &&
    (candidate.conversationId === undefined ||
      candidate.conversationId === null ||
      isFiniteNumber(candidate.conversationId))
  );
}

export function isRecentClientQuotationList(
  value: unknown,
): value is readonly RecentClientQuotation[] {
  return Array.isArray(value) && value.every(isRecentClientQuotation);
}

/**
 * Normaliza de forma defensiva un elemento devuelto por GET /api/v1/clients/me/quotations/recent.
 * Si los campos obligatorios indispensables no están presentes o son inválidos, devuelve null.
 */
export function normalizeRecentClientQuotation(
  raw: unknown,
): RecentClientQuotation | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const id = Number(item.id);
  const serviceRequestId = Number(item.serviceRequestId);
  const amount = Number(item.amount);

  if (!Number.isFinite(id) || !Number.isFinite(serviceRequestId) || !Number.isFinite(amount)) {
    return null;
  }

  const professionalId =
    typeof item.professionalId === 'string' ? item.professionalId.trim() : '';
  if (!professionalId) {
    return null;
  }

  const professionalName =
    typeof item.professionalName === 'string' && item.professionalName.trim().length > 0
      ? item.professionalName.trim()
      : 'Profesional';

  const serviceRequestTitle =
    typeof item.serviceRequestTitle === 'string' && item.serviceRequestTitle.trim().length > 0
      ? item.serviceRequestTitle.trim()
      : 'Solicitud';

  const statusRaw = typeof item.status === 'string' ? item.status.toUpperCase() : '';
  const status: 'SENT' | 'ACCEPTED' = statusRaw === 'ACCEPTED' ? 'ACCEPTED' : 'SENT';

  const createdAt = typeof item.createdAt === 'string' && item.createdAt.trim().length > 0
    ? item.createdAt
    : new Date().toISOString();

  const serviceRequestTradeName =
    typeof item.serviceRequestTradeName === 'string' && item.serviceRequestTradeName.trim().length > 0
      ? item.serviceRequestTradeName.trim()
      : null;

  const professionalImageUrl =
    typeof item.professionalImageUrl === 'string' && item.professionalImageUrl.trim().length > 0
      ? item.professionalImageUrl.trim()
      : null;

  const averageRating =
    item.averageRating !== undefined &&
    item.averageRating !== null &&
    Number.isFinite(Number(item.averageRating))
      ? Number(item.averageRating)
      : null;

  const totalReviews =
    item.totalReviews !== undefined &&
    item.totalReviews !== null &&
    Number.isFinite(Number(item.totalReviews))
      ? Number(item.totalReviews)
      : undefined;

  const conversationId =
    item.conversationId !== undefined &&
    item.conversationId !== null &&
    Number.isFinite(Number(item.conversationId))
      ? Number(item.conversationId)
      : null;
  const visitCost = item.visitCost !== undefined && item.visitCost !== null && Number.isFinite(Number(item.visitCost))
    ? Number(item.visitCost)
    : null;

  return {
    id,
    serviceRequestId,
    serviceRequestTitle,
    serviceRequestTradeName,
    professionalId,
    professionalName,
    professionalImageUrl,
    amount,
    visitCost,
    status,
    createdAt,
    averageRating,
    totalReviews,
    conversationId,
  };
}

export function normalizeRecentClientQuotations(
  raw: unknown,
): RecentClientQuotation[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .map(normalizeRecentClientQuotation)
    .filter((q): q is RecentClientQuotation => q !== null);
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

// -------------------------------------------------------------
// US 23: Mis Cotizaciones (Profesional)
// -------------------------------------------------------------

/**
 * Estado de una cotización tal como lo ve el profesional: además de los estados de la
 * cotización, `COMPLETED` indica que fue aceptada y su trabajo ya se finalizó. Lo deriva
 * el backend a partir del estado de la solicitud.
 */
export type ProfessionalQuotationStatus = QuotationStatus | 'COMPLETED';

export type ProfessionalQuotationStatusFilter = 'ALL' | ProfessionalQuotationStatus;

export function isProfessionalQuotationStatus(
  value: unknown,
): value is ProfessionalQuotationStatus {
  return value === 'COMPLETED' || isQuotationStatus(value);
}

export interface ProfessionalQuotationSummaryServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly status: string;
  /** Oficio/categoría del trabajo; ausente si la solicitud no tiene uno. */
  readonly tradeName?: string | null;
  /** Instante de finalización confirmado por el cliente. */
  readonly confirmedAt?: string | null;
  /** Reclamo vigente cuando la solicitud está en disputa (US 15). */
  readonly disputeId?: number | null;
}

export interface ProfessionalQuotationSummaryClient {
  readonly id: number;
  readonly fullName: string;
  readonly profilePhotoUrl?: string | null;
}

export interface ProfessionalQuotationSummary {
  readonly id: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly status: ProfessionalQuotationStatus;
  readonly createdAt: string;
  readonly serviceRequest: ProfessionalQuotationSummaryServiceRequest;
  readonly client: ProfessionalQuotationSummaryClient;
  /** US 30: insignia del plan vigente del profesional emisor. */
  readonly badge?: 'PRO' | 'MAX' | null;
}

export interface PagedProfessionalQuotationSummary {
  readonly content: readonly ProfessionalQuotationSummary[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly isLast: boolean;
  readonly hasNext: boolean;
}

export interface ProfessionalQuotationDetailServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly status: string;
  readonly serviceLocation: string;
  readonly serviceAddressNormalized: string | null;
  readonly createdAt: string;
}

export interface ProfessionalQuotationDetailClient {
  readonly id: number;
  readonly fullName: string;
  readonly email: string;
  readonly phone?: string | null;
  readonly profilePhotoUrl?: string | null;
  /** `null` en clientes que se registraron sin indicar su zona (por ejemplo, con Google). */
  readonly locationZone: string | null;
}

export interface ProfessionalQuotationDetail {
  readonly id: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note: string | null;
  readonly distanceKm: number | null;
  readonly status: ProfessionalQuotationStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly serviceRequest: ProfessionalQuotationDetailServiceRequest;
  readonly client: ProfessionalQuotationDetailClient;
}

export function isProfessionalQuotationSummary(
  value: unknown,
): value is ProfessionalQuotationSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const c = value as Record<string, unknown>;
  if (
    !isFiniteNumber(c.id) ||
    !isFiniteNumber(c.amount) ||
    !isPositiveInteger(c.estimatedMinutes) ||
    !isProfessionalQuotationStatus(c.status) ||
    typeof c.createdAt !== 'string'
  ) {
    return false;
  }

  const req = c.serviceRequest as Record<string, unknown> | null | undefined;
  if (
    !req ||
    !isFiniteNumber(req.id) ||
    typeof req.title !== 'string' ||
    typeof req.status !== 'string'
  ) {
    return false;
  }

  const cl = c.client as Record<string, unknown> | null | undefined;
  if (!cl || !isFiniteNumber(cl.id) || typeof cl.fullName !== 'string') {
    return false;
  }

  return true;
}

export function isPagedProfessionalQuotationSummary(
  value: unknown,
): value is PagedProfessionalQuotationSummary {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const c = value as Record<string, unknown>;
  return (
    Array.isArray(c.content) &&
    c.content.every(isProfessionalQuotationSummary) &&
    typeof c.page === 'number' &&
    typeof c.size === 'number' &&
    typeof c.totalElements === 'number' &&
    typeof c.totalPages === 'number' &&
    typeof c.isLast === 'boolean' &&
    typeof c.hasNext === 'boolean'
  );
}

export function isProfessionalQuotationDetail(
  value: unknown,
): value is ProfessionalQuotationDetail {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const c = value as Record<string, unknown>;
  if (
    !isFiniteNumber(c.id) ||
    !isFiniteNumber(c.amount) ||
    !isPositiveInteger(c.estimatedMinutes) ||
    (c.note !== null && typeof c.note !== 'string') ||
    (c.distanceKm !== null && !isFiniteNumber(c.distanceKm)) ||
    !isProfessionalQuotationStatus(c.status) ||
    typeof c.createdAt !== 'string' ||
    typeof c.updatedAt !== 'string'
  ) {
    return false;
  }

  const req = c.serviceRequest as Record<string, unknown> | null | undefined;
  if (
    !req ||
    !isFiniteNumber(req.id) ||
    typeof req.title !== 'string' ||
    typeof req.description !== 'string' ||
    typeof req.status !== 'string' ||
    typeof req.serviceLocation !== 'string' ||
    (req.serviceAddressNormalized !== null &&
      typeof req.serviceAddressNormalized !== 'string') ||
    typeof req.createdAt !== 'string'
  ) {
    return false;
  }

  const cl = c.client as Record<string, unknown> | null | undefined;
  if (
    !cl ||
    !isFiniteNumber(cl.id) ||
    typeof cl.fullName !== 'string' ||
    typeof cl.email !== 'string' ||
    (cl.phone != null && typeof cl.phone !== 'string') ||
    (cl.profilePhotoUrl != null && typeof cl.profilePhotoUrl !== 'string') ||
    (cl.locationZone != null && typeof cl.locationZone !== 'string')
  ) {
    return false;
  }

  return true;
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

/** Conteos agregados del resumen profesional (una sola llamada al backend). */
export interface ProfessionalQuotationCounts {
  readonly total: number;
  readonly cancelled: number;
  readonly accepted: number;
  readonly completed: number;
}

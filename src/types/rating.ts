/**
 * Tipos del módulo de calificación y reseñas (US 6, US 7 y US 25).
 *
 * Contratos espejados del backend:
 * - US 6 (cliente → profesional): POST/GET
 *   `/api/v1/clients/me/service-requests/{requestId}/review`
 * - US 7 (profesional → cliente, público): POST/GET
 *   `/api/v1/professionals/me/service-requests/{requestId}/client-review`
 * - US 25 (profesional → cliente, solo comunidad): POST/GET
 *   `/api/v1/professionals/me/service-requests/{requestId}/client-review/community`
 *   y GET `/api/v1/professionals/me/clients/{clientId}/community-reviews`
 */

/** Contrato del service de calificación, compartido por real y mock. */
export interface IRatingService {
  /** US 6: estado de la reseña del cliente sobre el profesional. */
  getServiceReviewStatus(requestId: number): Promise<ReviewStatusResponse>;

  /** US 6: publica la reseña del cliente sobre el profesional. */
  submitServiceReview(
    requestId: number,
    payload: SubmitRatingPayload,
  ): Promise<ReviewCreatedResponse>;

  /** US 7: estado de la reseña pública del profesional sobre el cliente. */
  getClientReviewStatus(requestId: number): Promise<ReviewStatusResponse>;

  /** US 7: publica la reseña pública del profesional sobre el cliente. */
  submitClientReview(
    requestId: number,
    payload: SubmitRatingPayload,
  ): Promise<ReviewCreatedResponse>;

  /** US 25: estado del comentario de comunidad del profesional. */
  getCommunityReviewStatus(requestId: number): Promise<ReviewStatusResponse>;

  /** US 25: publica el comentario de comunidad sobre el cliente. */
  submitCommunityReview(
    requestId: number,
    payload: SubmitRatingPayload,
  ): Promise<ReviewCreatedResponse>;

  /** US 25: reputación del cliente para la comunidad profesional. */
  getClientCommunityReviews(clientId: number): Promise<CommunityReviewsResponse>;

  /** Calificaciones pendientes de registrar por el usuario autenticado (US 6 / US 7). */
  getPendingReviews(): Promise<readonly PendingReviewDto[]>;
}

/** Entrada de la distribución de calificaciones por estrella (5 a 1). */
export interface RatingDistributionEntry {
  readonly rating: number;
  readonly count: number;
}

/** Resumen de reputación con promedio, cantidad y distribución por estrellas. */
export interface RatingSummaryDto {
  readonly averageRating: number | null;
  readonly totalReviews: number;
  readonly hasReviews: boolean;
  /**
   * El backend usa el constructor de compatibilidad cuando no hay reseñas y
   * devuelve `null` en lugar de una lista vacía.
   */
  readonly ratingDistribution: readonly RatingDistributionEntry[] | null;
}

/** Respuesta de una calificación publicada, con el resumen recalculado. */
export interface ReviewCreatedResponse {
  /** El backend mezcla IDs UUID y numéricos: siempre llega como string. */
  readonly reviewId: string;
  readonly rating: number | null;
  readonly comment: string | null;
  readonly createdAt: string;
  readonly resumen: RatingSummaryDto;
}

/** Estado de la reseña de un servicio: habilita la UI y detecta duplicados. */
export interface ReviewStatusResponse {
  readonly alreadyRated: boolean;
  readonly reviewId: string | null;
  readonly rating: number | null;
  readonly comment: string | null;
  readonly createdAt: string | null;
  /** US 6: nombre del profesional a calificar. */
  readonly professionalName?: string | null;
  /** US 7/25: nombre del cliente a calificar. */
  readonly clientName?: string | null;
}

/** Comentario de comunidad sobre un cliente (US 25), solo para profesionales. */
export interface CommunityReviewEntry {
  readonly reviewId: number;
  readonly rating: number | null;
  readonly comment: string | null;
  readonly createdAt: string;
  readonly professionalName: string;
}

/** Reputación del cliente para la comunidad profesional (US 25). */
export interface CommunityReviewsResponse {
  readonly clientId: number;
  readonly clientName: string;
  readonly ratingSummary: RatingSummaryDto;
  readonly comentarios: readonly CommunityReviewEntry[];
}

export const RATING_MAX_COMMENT_LENGTH = 500;

/** Calificación pendiente de registrar por el usuario autenticado. */
export interface PendingReviewDto {
  readonly serviceRequestId: number;
  readonly serviceTitle: string;
  /** Oficio/categoría del trabajo; ausente si la solicitud no tiene uno. */
  readonly tradeName?: string | null;
  readonly role: 'CLIENT' | 'PROFESSIONAL';
  readonly targetName: string;
  /** Instante de finalización/cierre del trabajo. */
  readonly closedAt?: string | null;
}

/** Payload de publicación: estrellas obligatorias (1 a 5) y reseña opcional (≤ 500). */
export interface SubmitRatingPayload {
  readonly rating: number;
  readonly comment?: string;
}

/** Variante de calificación que ejecuta el service/hook. */
export type RatingVariant = 'service' | 'client' | 'community';

export type RatingErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_REVIEWABLE'
  | 'DUPLICATE'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export const RATING_ERROR_MESSAGES: Record<RatingErrorCode, string> = {
  VALIDATION_ERROR: 'Revisá los datos de la calificación e intentá de nuevo.',
  NOT_REVIEWABLE:
    'El servicio todavía no puede calificarse: falta confirmar la finalización del trabajo.',
  DUPLICATE: 'Ya calificaste este servicio.',
  FORBIDDEN: 'No tenés permiso para calificar en este servicio.',
  NOT_FOUND: 'La solicitud no existe.',
  UNAUTHORIZED: 'Necesitás iniciar sesión para calificar.',
  SERVER_ERROR: 'Ocurrió un error del servidor al publicar la calificación.',
  NETWORK_ERROR:
    'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.',
  UNKNOWN: 'Ocurrió un error inesperado al publicar la calificación.',
};

export class RatingApiError extends Error {
  readonly code: RatingErrorCode;
  readonly statusCode?: number;

  constructor(
    message: string,
    code: RatingErrorCode,
    statusCode?: number,
  ) {
    super(message);
    this.name = 'RatingApiError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface RatingUiError {
  readonly code: RatingErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

interface ErrorBodyWithFields {
  message?: unknown;
  fields?: unknown;
}

/** Extrae el mensaje del backend: service directo o validación jakarta. */
function extractBackendMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }

  const body = data as ErrorBodyWithFields;
  if (typeof body.message !== 'string' || body.message.trim().length === 0) {
    return null;
  }

  // Errores de validación de jakarta llegan con mensaje genérico y detalle por campo.
  if (
    body.message === 'Validation failed' &&
    Array.isArray(body.fields) &&
    body.fields.length > 0
  ) {
    const firstField = body.fields[0] as { message?: unknown };
    if (typeof firstField.message === 'string' && firstField.message.length > 0) {
      return firstField.message;
    }
  }

  return body.message;
}

function mapStatusToCode(statusCode: number): RatingErrorCode {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'NOT_REVIEWABLE';
    default:
      return statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

function isDuplicateMessage(message: string): boolean {
  return /ya calificaste|ya dejaste/i.test(message);
}

export function toRatingApiError(error: unknown): RatingApiError {
  if (error instanceof RatingApiError) {
    return error;
  }

  if (axiosLike(error)) {
    const statusCode = error.response.status;
    const data: unknown = error.response.data;
    const message = extractBackendMessage(data);

    let code = mapStatusToCode(statusCode);
    if (statusCode === 409 && message !== null && isDuplicateMessage(message)) {
      code = 'DUPLICATE';
    }

    return new RatingApiError(
      message ?? RATING_ERROR_MESSAGES[code],
      code,
      statusCode,
    );
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new RatingApiError(error.message, 'UNKNOWN');
  }

  return new RatingApiError(RATING_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

export function toRatingUiError(error: unknown): RatingUiError {
  const apiError = toRatingApiError(error);
  return {
    code: apiError.code,
    message: apiError.message,
    statusCode: apiError.statusCode,
  };
}

interface AxiosLikeError {
  response?: { status: number; data?: unknown };
}

function axiosLike(error: unknown): error is { response: { status: number; data?: unknown } } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as AxiosLikeError).response === 'object' &&
    (error as AxiosLikeError).response !== null &&
    typeof (error as AxiosLikeError).response!.status === 'number'
  );
}

/**
 * Service del módulo de calificación y reseñas (US 6, US 7 y US 25).
 *
 * Variante "service": el cliente califica al profesional (US 6).
 * Variante "client": el profesional califica al cliente, reseña pública (US 7).
 * Variante "community": el profesional deja un comentario solo para la
 * comunidad profesional (US 25); nunca se expone al cliente ni al público.
 */
import apiClient from './apiClient';
import { ratingMockService } from './ratingService.mock';
import type {
  CommunityReviewsResponse,
  PendingReviewDto,
  RatingVariant,
  ReviewCreatedResponse,
  ReviewStatusResponse,
  SubmitRatingPayload,
} from '../types/rating';
import {
  RATING_ERROR_MESSAGES,
  RATING_MAX_COMMENT_LENGTH,
  RatingApiError,
  toRatingApiError,
} from '../types/rating';
import type { IRatingService } from '../types/rating';

export type { IRatingService };

export const CLIENT_REVIEW_BASE_PATH = '/api/v1/clients/me/service-requests';
export const PROFESSIONAL_REVIEW_BASE_PATH =
  '/api/v1/professionals/me/service-requests';
export const PROFESSIONAL_COMMUNITY_REVIEWS_BASE_PATH =
  '/api/v1/professionals/me/clients';




function assertValidRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new RatingApiError(
      'El identificador de la solicitud debe ser un entero positivo.',
      'VALIDATION_ERROR',
      400,
    );
  }
}

function assertValidPayload(payload: SubmitRatingPayload): void {
  const hasRating = typeof payload.rating === 'number';
  const hasComment = typeof payload.comment === 'string';

  if (!hasRating) {
    throw new RatingApiError(
      'La calificación por estrellas es obligatoria.',
      'VALIDATION_ERROR',
      400,
    );
  }

  if (!Number.isInteger(payload.rating) || payload.rating < 1 || payload.rating > 5) {
    throw new RatingApiError(
      'La calificación debe estar entre 1 y 5 estrellas.',
      'VALIDATION_ERROR',
      400,
    );
  }

  if (hasComment && (payload.comment as string).length > RATING_MAX_COMMENT_LENGTH) {
    throw new RatingApiError(
      'La reseña no puede superar los 500 caracteres.',
      'VALIDATION_ERROR',
      400,
    );
  }
}

/** Respuesta mínima esperada de un GET de estado. */
function isReviewStatusResponse(data: unknown): data is ReviewStatusResponse {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const candidate = data as Record<string, unknown>;
  return typeof candidate.alreadyRated === 'boolean';
}

/** Respuesta mínima esperada de un POST de publicación. */
function isReviewCreatedResponse(data: unknown): data is ReviewCreatedResponse {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.reviewId === 'string' &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.resumen === 'object' &&
    candidate.resumen !== null
  );
}

/** Respuesta mínima esperada del feed de comunidad (US 25). */
function isCommunityReviewsResponse(
  data: unknown,
): data is CommunityReviewsResponse {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.clientId === 'number' &&
    typeof candidate.ratingSummary === 'object' &&
    candidate.ratingSummary !== null &&
    Array.isArray(candidate.comentarios)
  );
}

function reviewPath(variant: RatingVariant, requestId: number): string {
  if (variant === 'service') {
    return `${CLIENT_REVIEW_BASE_PATH}/${requestId}/review`;
  }
  const suffix =
    variant === 'community' ? '/client-review/community' : '/client-review';
  return `${PROFESSIONAL_REVIEW_BASE_PATH}/${requestId}${suffix}`;
}

async function getStatus(
  variant: RatingVariant,
  requestId: number,
): Promise<ReviewStatusResponse> {
  assertValidRequestId(requestId);

  try {
    const response = await apiClient.get<unknown>(reviewPath(variant, requestId));
    if (!isReviewStatusResponse(response.data)) {
      throw new RatingApiError(
        RATING_ERROR_MESSAGES.UNKNOWN,
        'UNKNOWN',
        response.status,
      );
    }
    return response.data;
  } catch (error: unknown) {
    throw toRatingApiError(error);
  }
}

async function submit(
  variant: RatingVariant,
  requestId: number,
  payload: SubmitRatingPayload,
): Promise<ReviewCreatedResponse> {
  assertValidRequestId(requestId);
  assertValidPayload(payload);

  try {
    const response = await apiClient.post<unknown>(
      reviewPath(variant, requestId),
      payload,
    );
    if (!isReviewCreatedResponse(response.data)) {
      throw new RatingApiError(
        RATING_ERROR_MESSAGES.UNKNOWN,
        'UNKNOWN',
        response.status,
      );
    }
    return response.data;
  } catch (error: unknown) {
    throw toRatingApiError(error);
  }
}

export const ratingRealService: IRatingService = {
  getServiceReviewStatus: (requestId) => getStatus('service', requestId),
  submitServiceReview: (requestId, payload) => submit('service', requestId, payload),
  getClientReviewStatus: (requestId) => getStatus('client', requestId),
  submitClientReview: (requestId, payload) => submit('client', requestId, payload),
  getCommunityReviewStatus: (requestId) => getStatus('community', requestId),
  submitCommunityReview: (requestId, payload) =>
    submit('community', requestId, payload),

  async getClientCommunityReviews(
    clientId: number,
  ): Promise<CommunityReviewsResponse> {
    if (!Number.isSafeInteger(clientId) || clientId <= 0) {
      throw new RatingApiError(
        'El identificador del cliente debe ser un entero positivo.',
        'VALIDATION_ERROR',
        400,
      );
    }

    try {
      const response = await apiClient.get<unknown>(
        `${PROFESSIONAL_COMMUNITY_REVIEWS_BASE_PATH}/${clientId}/community-reviews`,
      );
      if (!isCommunityReviewsResponse(response.data)) {
        throw new RatingApiError(
          RATING_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw toRatingApiError(error);
    }
  },

  async getPendingReviews(): Promise<readonly PendingReviewDto[]> {
    try {
      const response = await apiClient.get<readonly PendingReviewDto[]>(
        '/api/v1/reviews/pending',
      );
      if (!Array.isArray(response.data)) {
        return [];
      }
      return response.data;
    } catch (error: unknown) {
      throw toRatingApiError(error);
    }
  },
};

export const ratingService: IRatingService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? ratingMockService
    : ratingRealService;

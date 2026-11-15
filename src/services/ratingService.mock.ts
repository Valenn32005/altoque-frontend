/**
 * Mock del service de calificación (US 6, US 7 y US 25) para el modo demo
 * (`VITE_ENABLE_MOCK_API === 'true'`). Mantiene un estado en memoria por
 * variante, con respuestas con la misma forma que el contrato real.
 */
import type {
  CommunityReviewEntry,
  CommunityReviewsResponse,
  IRatingService,
  PendingReviewDto,
  RatingDistributionEntry,
  RatingSummaryDto,
  ReviewCreatedResponse,
  ReviewStatusResponse,
  SubmitRatingPayload,
} from '../types/rating';
import { RATING_MAX_COMMENT_LENGTH, RatingApiError } from '../types/rating';

interface StoredReview {
  rating: number | null;
  comment: string | null;
  createdAt: string;
}

/** Estado en memoria: requestId → reseña, por variante. */
const storedByVariant: Record<
  'service' | 'client' | 'community',
  Map<number, StoredReview>
> = {
  service: new Map(),
  client: new Map(),
  community: new Map(),
};

let mockPendingReviews: PendingReviewDto[] = [];

const COMMUNITY_CLIENT_PROFILE = {
  clientId: 1001,
  clientName: 'Mariana Gómez',
};

export function setMockPendingReviews(list: readonly PendingReviewDto[]): void {
  mockPendingReviews = [...list];
}

export function resetMockPendingReviews(): void {
  mockPendingReviews = [];
}

function buildDistribution(entries: StoredReview[]): RatingDistributionEntry[] {
  const counts = new Map<number, number>([
    [5, 0], [4, 0], [3, 0], [2, 0], [1, 0],
  ]);
  entries.forEach((entry) => {
    if (entry.rating !== null) {
      counts.set(entry.rating, (counts.get(entry.rating) ?? 0) + 1);
    }
  });
  return [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: counts.get(rating) ?? 0,
  }));
}

function buildSummary(variant: 'service' | 'client' | 'community'): RatingSummaryDto {
  // En el mock, la variante community suma al mismo perfil de cliente que la
  // variante client (así se demuestra el promedio combinado de la US 25).
  const entries =
    variant === 'service'
      ? [...storedByVariant.service.values()]
      : [
          ...storedByVariant.client.values(),
          ...storedByVariant.community.values(),
        ];
  const withRating = entries.filter((entry) => entry.rating !== null);
  const total = withRating.reduce((sum, entry) => sum + (entry.rating ?? 0), 0);
  const average =
    withRating.length > 0
      ? Math.round((total / withRating.length) * 10) / 10
      : 0.0;

  return {
    averageRating: average,
    totalReviews: withRating.length,
    hasReviews: withRating.length > 0,
    ratingDistribution: buildDistribution(entries),
  };
}

function statusResponse(
  variant: 'service' | 'client' | 'community',
  requestId: number,
): ReviewStatusResponse {
  if (!Number.isSafeInteger(requestId) || requestId <= 0) {
    throw new RatingApiError(
      'El identificador de la solicitud debe ser un entero positivo.',
      'VALIDATION_ERROR',
      400,
    );
  }

  const stored = storedByVariant[variant].get(requestId);
  const counterpartName =
    variant === 'service' ? 'Profesional Demo' : COMMUNITY_CLIENT_PROFILE.clientName;

  if (stored === undefined) {
    return {
      alreadyRated: false,
      reviewId: null,
      rating: null,
      comment: null,
      createdAt: null,
      [variant === 'service' ? 'professionalName' : 'clientName']: counterpartName,
    };
  }

  return {
    alreadyRated: true,
    reviewId: `${variant}-${requestId}`,
    rating: stored.rating,
    comment: stored.comment,
    createdAt: stored.createdAt,
    [variant === 'service' ? 'professionalName' : 'clientName']: counterpartName,
  };
}

function publish(
  variant: 'service' | 'client' | 'community',
  requestId: number,
  payload: SubmitRatingPayload,
): ReviewCreatedResponse {
  if (!Number.isSafeInteger(requestId) || requestId <= 0) {
    throw new RatingApiError(
      'El identificador de la solicitud debe ser un entero positivo.',
      'VALIDATION_ERROR',
      400,
    );
  }

  if (storedByVariant[variant].has(requestId)) {
    throw new RatingApiError(
      variant === 'community'
        ? 'Ya dejaste tu comentario de comunidad para este servicio.'
        : 'Ya calificaste este servicio.',
      'DUPLICATE',
      409,
    );
  }

  const comment = payload.comment?.trim() ?? null;
  if (
    payload.rating === undefined ||
    typeof payload.rating !== 'number'
  ) {
    throw new RatingApiError(
      'La calificación por estrellas es obligatoria.',
      'VALIDATION_ERROR',
      400,
    );
  }

  if (payload.rating < 1 || payload.rating > 5) {
    throw new RatingApiError(
      'La calificación debe estar entre 1 y 5 estrellas.',
      'VALIDATION_ERROR',
      400,
    );
  }

  if (comment !== null && comment.length > RATING_MAX_COMMENT_LENGTH) {
    throw new RatingApiError(
      'La reseña no puede superar los 500 caracteres.',
      'VALIDATION_ERROR',
      400,
    );
  }

  const createdAt = new Date().toISOString();
  storedByVariant[variant].set(requestId, {
    rating: payload.rating,
    comment,
    createdAt,
  });

  if (variant === 'service' || variant === 'client') {
    mockPendingReviews = mockPendingReviews.filter(
      (item) => item.serviceRequestId !== requestId,
    );
  }

  return {
    reviewId: `${variant}-${requestId}`,
    rating: payload.rating ?? null,
    comment,
    createdAt,
    resumen: buildSummary(variant),
  };
}

/** Resetea el estado en memoria (uso exclusivo de los tests). */
export function resetRatingMockStateForTests(): void {
  storedByVariant.service.clear();
  storedByVariant.client.clear();
  storedByVariant.community.clear();
}

export const ratingMockService: IRatingService = {
  async getServiceReviewStatus(requestId) {
    return statusResponse('service', requestId);
  },
  async submitServiceReview(requestId, payload) {
    return publish('service', requestId, payload);
  },
  async getClientReviewStatus(requestId) {
    return statusResponse('client', requestId);
  },
  async submitClientReview(requestId, payload) {
    return publish('client', requestId, payload);
  },
  async getCommunityReviewStatus(requestId) {
    return statusResponse('community', requestId);
  },
  async submitCommunityReview(requestId, payload) {
    return publish('community', requestId, payload);
  },
  async getClientCommunityReviews(
    clientId: number,
  ): Promise<CommunityReviewsResponse> {
    const comentarios: CommunityReviewEntry[] = [
      ...storedByVariant.community.entries(),
    ]
      .map(([requestId, stored]) => ({
        reviewId: Number(`${requestId}`),
        rating: stored.rating,
        comment: stored.comment,
        createdAt: stored.createdAt,
        professionalName: 'Profesional Demo',
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      clientId,
      clientName: COMMUNITY_CLIENT_PROFILE.clientName,
      ratingSummary: buildSummary('community'),
      comentarios,
    };
  },
  async getPendingReviews(): Promise<readonly PendingReviewDto[]> {
    return [...mockPendingReviews];
  },
};

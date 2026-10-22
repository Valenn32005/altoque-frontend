import type { IClientProfileService } from './clientProfile';
import type {
  ApiErrorResponse,
  ClientProfile,
  UpdateClientProfileRequest,
} from '../types/clientProfile';
import { validateProfilePhotoFile } from '../utils/profileValidation';

export interface IClientProfileMockService extends IClientProfileService {
  reset(): void;
}

/**
 * Error simulado en memoria para desacoplar el mock de la implementación del servicio real
 * y evitar dependencias cíclicas de importación.
 * Cumple con la misma forma estructural (message, statusCode, apiError, isNetworkError)
 * requerida por los hooks y por getProfileErrorMessage.
 */
class MockClientProfileError extends Error {
  readonly statusCode?: number;
  readonly apiError?: ApiErrorResponse;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    statusCode?: number,
    apiError?: ApiErrorResponse,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'ClientProfileApiError';
    this.statusCode = statusCode;
    this.apiError = apiError;
    this.isNetworkError = isNetworkError;
  }
}

const INITIAL_CLIENT_PROFILE: ClientProfile = {
  clientId: 101,
  fullName: 'Juan Pérez (Cliente)',
  avatarUrl: null,
  phone: '+541198765432',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-01-15T10:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 3,
  totalRequestsCount: 5,
  completedHiringsCount: 4,
  reviews: [
    {
      reviewId: 1001,
      rating: 5,
      comment: 'Excelente cliente, puntual y claro.',
      createdAt: '2026-02-10T14:00:00Z',
      professionalName: 'Carlos Gómez',
    },
  ],
};

function cloneProfile(profile: ClientProfile): ClientProfile {
  return {
    ...profile,
    reviews: profile.reviews.map((r) => ({ ...r })),
  };
}

let currentProfile: ClientProfile = cloneProfile(INITIAL_CLIENT_PROFILE);

function isValidClientIdFormat(id: string): boolean {
  const trimmedId = id.trim();
  if (!/^\d+$/.test(trimmedId)) {
    return false;
  }
  const numericId = Number(trimmedId);
  return Number.isSafeInteger(numericId) && numericId > 0;
}

export const clientProfileMockService: IClientProfileMockService = {
  isValidClientId(id: string): boolean {
    return isValidClientIdFormat(id);
  },

  async getClientProfile(clientId: string): Promise<ClientProfile> {
    if (!isValidClientIdFormat(clientId)) {
      throw new MockClientProfileError(
        'El identificador del cliente no tiene un formato válido',
        400,
        {
          timestamp: new Date().toISOString(),
          status: 400,
          error: 'Bad Request',
          message: 'El identificador del cliente no tiene un formato válido',
          path: `/api/v1/clients/${clientId}/profile`,
        },
      );
    }

    const numericId = Number(clientId.trim());
    if (numericId !== currentProfile.clientId) {
      throw new MockClientProfileError(
        'Perfil no encontrado.',
        404,
        {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'Perfil de cliente no encontrado.',
          path: `/api/v1/clients/${clientId}/profile`,
        },
      );
    }

    // La vista pública de US 32 no expone el teléfono del cliente
    const profile = cloneProfile(currentProfile);
    return {
      clientId: profile.clientId,
      fullName: profile.fullName,
      avatarUrl: profile.avatarUrl,
      approximateZone: profile.approximateZone,
      memberSince: profile.memberSince,
      averageRating: profile.averageRating,
      totalReviewsCount: profile.totalReviewsCount,
      totalRequestsCount: profile.totalRequestsCount,
      completedHiringsCount: profile.completedHiringsCount,
      reviews: profile.reviews,
    };
  },

  async getMyClientProfile(_token?: string): Promise<ClientProfile> { // eslint-disable-line @typescript-eslint/no-unused-vars
    return this.getMyProfile();
  },

  async getMyProfile(): Promise<ClientProfile> {
    return cloneProfile(currentProfile);
  },

  async updateMyProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile> {
    // Semántica PATCH del backend:
    // full_name: obligatorio si se envía; vacío o solo espacios rechaza con 400.
    if (payload.full_name !== undefined && payload.full_name !== null) {
      const trimmedName = payload.full_name.trim();
      if (trimmedName.length === 0) {
        throw new MockClientProfileError(
          'El nombre completo no puede estar vacío ni contener solo espacios.',
          400,
          {
            timestamp: new Date().toISOString(),
            status: 400,
            error: 'Bad Request',
            message: 'El nombre completo no puede estar vacío ni contener solo espacios.',
            path: '/api/v1/clients/me/profile',
          },
        );
      }
      currentProfile.fullName = trimmedName;
    }

    // phone: "" limpia el campo (guarda null); texto actualiza; null u omitido conserva.
    if (payload.phone !== undefined) {
      if (payload.phone === '') {
        currentProfile.phone = null;
      } else if (payload.phone !== null) {
        currentProfile.phone = payload.phone.trim();
      }
    }

    // profile_photo_url: "" limpia el campo; texto actualiza; null u omitido conserva.
    if (payload.profile_photo_url !== undefined) {
      if (payload.profile_photo_url === '') {
        currentProfile.avatarUrl = null;
      } else if (payload.profile_photo_url !== null) {
        currentProfile.avatarUrl = payload.profile_photo_url.trim();
      }
    }

    // location_zone: "" limpia el campo; texto actualiza; null u omitido conserva.
    if (payload.location_zone !== undefined) {
      if (payload.location_zone === '') {
        currentProfile.approximateZone = null;
      } else if (payload.location_zone !== null) {
        currentProfile.approximateZone = payload.location_zone.trim();
      }
    }

    return cloneProfile(currentProfile);
  },

  async uploadMyProfilePhoto(file: File): Promise<ClientProfile> {
    const validation = validateProfilePhotoFile(file);
    if (!validation.valid) {
      const statusCode =
        validation.code === 'FILE_TOO_LARGE'
          ? 413
          : validation.code === 'INVALID_FORMAT'
            ? 415
            : 400;

      const message = validation.message ?? 'Imagen no válida.';
      throw new MockClientProfileError(
        message,
        statusCode,
        {
          timestamp: new Date().toISOString(),
          status: statusCode,
          error:
            statusCode === 413
              ? 'Payload Too Large'
              : statusCode === 415
                ? 'Unsupported Media Type'
                : 'Bad Request',
          message,
          path: '/api/v1/clients/me/profile/photo',
        },
      );
    }

    const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    currentProfile.avatarUrl = `/media/mock-avatar-${Date.now()}.${extension}`;

    return cloneProfile(currentProfile);
  },

  reset(): void {
    currentProfile = cloneProfile(INITIAL_CLIENT_PROFILE);
  },
};

/**
 * DTO para representar una calificación y comentario individual otorgado por un Profesional.
 * Refleja exactamente ClientReviewDTO del backend.
 */
export interface ClientReview {
  reviewId: number;
  rating: number; // Entero de 1 a 5
  comment: string;
  createdAt: string; // ISO 8601 date string
  professionalName: string;
  professionalProfilePhotoUrl?: string | null;
}

/**
 * DTO para la respuesta del perfil completo de un Cliente.
 * Refleja exactamente ClientProfileResponseDTO del backend.
 */
export interface ClientProfile {
  clientId: number;
  fullName: string;
  avatarUrl: string | null;
  /** Teléfono de contacto personal (opcional / nullable para perfil propio en US 29). */
  phone?: string | null;
  approximateZone: string | null;
  memberSince: string; // ISO 8601 date string
  averageRating: number;
  totalReviewsCount: number;
  /** Distribución pública por estrellas, no incluye comentarios privados de comunidad. */
  ratingDistribution?: { rating: number; count: number }[];
  totalRequestsCount: number;
  completedHiringsCount: number;
  reviews: ClientReview[];
}

/**
 * Payload para la actualización parcial del perfil del cliente (PATCH /api/v1/clients/me/profile).
 * Nombres de campo en snake_case según contrato del backend.
 */
export interface UpdateClientProfileRequest {
  full_name?: string | null;
  phone?: string | null;
  profile_photo_url?: string | null;
  location_zone?: string | null;
}

/**
 * Estructura estándar de error devuelta por la API REST de AlToque.
 * Refleja ErrorResponseDTO del backend.
 */
export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

/**
 * Tipos de error categorizados para la pantalla de perfil del cliente.
 */
export type ClientProfileErrorType =
  | 'INVALID_ID' // 400
  | 'UNAUTHORIZED' // 401
  | 'FORBIDDEN' // 403
  | 'NOT_FOUND' // 404
  | 'NETWORK_ERROR' // Fallo de red / sin conexión
  | 'UNKNOWN'; // Errores inesperados (500, etc.)

/**
 * Estado reactivo para la pantalla de perfil de cliente.
 */
export interface ClientProfileUIState {
  isLoading: boolean;
  data: ClientProfile | null;
  errorType: ClientProfileErrorType | null;
  errorMessage: string | null;
  statusCode: number | null;
}

export interface UseClientProfileOptions {
  /** Token opcional; si no se pasa, el interceptor de apiClient usa la sesión. */
  authToken?: string;
  /** Usa `GET /api/v1/clients/me/profile` en lugar del perfil público. */
  useOwnProfile?: boolean;
  /** Permite posponer la consulta hasta que termine la hidratación de auth. */
  autoFetch?: boolean;
}

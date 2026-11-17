export type CredentialType = 'OFFICIAL_LICENSE' | 'TECHNICAL_CERTIFICATION';

export interface Trade {
  readonly id: string;
  readonly name: string;
  readonly iconUrl?: string | null;
  /** Código del catálogo; presente en las respuestas actuales del backend. */
  readonly code?: string | null;
}

export interface Specialty {
  readonly id: string;
  readonly tradeName: string;
  readonly name: string;
}

export interface Credential {
  readonly id: string;
  readonly type: CredentialType;
  readonly title: string;
  readonly issuer?: string | null;
  readonly licenseNumber?: string | null;
  readonly year?: number | null;
  readonly isVerified: boolean;
}

export interface RatingSummary {
  readonly averageRating: number | null;
  readonly totalReviews: number;
  readonly hasReviews: boolean;
}

export interface Review {
  readonly id: string;
  readonly clientName: string;
  readonly rating: number;
  readonly comment: string | null;
  readonly serviceCategory: string | null;
  readonly createdAt: string;
}

export interface PortfolioPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

export interface PortfolioWork {
  readonly id: string;
  readonly title: string | null;
  readonly description?: string | null;
  readonly displayOrder: number;
  readonly photos: readonly PortfolioPhoto[];
}

export interface ProfessionalProfile {
  readonly id: string;
  readonly fullName: string;
  readonly profileImageUrl: string | null;
  /** Descripción profesional visible en la ficha pública y en las cotizaciones. */
  readonly description?: string | null;
  readonly phone?: string | null;
  readonly active?: boolean;
  /** US 19A: centro y radio de cobertura; solo los expone el perfil propio. */
  readonly coverageLatitude?: number | null;
  readonly coverageLongitude?: number | null;
  readonly coverageRadiusKm?: number | null;
  readonly acceptsUrgent?: boolean | null;
  readonly visitCost?: number | null;
  /** US 34: true cuando el backend confirmó la identidad del profesional. */
  readonly identityVerified?: boolean | null;
  /** US 30: insignia del plan vigente; `null` en Plan Estándar. */
  readonly badge?: 'PRO' | 'MAX' | null;
  readonly trades: readonly Trade[];
  readonly specialties: readonly Specialty[];
  readonly credentials: readonly Credential[];
  readonly ratingSummary: RatingSummary;
  readonly recentReviews: readonly Review[];
  readonly portfolio: readonly PortfolioWork[];
}

/**
 * Perfil propio del profesional autenticado (GET /api/v1/professionals/me/profile).
 * Extiende ProfessionalProfile agregando disponibilidad operativa y teléfono de contacto.
 */
export interface ProfessionalProfileOwnResponse extends ProfessionalProfile {
  readonly phone?: string | null;
  readonly active: boolean;
}

/**
 * Payload para la actualización técnica del perfil profesional (PATCH /api/v1/professionals/me/profile).
 * Nombres de campo en snake_case según contrato del backend.
 */
export interface UpdateProfessionalProfileRequest {
  readonly full_name?: string | null;
  readonly phone?: string | null;
  readonly profile_image_url?: string | null;
  /** Descripción profesional libre (máximo 1000 caracteres). */
  readonly description?: string | null;
  readonly active?: boolean | null;
  readonly specialty_ids?: readonly string[] | null;
  /** Códigos del catálogo oficial de oficios. */
  readonly trades?: readonly string[] | null;
  /** US 21: preferencia para recibir trabajos urgentes. */
  readonly accepts_urgent?: boolean | null;
  /** US 19A: centro capturado por geolocalización y radio opcional en km (0 a 100). */
  readonly coverage_latitude?: number | null;
  readonly coverage_longitude?: number | null;
  readonly coverage_radius_km?: number | null;
  readonly visit_cost?: number | null;
}

export interface CreateProfessionalSpecialtyRequest {
  readonly trade_code: string;
  readonly name: string;
}

/**
 * Payload para cambiar la profesión del profesional autenticado
 * (PUT /api/v1/professionals/me/trades). El cambio solo se aplica cuando se
 * acepta la nueva declaración jurada con la selección de oficios.
 */
export interface ChangeProfessionalTradesRequest {
  readonly trades: readonly string[];
  readonly declaration_accepted: boolean;
}

/**
 * US 19B: coordenadas actuales para el tracking pasivo del profesional.
 * POST /api/v1/professionals/me/location
 */export interface UpdateProfessionalLocationRequest {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Payload para registrar una credencial autodeclarada (POST /api/v1/professionals/me/credentials).
 * En camelCase según contrato del backend (licenseNumber).
 */
export interface CreateCredentialRequest {
  readonly type: CredentialType;
  readonly title: string;
  readonly issuer?: string | null;
  readonly licenseNumber?: string | null;
  readonly year?: number | null;
}

/**
 * DTO de respuesta tras registrar, editar o subir el comprobante de una credencial.
 */
export interface CredentialResponseDTO {
  readonly id: string;
  readonly type: CredentialType;
  readonly title: string;
  readonly issuer: string | null;
  readonly licenseNumber: string | null;
  readonly year: number | null;
  readonly status: string;
  readonly documentUrl: string | null;
}

export type ProfileFetchErrorType =
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'INVALID_UUID'
  | 'SERVER_ERROR';

export interface ProfileFetchError {
  readonly type: ProfileFetchErrorType;
  readonly message: string;
  readonly status?: number;
}

export interface UseProfessionalProfileOptions {
  autoFetch?: boolean;
  /** Usa `GET /api/v1/professionals/me/profile` en lugar del perfil público. */
  useOwnProfile?: boolean;
}

export interface UseProfessionalProfileResult {
  readonly profile: ProfessionalProfile | null;
  readonly isLoading: boolean;
  readonly error: ProfileFetchError | null;
  readonly refetch: () => Promise<void>;
}

/**
 * Estado y variantes visuales de la disponibilidad del profesional (US 21).
 */
export interface ProfessionalAvailabilityState {
  readonly active: boolean;
  readonly statusLabel: string;
  readonly statusBadgeVariant: 'active' | 'inactive';
}

/**
 * Resultado expuesto por el hook `useProfessionalAvailability`.
 */
export interface UseProfessionalAvailabilityResult {
  readonly isActive: boolean;
  readonly isLoading: boolean;
  readonly isUpdating: boolean;
  readonly errorMessage: string | null;
  readonly successMessage: string | null;
  readonly toggleAvailability: (targetState?: boolean) => Promise<boolean>;
  readonly dismissSuccessBanner: () => void;
  readonly refetch: () => Promise<void>;
}


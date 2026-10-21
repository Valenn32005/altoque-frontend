export type CredentialType = 'OFFICIAL_LICENSE' | 'SWORN_STATEMENT' | 'TECHNICAL_CERTIFICATION';

export interface Trade {
  readonly id: string;
  readonly name: string;
  readonly iconUrl?: string | null;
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

export interface PortfolioItem {
  readonly id: string;
  readonly title: string | null;
  readonly description?: string | null;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

export interface ProfessionalProfile {
  readonly id: string;
  readonly fullName: string;
  readonly profileImageUrl: string | null;
  readonly phone?: string | null;
  readonly active?: boolean;
  readonly trades: readonly Trade[];
  readonly specialties: readonly Specialty[];
  readonly credentials: readonly Credential[];
  readonly ratingSummary: RatingSummary;
  readonly recentReviews: readonly Review[];
  readonly portfolio: readonly PortfolioItem[];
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

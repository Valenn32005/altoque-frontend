export type SearchSortBy = 'rating' | 'visitCost' | 'distance';
export type SearchSortOrder = 'asc' | 'desc';

export interface ProfessionalSummaryTrade {
  readonly code: string;
  readonly name: string;
}

export interface ProfessionalSummaryItem {
  readonly id: string; // UUID
  readonly fullName: string;
  readonly profileImageUrl: string | null;
  readonly trades: readonly ProfessionalSummaryTrade[];
  readonly specialties: readonly string[];
  readonly averageRating: number;
  readonly reviewsCount: number;
  readonly visitCost: number | null;
  readonly hasDocument: boolean;
  readonly isVerified: boolean;
  /** US 19B: distancia aproximada al cliente en km; null si no se calculó. */
  readonly distanceKm?: number | null;
  /** US 30: insignia del plan vigente; `null` en Plan Estándar. */
  readonly badge?: 'PRO' | 'MAX' | null;
  /** US 34: identidad verificada. */
  readonly identityVerified?: boolean | null;
}

export interface ProfessionalSearchFilters {
  readonly tradeCode: string;
  /** Nombre (o parte del nombre) del profesional; se envía como `q`. */
  readonly q?: string;
  readonly minVisitCost?: number;
  readonly maxVisitCost?: number;
  readonly hasDocument?: boolean;
  readonly isVerified?: boolean;
  /** US 19B: coordenadas del cliente para búsqueda por proximidad. */
  readonly clientLatitude?: number;
  readonly clientLongitude?: number;
  /** US 19B: radio máximo en kilómetros. */
  readonly maxDistanceKm?: number;
  readonly sortBy?: SearchSortBy;
  readonly sortOrder?: SearchSortOrder;
  readonly page?: number;
  readonly size?: number;
}

export interface PageResult<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly isLast: boolean;
  readonly hasNext: boolean;
}

export interface SearchFiltersDraft {
  readonly tradeCode: string;
  readonly minVisitCost?: number;
  readonly maxVisitCost?: number;
  readonly hasDocument?: boolean;
  readonly isVerified?: boolean;
  readonly clientLatitude?: number;
  readonly clientLongitude?: number;
  readonly maxDistanceKm?: number;
  readonly sortBy?: SearchSortBy;
  readonly sortOrder?: SearchSortOrder;
}

export interface SearchFilterErrors {
  readonly tradeCode?: string;
  readonly minVisitCost?: string;
  readonly maxVisitCost?: string;
  readonly maxDistanceKm?: string;
}

export type SearchSortBy = 'rating' | 'visitCost';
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
}

export interface ProfessionalSearchFilters {
  readonly tradeCode: string;
  readonly minVisitCost?: number;
  readonly maxVisitCost?: number;
  readonly hasDocument?: boolean;
  readonly isVerified?: boolean;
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
  readonly sortBy?: SearchSortBy;
  readonly sortOrder?: SearchSortOrder;
}

export interface SearchFilterErrors {
  readonly tradeCode?: string;
  readonly minVisitCost?: string;
  readonly maxVisitCost?: string;
}

/**
 * Modelos de datos y estados para la funcionalidad de Favoritos de Clientes (US-20).
 * Principio II: Tipado estricto sin uso de `any`.
 */

export interface FavoriteTradeItem {
  id: string | number;
  name: string;
  code?: string | null;
  iconUrl?: string | null;
}

export interface FavoriteRatingSummary {
  averageRating: number | null;
  totalReviews: number;
  hasReviews: boolean;
}

export interface FavoriteStatusResponse {
  isFavorite: boolean;
}

export interface FavoriteProfessionalItem {
  id: string;
  fullName: string;
  profileImageUrl: string | null;
  trades: FavoriteTradeItem[];
  ratingSummary?: FavoriteRatingSummary;
  zoneCoverage?: string | null;
  favoritedAt?: string;
  badge?: 'PRO' | 'MAX' | null;
  identityVerified?: boolean | null;
}

export interface PaginatedFavoritesResponse {
  content: FavoriteProfessionalItem[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
  first: boolean;
  empty: boolean;
}

export interface FavoriteState {
  isFavorite: boolean;
  isLoading: boolean;
  isToggling: boolean;
  error: string | null;
}

export interface FavoritesListState {
  items: FavoriteProfessionalItem[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  isLoading: boolean;
  error: string | null;
}

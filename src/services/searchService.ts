import axios from 'axios';
import apiClient from './apiClient';
import type {
  PageResult,
  ProfessionalSearchFilters,
  ProfessionalSummaryItem,
} from '../types/search';

const SEARCH_ENDPOINT = '/api/v1/professionals/search';

/**
 * Normaliza la calificación de la API al rango visible de estrellas.
 * Los valores válidos del backend (por ejemplo 4.0) se conservan intactos;
 * solo se reemplazan valores ausentes, no numéricos o fuera de rango.
 */
function normalizeAverageRating(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.min(5, Math.max(0, value));
}

/**
 * Normaliza la cantidad de reseñas a un entero no negativo.
 */
function normalizeReviewsCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.trunc(value);
}

/**
 * Mapea la respuesta HTTP al modelo del frontend sin descartar la reputación
 * real que ya calcula el backend.
 */
function normalizeSummaryItem(item: ProfessionalSummaryItem): ProfessionalSummaryItem {
  const averageRating = normalizeAverageRating(item.averageRating);
  const reviewsCount = normalizeReviewsCount(item.reviewsCount);

  if (averageRating === item.averageRating && reviewsCount === item.reviewsCount) {
    return item;
  }

  return { ...item, averageRating, reviewsCount };
}

export interface SearchServiceContract {
  searchProfessionals(
    filters: ProfessionalSearchFilters,
    onUnauthorized?: () => void,
  ): Promise<PageResult<ProfessionalSummaryItem>>;
}

/**
 * Filtra y serializa únicamente los parámetros con valor definido,
 * evitando enviar claves con `null` o `undefined`.
 */
function cleanQueryParams(
  filters: ProfessionalSearchFilters,
): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};

  if (filters.tradeCode !== undefined && filters.tradeCode !== null && filters.tradeCode.trim().length > 0) {
    params.tradeCode = filters.tradeCode.trim();
  }

  if (filters.q !== undefined && filters.q !== null && filters.q.trim().length > 0) {
    params.q = filters.q.trim();
  }

  if (filters.minVisitCost !== undefined && filters.minVisitCost !== null) {
    params.minVisitCost = filters.minVisitCost;
  }

  if (filters.maxVisitCost !== undefined && filters.maxVisitCost !== null) {
    params.maxVisitCost = filters.maxVisitCost;
  }

  if (filters.hasDocument !== undefined && filters.hasDocument !== null) {
    params.hasDocument = filters.hasDocument;
  }

  if (filters.isVerified !== undefined && filters.isVerified !== null) {
    params.isVerified = filters.isVerified;
  }

  if (filters.clientLatitude !== undefined && filters.clientLatitude !== null) {
    params.clientLatitude = filters.clientLatitude;
  }

  if (filters.clientLongitude !== undefined && filters.clientLongitude !== null) {
    params.clientLongitude = filters.clientLongitude;
  }

  if (filters.maxDistanceKm !== undefined && filters.maxDistanceKm !== null) {
    params.maxDistanceKm = filters.maxDistanceKm;
  }

  if (filters.sortBy !== undefined && filters.sortBy !== null) {
    params.sortBy = filters.sortBy;
  }

  if (filters.sortOrder !== undefined && filters.sortOrder !== null) {
    params.sortOrder = filters.sortOrder;
  }

  if (filters.page !== undefined && filters.page !== null) {
    params.page = filters.page;
  }

  if (filters.size !== undefined && filters.size !== null) {
    params.size = filters.size;
  }

  return params;
}

export const searchService: SearchServiceContract = {
  async searchProfessionals(
    filters: ProfessionalSearchFilters,
    onUnauthorized?: () => void,
  ): Promise<PageResult<ProfessionalSummaryItem>> {
    const params = cleanQueryParams(filters);

    try {
      const response = await apiClient.get<PageResult<ProfessionalSummaryItem>>(
        SEARCH_ENDPOINT,
        { params },
      );
      return {
        ...response.data,
        content: (response.data.content ?? []).map(normalizeSummaryItem),
      };
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        if (typeof onUnauthorized === 'function') {
          onUnauthorized();
        }
      }
      throw error;
    }
  },
};

import axios from 'axios';
import apiClient from './apiClient';
import type {
  PageResult,
  ProfessionalSearchFilters,
  ProfessionalSummaryItem,
} from '../types/search';

const SEARCH_ENDPOINT = '/api/v1/professionals/search';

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
      return response.data;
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

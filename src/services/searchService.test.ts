import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import { searchService } from './searchService';
import type {
  PageResult,
  ProfessionalSearchFilters,
  ProfessionalSummaryItem,
} from '../types/search';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

describe('searchService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockItem: ProfessionalSummaryItem = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    fullName: 'Mariano Rodríguez',
    profileImageUrl: null,
    trades: [{ code: 'PLOMERIA', name: 'Plomería' }],
    specialties: ['Instalaciones'],
    averageRating: 4.8,
    reviewsCount: 12,
    visitCost: 15000,
    hasDocument: true,
    isVerified: true,
  };

  const mockResponse: PageResult<ProfessionalSummaryItem> = {
    content: [mockItem],
    page: 0,
    size: 10,
    totalElements: 1,
    totalPages: 1,
    isLast: true,
    hasNext: false,
  };

  it('llama a apiClient.get con el endpoint y los parámetros filtrados omitiendo null y undefined', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockResponse });

    const filters: ProfessionalSearchFilters = {
      tradeCode: 'PLOMERIA',
      minVisitCost: 10000,
      maxVisitCost: undefined,
      hasDocument: true,
      isVerified: undefined,
      sortBy: 'rating',
      sortOrder: 'desc',
      page: 0,
      size: 10,
    };

    const result = await searchService.searchProfessionals(filters);

    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/professionals/search', {
      params: {
        tradeCode: 'PLOMERIA',
        minVisitCost: 10000,
        hasDocument: true,
        sortBy: 'rating',
        sortOrder: 'desc',
        page: 0,
        size: 10,
      },
    });
    expect(result).toEqual(mockResponse);
  });

  it('no envía claves con valores null o cadenas vacías', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockResponse });

    const filters: ProfessionalSearchFilters = {
      tradeCode: 'ELECTRICISTA',
      minVisitCost: null as unknown as number,
      maxVisitCost: null as unknown as number,
    };

    await searchService.searchProfessionals(filters);

    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/professionals/search', {
      params: {
        tradeCode: 'ELECTRICISTA',
      },
    });
  });

  it('ejecuta onUnauthorized cuando el backend responde 401 y propaga el error', async () => {
    const error401 = {
      isAxiosError: true,
      response: { status: 401, data: { message: 'Token expirado' } },
    };
    vi.mocked(apiClient.get).mockRejectedValueOnce(error401);

    const onUnauthorized = vi.fn();
    const filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };

    await expect(
      searchService.searchProfessionals(filters, onUnauthorized),
    ).rejects.toEqual(error401);

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('no falla si ocurre 401 y onUnauthorized no está definido', async () => {
    const error401 = {
      isAxiosError: true,
      response: { status: 401, data: { message: 'No autorizado' } },
    };
    vi.mocked(apiClient.get).mockRejectedValueOnce(error401);

    const filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };

    await expect(searchService.searchProfessionals(filters)).rejects.toEqual(error401);
  });

  it('envía el nombre como q (recortado) y omite q si está en blanco', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: mockResponse });

    await searchService.searchProfessionals({ tradeCode: '', q: '  Juan  ' });
    await searchService.searchProfessionals({ tradeCode: '', q: '   ' });

    const calls = vi.mocked(apiClient.get).mock.calls;
    expect(calls[calls.length - 2][1]?.params).toEqual({ q: 'Juan' });
    expect(calls[calls.length - 1][1]?.params).toEqual({});
  });

  it('serializa coordenadas y radio para búsquedas por proximidad (US 19B)', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockResponse });

    await searchService.searchProfessionals({
      tradeCode: 'PLOMERIA',
      clientLatitude: -34.6037,
      clientLongitude: -58.3816,
      maxDistanceKm: 10,
      sortBy: 'distance',
      sortOrder: 'asc',
    });

    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/professionals/search', {
      params: {
        tradeCode: 'PLOMERIA',
        clientLatitude: -34.6037,
        clientLongitude: -58.3816,
        maxDistanceKm: 10,
        sortBy: 'distance',
        sortOrder: 'asc',
      },
    });
  });

  it('propaga otros errores sin invocar onUnauthorized', async () => {
    const error500 = {
      isAxiosError: true,
      response: { status: 500, data: { message: 'Error interno' } },
    };
    vi.mocked(apiClient.get).mockRejectedValueOnce(error500);

    const onUnauthorized = vi.fn();
    const filters: ProfessionalSearchFilters = { tradeCode: 'PLOMERIA' };

    await expect(
      searchService.searchProfessionals(filters, onUnauthorized),
    ).rejects.toEqual(error500);

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('conserva el promedio y la cantidad reales de la respuesta del backend', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        ...mockResponse,
        content: [{ ...mockItem, averageRating: 4.0, reviewsCount: 2 }],
      },
    });

    const result = await searchService.searchProfessionals({ tradeCode: 'PINTURA' });

    expect(result.content[0].averageRating).toBe(4.0);
    expect(result.content[0].reviewsCount).toBe(2);
  });

  it('normaliza valores ausentes o inválidos sin alterar los válidos', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        ...mockResponse,
        content: [
          {
            ...mockItem,
            averageRating: null,
            reviewsCount: null,
          },
        ],
      },
    });

    const result = await searchService.searchProfessionals({ tradeCode: 'PINTURA' });

    expect(result.content[0].averageRating).toBe(0);
    expect(result.content[0].reviewsCount).toBe(0);
    expect(Number.isNaN(result.content[0].averageRating)).toBe(false);
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import apiClient from './apiClient';
import {
  FAVORITES_API_BASE_PATH,
  addFavorite,
  checkIsFavorite,
  favoritesService,
  getFavorites,
  removeFavorite,
} from './favoritesService';
import type { PaginatedFavoritesResponse } from '../types/favorites';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPut = vi.mocked(apiClient.put);
const mockedDelete = vi.mocked(apiClient.delete);
const dummyConfig = {} as InternalAxiosRequestConfig;

describe('favoritesService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkIsFavorite', () => {
    it('retorna true cuando el backend indica isFavorite: true', async () => {
      mockedGet.mockResolvedValueOnce({
        data: { isFavorite: true },
      });

      const result = await favoritesService.checkIsFavorite('prof-123');

      expect(mockedGet).toHaveBeenCalledWith(`${FAVORITES_API_BASE_PATH}/prof-123`);
      expect(result).toBe(true);
    });

    it('retorna false cuando el backend indica isFavorite: false', async () => {
      mockedGet.mockResolvedValueOnce({
        data: { isFavorite: false },
      });

      const result = await checkIsFavorite('prof-123');

      expect(mockedGet).toHaveBeenCalledWith(`${FAVORITES_API_BASE_PATH}/prof-123`);
      expect(result).toBe(false);
    });

    it('propaga error si el request falla', async () => {
      mockedGet.mockRejectedValueOnce(new Error('Network error'));

      await expect(checkIsFavorite('prof-123')).rejects.toThrow('Network error');
    });
  });

  describe('addFavorite', () => {
    it('envía PUT con status 204 exitoso', async () => {
      mockedPut.mockResolvedValueOnce({ status: 204, data: null });

      await addFavorite('prof-123');

      expect(mockedPut).toHaveBeenCalledWith(`${FAVORITES_API_BASE_PATH}/prof-123`);
    });

    it('maneja 409 Conflict de forma idempotente como éxito sin lanzar error', async () => {
      const conflictError = new AxiosError(
        'Request failed with status code 409',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        {
          status: 409,
          statusText: 'Conflict',
          data: { message: 'Already favorited' },
          headers: {},
          config: dummyConfig,
        },
      );
      mockedPut.mockRejectedValueOnce(conflictError);

      await expect(addFavorite('prof-123')).resolves.toBeUndefined();
    });

    it('propaga error para otros códigos HTTP como 500', async () => {
      const serverError = new AxiosError(
        'Server error',
        'ERR_BAD_RESPONSE',
        undefined,
        undefined,
        {
          status: 500,
          statusText: 'Internal Server Error',
          data: {},
          headers: {},
          config: dummyConfig,
        },
      );
      mockedPut.mockRejectedValueOnce(serverError);

      await expect(addFavorite('prof-123')).rejects.toThrow();
    });
  });

  describe('removeFavorite', () => {
    it('envía DELETE con status 204 exitoso', async () => {
      mockedDelete.mockResolvedValueOnce({ status: 204, data: null });

      await removeFavorite('prof-123');

      expect(mockedDelete).toHaveBeenCalledWith(`${FAVORITES_API_BASE_PATH}/prof-123`);
    });

    it('maneja 404 Not Found de forma idempotente como éxito sin lanzar error', async () => {
      const notFoundError = new AxiosError(
        'Request failed with status code 404',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        {
          status: 404,
          statusText: 'Not Found',
          data: { message: 'Not in favorites' },
          headers: {},
          config: dummyConfig,
        },
      );
      mockedDelete.mockRejectedValueOnce(notFoundError);

      await expect(removeFavorite('prof-123')).resolves.toBeUndefined();
    });

    it('propaga error ante fallos no idempotentes como 403', async () => {
      const forbiddenError = new AxiosError(
        'Forbidden',
        'ERR_BAD_REQUEST',
        undefined,
        undefined,
        {
          status: 403,
          statusText: 'Forbidden',
          data: {},
          headers: {},
          config: dummyConfig,
        },
      );
      mockedDelete.mockRejectedValueOnce(forbiddenError);

      await expect(removeFavorite('prof-123')).rejects.toThrow();
    });
  });

  describe('getFavorites', () => {
    it('obtiene la lista paginada con parámetros por defecto', async () => {
      const mockResponse: PaginatedFavoritesResponse = {
        content: [
          {
            id: 'prof-1',
            fullName: 'Mario Bros',
            profileImageUrl: '/media/avatar.png',
            trades: [{ id: 1, name: 'Plomería' }],
            ratingSummary: {
              averageRating: 5.0,
              totalReviews: 10,
              hasReviews: true,
            },
            zoneCoverage: 'Palermo',
            favoritedAt: '2026-10-30T10:00:00Z',
          },
        ],
        pageable: { pageNumber: 0, pageSize: 20 },
        totalElements: 1,
        totalPages: 1,
        last: true,
        first: true,
        empty: false,
      };

      mockedGet.mockResolvedValueOnce({ data: mockResponse });

      const result = await getFavorites();

      expect(mockedGet).toHaveBeenCalledWith(FAVORITES_API_BASE_PATH, {
        params: { page: 0, size: 20 },
      });
      expect(result).toEqual(mockResponse);
    });

    it('permite especificar página y tamaño personalizados', async () => {
      mockedGet.mockResolvedValueOnce({
        data: {
          content: [],
          pageable: { pageNumber: 2, pageSize: 10 },
          totalElements: 0,
          totalPages: 0,
          last: true,
          first: false,
          empty: true,
        },
      });

      await getFavorites(2, 10);

      expect(mockedGet).toHaveBeenCalledWith(FAVORITES_API_BASE_PATH, {
        params: { page: 2, size: 10 },
      });
    });
  });
});

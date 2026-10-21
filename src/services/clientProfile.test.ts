import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient from './apiClient';
import { clientProfileService, ClientProfileApiError } from './clientProfile';
import type { ApiErrorResponse, ClientProfile } from '../types/clientProfile';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
  },
}));

const mockGet = apiClient.get as unknown as ReturnType<typeof vi.fn>;

const validClientId = '1001';

const mockProfile: ClientProfile = {
  clientId: 1001,
  fullName: 'Martín Gómez',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-01-15T10:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 3,
  totalRequestsCount: 5,
  completedHiringsCount: 4,
  reviews: [
    {
      reviewId: 3001,
      rating: 5,
      comment: 'Excelente cliente, puntual y claro con el requerimiento.',
      createdAt: '2026-10-10T14:30:00Z',
      professionalName: 'Carlos Fontan',
    },
  ],
};

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: {
    status: number;
    data: ApiErrorResponse;
  };
  request?: Record<string, unknown>;
}

const createAxiosError = (
  status?: number,
  data?: ApiErrorResponse,
  isNetwork = false,
): MockAxiosError => {
  const error = new Error(data?.message || 'Axios error') as MockAxiosError;
  error.isAxiosError = true;
  if (status) {
    error.response = {
      status,
      data: data || {
        timestamp: '2026-10-19T10:00:00Z',
        status,
        error: `Status ${status}`,
        message: `Error con status ${status}`,
        path: `/api/v1/clients/${validClientId}/profile`,
      },
    };
  } else if (isNetwork) {
    error.request = {};
  }
  return error;
};

describe('clientProfileService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isValidClientId', () => {
    it('debe validar identificadores numéricos positivos (Long del backend)', () => {
      expect(clientProfileService.isValidClientId('1001')).toBe(true);
      expect(clientProfileService.isValidClientId(' 42 ')).toBe(true);
      expect(clientProfileService.isValidClientId('invalido')).toBe(false);
      expect(clientProfileService.isValidClientId('8a5c3451-b8f4-4ec5-a0a3-f9382f7cf479')).toBe(false);
      expect(clientProfileService.isValidClientId('1.5')).toBe(false);
      expect(clientProfileService.isValidClientId('-1')).toBe(false);
      expect(clientProfileService.isValidClientId('0')).toBe(false);
      expect(clientProfileService.isValidClientId('')).toBe(false);
    });
  });

  describe('getClientProfile', () => {
    it('debe invocar GET a /api/v1/clients/{clientId}/profile y retornar la data del perfil', async () => {
      mockGet.mockResolvedValueOnce({ data: mockProfile });

      const result = await clientProfileService.getClientProfile(validClientId);

      expect(mockGet).toHaveBeenCalledWith(
        `/api/v1/clients/${validClientId}/profile`,
        { headers: {} },
      );
      expect(result).toEqual(mockProfile);
      expect(result.clientId).toBe(1001);
      expect(result.reviews).toHaveLength(1);
    });

    it('debe incluir cabecera Authorization cuando se pasa un token', async () => {
      mockGet.mockResolvedValueOnce({ data: mockProfile });

      await clientProfileService.getClientProfile(validClientId, 'jwt-token-123');

      expect(mockGet).toHaveBeenCalledWith(
        `/api/v1/clients/${validClientId}/profile`,
        { headers: { Authorization: 'Bearer jwt-token-123' } },
      );
    });

    it('debe lanzar ClientProfileApiError con status 400 cuando el backend responde 400 Bad Request', async () => {
      const apiError: ApiErrorResponse = {
        timestamp: '2026-10-19T10:00:00Z',
        status: 400,
        error: 'Bad Request',
        message: 'El identificador del cliente no tiene un formato válido',
        path: '/api/v1/clients/invalido/profile',
      };
      mockGet.mockRejectedValueOnce(createAxiosError(400, apiError));

      try {
        await clientProfileService.getClientProfile('invalido');
        expect.unreachable('Debería haber lanzado error');
      } catch (err) {
        expect(err).toBeInstanceOf(ClientProfileApiError);
        const error = err as ClientProfileApiError;
        expect(error.statusCode).toBe(400);
        expect(error.apiError?.status).toBe(400);
        expect(error.message).toBe('El identificador del cliente no tiene un formato válido');
      }
    });

    it('debe lanzar ClientProfileApiError con status 401 cuando el usuario no está autenticado', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(401));

      try {
        await clientProfileService.getClientProfile(validClientId);
        expect.unreachable('Debería haber lanzado error');
      } catch (err) {
        const error = err as ClientProfileApiError;
        expect(error.statusCode).toBe(401);
      }
    });

    it('debe lanzar ClientProfileApiError con status 403 cuando el usuario no es Profesional', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(403));

      try {
        await clientProfileService.getClientProfile(validClientId);
        expect.unreachable('Debería haber lanzado error');
      } catch (err) {
        const error = err as ClientProfileApiError;
        expect(error.statusCode).toBe(403);
      }
    });

    it('debe lanzar ClientProfileApiError con status 404 cuando el cliente no existe', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(404));

      try {
        await clientProfileService.getClientProfile(validClientId);
        expect.unreachable('Debería haber lanzado error');
      } catch (err) {
        const error = err as ClientProfileApiError;
        expect(error.statusCode).toBe(404);
      }
    });

    it('debe lanzar ClientProfileApiError con isNetworkError true ante falla de red', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));

      try {
        await clientProfileService.getClientProfile(validClientId);
        expect.unreachable('Debería haber lanzado error');
      } catch (err) {
        const error = err as ClientProfileApiError;
        expect(error.isNetworkError).toBe(true);
      }
    });
  });

  describe('getMyClientProfile', () => {
    it('debe invocar GET a /api/v1/clients/me/profile y retornar la data propia', async () => {
      const ownProfile = { ...mockProfile, phone: '+541112345678' };
      mockGet.mockResolvedValueOnce({ data: ownProfile });

      const result = await clientProfileService.getMyClientProfile();

      expect(mockGet).toHaveBeenCalledWith('/api/v1/clients/me/profile', {
        headers: {},
      });
      expect(result).toEqual(ownProfile);
      expect(result.phone).toBe('+541112345678');
    });

    it('debe incluir cabecera Authorization cuando se pasa un token', async () => {
      mockGet.mockResolvedValueOnce({ data: mockProfile });

      await clientProfileService.getMyClientProfile('jwt-token-123');

      expect(mockGet).toHaveBeenCalledWith('/api/v1/clients/me/profile', {
        headers: { Authorization: 'Bearer jwt-token-123' },
      });
    });

    it('debe mapear errores HTTP del perfil propio', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(401));

      try {
        await clientProfileService.getMyClientProfile();
        expect.unreachable('Debería haber lanzado error');
      } catch (err) {
        const error = err as ClientProfileApiError;
        expect(error.statusCode).toBe(401);
      }
    });
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import apiClient from './apiClient';
import {
  clientProfileService,
  clientProfileServiceReal,
  ClientProfileApiError,
} from './clientProfile';
import type {
  ApiErrorResponse,
  ClientProfile,
  UpdateClientProfileRequest,
} from '../types/clientProfile';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}));

const mockGet = apiClient.get as unknown as ReturnType<typeof vi.fn>;
const mockPatch = apiClient.patch as unknown as ReturnType<typeof vi.fn>;
const mockPost = apiClient.post as unknown as ReturnType<typeof vi.fn>;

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

  describe('getMyProfile', () => {
    it('debe invocar GET a /api/v1/clients/me/profile sin parámetros y retornar el perfil propio', async () => {
      mockGet.mockResolvedValueOnce({ data: mockProfile });

      const result = await clientProfileService.getMyProfile();

      expect(mockGet).toHaveBeenCalledWith('/api/v1/clients/me/profile');
      expect(result).toEqual(mockProfile);
      expect(result.clientId).toBe(1001);
    });

    it('debe mapear errores 401 a ClientProfileApiError', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(401));

      await expect(clientProfileService.getMyProfile()).rejects.toThrow(ClientProfileApiError);
      mockGet.mockRejectedValueOnce(createAxiosError(401));
      try {
        await clientProfileService.getMyProfile();
      } catch (err) {
        expect((err as ClientProfileApiError).statusCode).toBe(401);
      }
    });

    it('debe mapear errores 403 a ClientProfileApiError', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(403));

      try {
        await clientProfileService.getMyProfile();
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ClientProfileApiError).statusCode).toBe(403);
      }
    });

    it('debe mapear errores 404 a ClientProfileApiError', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(404));

      try {
        await clientProfileService.getMyProfile();
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ClientProfileApiError).statusCode).toBe(404);
      }
    });

    it('debe mapear errores 500 y de red a ClientProfileApiError', async () => {
      mockGet.mockRejectedValueOnce(createAxiosError(500));
      try {
        await clientProfileService.getMyProfile();
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ClientProfileApiError).statusCode).toBe(500);
      }

      mockGet.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await clientProfileService.getMyProfile();
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ClientProfileApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('updateMyProfile', () => {
    it('debe invocar PATCH a /api/v1/clients/me/profile con el payload en snake_case y retornar el perfil actualizado', async () => {
      const payload: UpdateClientProfileRequest = {
        full_name: 'Martín Gómez Editado',
        phone: '+541198765432',
        profile_photo_url: 'https://ejemplo.com/nueva-foto.jpg',
        location_zone: 'Belgrano, CABA',
      };
      const updatedProfile: ClientProfile = {
        ...mockProfile,
        fullName: 'Martín Gómez Editado',
        phone: '+541198765432',
        avatarUrl: 'https://ejemplo.com/nueva-foto.jpg',
        approximateZone: 'Belgrano, CABA',
      };
      mockPatch.mockResolvedValueOnce({ data: updatedProfile });

      const result = await clientProfileService.updateMyProfile(payload);

      expect(mockPatch).toHaveBeenCalledWith('/api/v1/clients/me/profile', payload);
      expect(result).toEqual(updatedProfile);
      expect(result.fullName).toBe('Martín Gómez Editado');
    });

    it('debe mapear error 400 con mensaje de validación del backend', async () => {
      const apiError: ApiErrorResponse = {
        timestamp: '2026-10-20T10:00:00Z',
        status: 400,
        error: 'Bad Request',
        message: 'El nombre no puede quedar vacío',
        path: '/api/v1/clients/me/profile',
      };
      mockPatch.mockRejectedValueOnce(createAxiosError(400, apiError));

      try {
        await clientProfileService.updateMyProfile({ full_name: '' });
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect(err).toBeInstanceOf(ClientProfileApiError);
        const error = err as ClientProfileApiError;
        expect(error.statusCode).toBe(400);
        expect(error.message).toBe('El nombre no puede quedar vacío');
      }
    });

    it('debe mapear 401, 403, 500 y fallo de red a ClientProfileApiError', async () => {
      mockPatch.mockRejectedValueOnce(createAxiosError(401));
      await expect(clientProfileService.updateMyProfile({})).rejects.toThrow(ClientProfileApiError);

      mockPatch.mockRejectedValueOnce(createAxiosError(403));
      await expect(clientProfileService.updateMyProfile({})).rejects.toThrow(ClientProfileApiError);

      mockPatch.mockRejectedValueOnce(createAxiosError(500));
      await expect(clientProfileService.updateMyProfile({})).rejects.toThrow(ClientProfileApiError);

      mockPatch.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await clientProfileService.updateMyProfile({});
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ClientProfileApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('uploadMyProfilePhoto', () => {
    it('debe enviar el archivo como multipart/form-data y retornar el perfil actualizado', async () => {
      const file = new File([new Uint8Array(10)], 'avatar.jpg', { type: 'image/jpeg' });
      const updatedProfile: ClientProfile = {
        ...mockProfile,
        avatarUrl: 'http://localhost:8080/media/foto-cliente.jpg',
      };
      mockPost.mockResolvedValueOnce({ data: updatedProfile });

      const result = await clientProfileService.uploadMyProfilePhoto(file);

      expect(mockPost).toHaveBeenCalledTimes(1);
      const [url, formData, config] = mockPost.mock.calls[0];
      expect(url).toBe('/api/v1/clients/me/profile/photo');
      expect(formData).toBeInstanceOf(FormData);
      expect((formData as FormData).get('file')).toBe(file);
      expect(config.headers['Content-Type']).toBe('multipart/form-data');
      expect(config.timeout).toBe(60000);
      expect(result).toEqual(updatedProfile);
    });

    it('debe mapear error 415 por formato no permitido a ClientProfileApiError', async () => {
      const apiError: ApiErrorResponse = {
        timestamp: '2026-10-22T10:00:00Z',
        status: 415,
        error: 'Unsupported Media Type',
        message: 'Formato de imagen no permitido.',
        path: '/api/v1/clients/me/profile/photo',
      };
      mockPost.mockRejectedValueOnce(createAxiosError(415, apiError));

      try {
        await clientProfileService.uploadMyProfilePhoto(
          new File([new Uint8Array(10)], 'documento.pdf', { type: 'application/pdf' }),
        );
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        const error = err as ClientProfileApiError;
        expect(error).toBeInstanceOf(ClientProfileApiError);
        expect(error.statusCode).toBe(415);
        expect(error.message).toBe('Formato de imagen no permitido.');
      }
    });

    it('debe mapear error 413 por tamaño máximo a ClientProfileApiError', async () => {
      mockPost.mockRejectedValueOnce(createAxiosError(413));

      try {
        await clientProfileService.uploadMyProfilePhoto(
          new File([new Uint8Array(10)], 'grande.jpg', { type: 'image/jpeg' }),
        );
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ClientProfileApiError).statusCode).toBe(413);
      }
    });
  });

  describe('interoperabilidad clientProfileServiceReal', () => {
    it('exporta clientProfileServiceReal igual a clientProfileService', () => {
      expect(clientProfileServiceReal).toBe(clientProfileService);
    });
  });

  describe('selección de clientProfileService', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.resetModules();
    });

    it('usa el mock cuando VITE_ENABLE_MOCK_API es true', async () => {
      vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
      vi.resetModules();

      const [{ clientProfileService: service }, { clientProfileMockService }] =
        await Promise.all([import('./clientProfile'), import('./clientProfile.mock')]);

      expect(service).toBe(clientProfileMockService);
    });

    it('usa el servicio real cuando VITE_ENABLE_MOCK_API no es true', async () => {
      vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
      vi.resetModules();

      const { clientProfileService: service, clientProfileServiceReal: real } =
        await import('./clientProfile');

      expect(service).toBe(real);
    });
  });
});

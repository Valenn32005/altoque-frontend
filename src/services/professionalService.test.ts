import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from './apiClient';
import {
  ProfessionalApiError,
  professionalService,
  professionalServiceReal,
} from './professionalService';
import type {
  CreateCredentialRequest,
  CredentialResponseDTO,
  ProfessionalProfile,
  ProfessionalProfileOwnResponse,
  UpdateProfessionalProfileRequest,
} from '../types/professional';

vi.mock('./apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedGet = vi.mocked(apiClient.get);
const mockedPost = vi.mocked(apiClient.post);
const mockedPatch = vi.mocked(apiClient.patch);
const mockedPut = vi.mocked(apiClient.put);
const mockedDelete = vi.mocked(apiClient.delete);

interface MockAxiosError extends Error {
  isAxiosError: boolean;
  response?: {
    status: number;
    data: unknown;
  };
  request?: Record<string, unknown>;
}

const createAxiosError = (
  status?: number,
  data?: unknown,
  isNetwork = false,
): MockAxiosError => {
  const message =
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof (data as { message: unknown }).message === 'string'
      ? (data as { message: string }).message
      : 'Axios error';
  const error = new Error(message) as MockAxiosError;
  error.isAxiosError = true;
  if (status) {
    error.response = {
      status,
      data: data || {
        status,
        message: `Error con status ${status}`,
      },
    };
  } else if (isNetwork) {
    error.request = {};
  }
  return error;
};

const profile: ProfessionalProfile = {
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  fullName: 'Mariano Rodríguez',
  profileImageUrl: null,
  trades: [],
  specialties: [],
  credentials: [],
  ratingSummary: { averageRating: 4.8, totalReviews: 34, hasReviews: true },
  recentReviews: [],
  portfolio: [],
};

const ownProfile: ProfessionalProfileOwnResponse = {
  ...profile,
  phone: '+541155554444',
  active: true,
};

describe('professionalService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getProfessionalProfile (existente - US 31)', () => {
    it('deserializa la respuesta 200 OK del backend', async () => {
      mockedGet.mockResolvedValueOnce({ data: profile });

      await expect(professionalService.getProfessionalProfile(profile.id)).resolves.toEqual(profile);
      expect(mockedGet).toHaveBeenCalledWith(`/api/professionals/${profile.id}`);
    });

    it('propaga el error HTTP 404', async () => {
      const notFound = new Error('Not Found');
      mockedGet.mockRejectedValueOnce(notFound);

      await expect(professionalService.getProfessionalProfile(profile.id)).rejects.toBe(notFound);
    });

    it('propaga el error HTTP 500', async () => {
      const serverError = new Error('Internal Server Error');
      mockedGet.mockRejectedValueOnce(serverError);

      await expect(professionalService.getProfessionalProfile(profile.id)).rejects.toBe(serverError);
    });
  });

  describe('getMyProfile (nuevo - US 29)', () => {
    it('invoca GET a /api/v1/professionals/me/profile y retorna el perfil propio', async () => {
      mockedGet.mockResolvedValueOnce({ data: ownProfile });

      const result = await professionalService.getMyProfile();

      expect(mockedGet).toHaveBeenCalledWith('/api/v1/professionals/me/profile');
      expect(result).toEqual(ownProfile);
      expect(result.active).toBe(true);
      expect(result.phone).toBe('+541155554444');
    });

    it('mapea errores 401, 403, 404 y de red a ProfessionalApiError', async () => {
      mockedGet.mockRejectedValueOnce(createAxiosError(401));
      await expect(professionalService.getMyProfile()).rejects.toThrow(ProfessionalApiError);

      mockedGet.mockRejectedValueOnce(createAxiosError(403));
      await expect(professionalService.getMyProfile()).rejects.toThrow(ProfessionalApiError);

      mockedGet.mockRejectedValueOnce(createAxiosError(404));
      await expect(professionalService.getMyProfile()).rejects.toThrow(ProfessionalApiError);

      mockedGet.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await professionalService.getMyProfile();
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect(err).toBeInstanceOf(ProfessionalApiError);
        expect((err as ProfessionalApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('updateMyProfile (nuevo - US 29)', () => {
    it('invoca PATCH a /api/v1/professionals/me/profile con payload snake_case', async () => {
      const payload: UpdateProfessionalProfileRequest = {
        full_name: 'Mariano Rodríguez Editado',
        phone: '+541133332222',
        profile_image_url: 'https://ejemplo.com/avatar.jpg',
        active: false,
        specialty_ids: ['spec-1', 'spec-2'],
      };
      const updatedProfile: ProfessionalProfileOwnResponse = {
        ...ownProfile,
        fullName: 'Mariano Rodríguez Editado',
        phone: '+541133332222',
        profileImageUrl: 'https://ejemplo.com/avatar.jpg',
        active: false,
      };
      mockedPatch.mockResolvedValueOnce({ data: updatedProfile });

      const result = await professionalService.updateMyProfile(payload);

      expect(mockedPatch).toHaveBeenCalledWith('/api/v1/professionals/me/profile', payload);
      expect(result).toEqual(updatedProfile);
      expect(result.active).toBe(false);
    });

    it('mapea 400 con mensaje del backend a ProfessionalApiError', async () => {
      mockedPatch.mockRejectedValueOnce(
        createAxiosError(400, { message: 'El nombre no puede superar los 150 caracteres' }),
      );

      try {
        await professionalService.updateMyProfile({ full_name: 'Demasiado largo' });
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect(err).toBeInstanceOf(ProfessionalApiError);
        const error = err as ProfessionalApiError;
        expect(error.statusCode).toBe(400);
        expect(error.message).toBe('El nombre no puede superar los 150 caracteres');
      }
    });

    it('mapea 401, 403, 500 y red a ProfessionalApiError', async () => {
      mockedPatch.mockRejectedValueOnce(createAxiosError(401));
      await expect(professionalService.updateMyProfile({})).rejects.toThrow(ProfessionalApiError);

      mockedPatch.mockRejectedValueOnce(createAxiosError(403));
      await expect(professionalService.updateMyProfile({})).rejects.toThrow(ProfessionalApiError);

      mockedPatch.mockRejectedValueOnce(createAxiosError(500));
      await expect(professionalService.updateMyProfile({})).rejects.toThrow(ProfessionalApiError);

      mockedPatch.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await professionalService.updateMyProfile({});
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ProfessionalApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('addMySpecialty', () => {
    it('crea una especialidad técnica para el oficio elegido', async () => {
      const payload = { trade_code: 'electricidad', name: 'Bombas presurizadoras' };
      const specialty = {
        id: 'specialty-new',
        tradeName: 'Electricidad',
        name: 'Bombas presurizadoras',
      };
      mockedPost.mockResolvedValueOnce({ data: specialty });

      await expect(professionalService.addMySpecialty(payload)).resolves.toEqual(specialty);
      expect(mockedPost).toHaveBeenCalledWith(
        '/api/v1/professionals/me/specialties',
        payload,
      );
    });
  });

  describe('changeMyTrades', () => {
    it('invoca PUT a /api/v1/professionals/me/trades con los oficios y la firma', async () => {
      const payload = {
        trades: ['electricidad', 'plomeria'],
        declaration_accepted: true,
      };
      const updatedProfile: ProfessionalProfileOwnResponse = {
        ...ownProfile,
        trades: [
          { id: 'trade-1', name: 'Electricidad' },
          { id: 'trade-2', name: 'Plomería' },
        ],
      };
      mockedPut.mockResolvedValueOnce({ data: updatedProfile });

      const result = await professionalService.changeMyTrades(payload);

      expect(mockedPut).toHaveBeenCalledWith('/api/v1/professionals/me/trades', payload);
      expect(result.trades).toHaveLength(2);
    });

    it('mapea 400 INVALID_DECLARATION a ProfessionalApiError', async () => {
      mockedPut.mockRejectedValueOnce(
        createAxiosError(400, { message: 'La declaración jurada debe ser aceptada.' }),
      );

      await expect(
        professionalService.changeMyTrades({
          trades: ['electricidad'],
          declaration_accepted: false,
        }),
      ).rejects.toThrow(ProfessionalApiError);
    });
  });

  describe('createCredential (nuevo - US 29)', () => {
    it('invoca POST a /api/v1/professionals/me/credentials con payload camelCase', async () => {
      const payload: CreateCredentialRequest = {
        type: 'OFFICIAL_LICENSE',
        title: 'Matrícula Gasista de Primera',
        issuer: 'ENARGAS',
        licenseNumber: 'MAT-998877',
        year: 2022,
      };
      const responseDto: CredentialResponseDTO = {
        id: 'cred-1234',
        type: 'OFFICIAL_LICENSE',
        title: 'Matrícula Gasista de Primera',
        issuer: 'ENARGAS',
        licenseNumber: 'MAT-998877',
        year: 2022,
        status: 'PENDING',
        documentUrl: null,
      };
      mockedPost.mockResolvedValueOnce({ data: responseDto });

      const result = await professionalService.createCredential(payload);

      expect(mockedPost).toHaveBeenCalledWith('/api/v1/professionals/me/credentials', payload);
      expect(result).toEqual(responseDto);
      expect(result.status).toBe('PENDING');
    });

    it('mapea errores 400, 401, 403 y red a ProfessionalApiError', async () => {
      mockedPost.mockRejectedValueOnce(
        createAxiosError(400, { message: 'El título de la credencial es obligatorio' }),
      );
      try {
        await professionalService.createCredential({
          type: 'OFFICIAL_LICENSE',
          title: '',
        });
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ProfessionalApiError).statusCode).toBe(400);
        expect((err as ProfessionalApiError).message).toBe(
          'El título de la credencial es obligatorio',
        );
      }

      mockedPost.mockRejectedValueOnce(createAxiosError(401));
      await expect(
        professionalService.createCredential({ type: 'OFFICIAL_LICENSE', title: 'T' }),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await professionalService.createCredential({ type: 'OFFICIAL_LICENSE', title: 'T' });
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ProfessionalApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('updateCredential y deleteCredential', () => {
    it('invoca PUT para actualizar una credencial propia', async () => {
      const payload: CreateCredentialRequest = {
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Certificación actualizada',
        issuer: 'UTN',
        licenseNumber: 'UTN-1',
        year: 2025,
      };
      const responseDto: CredentialResponseDTO = {
        id: 'cred-1234',
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Certificación actualizada',
        issuer: 'UTN',
        licenseNumber: 'UTN-1',
        year: 2025,
        status: 'PENDING',
        documentUrl: null,
      };
      mockedPut.mockResolvedValueOnce({ data: responseDto });

      const result = await professionalService.updateCredential('cred-1234', payload);

      expect(mockedPut).toHaveBeenCalledWith(
        '/api/v1/professionals/me/credentials/cred-1234',
        payload,
      );
      expect(result).toEqual(responseDto);
    });

    it('invoca DELETE para eliminar una credencial propia', async () => {
      mockedDelete.mockResolvedValueOnce({ data: undefined });

      await professionalService.deleteCredential('cred-1234');

      expect(mockedDelete).toHaveBeenCalledWith(
        '/api/v1/professionals/me/credentials/cred-1234',
      );
    });
  });

  describe('uploadCredentialDocument (nuevo - US 29)', () => {
    it('invoca POST multipart a /api/v1/professionals/me/credentials/{id}/document con timeout 60000', async () => {
      const file = new File(['contenido-binario'], 'matricula.pdf', {
        type: 'application/pdf',
      });
      const responseDto: CredentialResponseDTO = {
        id: 'cred-1234',
        type: 'OFFICIAL_LICENSE',
        title: 'Matrícula Gasista',
        issuer: 'ENARGAS',
        licenseNumber: 'MAT-1',
        year: null,
        status: 'PENDING',
        documentUrl: 'https://al-toque.s3.amazonaws.com/credentials/matricula.pdf',
      };
      mockedPost.mockResolvedValueOnce({ data: responseDto });

      const result = await professionalService.uploadCredentialDocument('cred-1234', file);

      expect(mockedPost).toHaveBeenCalledWith(
        '/api/v1/professionals/me/credentials/cred-1234/document',
        expect.any(FormData),
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000,
        },
      );
      expect(result).toEqual(responseDto);
      expect(result.documentUrl).toContain('matricula.pdf');
    });

    it('mapea errores 400, 401, 403, 404, 413, 415 y red a ProfessionalApiError', async () => {
      const file = new File(['x'], 'test.png', { type: 'image/png' });

      mockedPost.mockRejectedValueOnce(createAxiosError(400));
      await expect(
        professionalService.uploadCredentialDocument('cred-1', file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(401));
      await expect(
        professionalService.uploadCredentialDocument('cred-1', file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(403));
      await expect(
        professionalService.uploadCredentialDocument('cred-1', file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(404));
      await expect(
        professionalService.uploadCredentialDocument('cred-1', file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(413));
      await expect(
        professionalService.uploadCredentialDocument('cred-1', file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(415));
      await expect(
        professionalService.uploadCredentialDocument('cred-1', file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await professionalService.uploadCredentialDocument('cred-1', file);
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ProfessionalApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('uploadMyProfilePhoto (nuevo - US 29)', () => {
    it('invoca POST multipart a /api/v1/professionals/me/profile/photo con timeout 60000', async () => {
      const file = new File(['contenido-binario'], 'avatar.jpg', {
        type: 'image/jpeg',
      });
      const updatedProfile: ProfessionalProfileOwnResponse = {
        ...ownProfile,
        profileImageUrl: 'http://localhost:8080/media/foto-profesional.jpg',
      };
      mockedPost.mockResolvedValueOnce({ data: updatedProfile });

      const result = await professionalService.uploadMyProfilePhoto(file);

      expect(mockedPost).toHaveBeenCalledWith(
        '/api/v1/professionals/me/profile/photo',
        expect.any(FormData),
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000,
        },
      );
      const formData = mockedPost.mock.calls[0][1] as FormData;
      expect(formData.get('file')).toBe(file);
      expect(result).toEqual(updatedProfile);
      expect(result.profileImageUrl).toBe('http://localhost:8080/media/foto-profesional.jpg');
    });

    it('mapea errores 413 y 415 a ProfessionalApiError', async () => {
      const file = new File(['x'], 'test.png', { type: 'image/png' });

      mockedPost.mockRejectedValueOnce(createAxiosError(413));
      await expect(
        professionalService.uploadMyProfilePhoto(file),
      ).rejects.toThrow(ProfessionalApiError);

      mockedPost.mockRejectedValueOnce(createAxiosError(415));
      try {
        await professionalService.uploadMyProfilePhoto(file);
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ProfessionalApiError).statusCode).toBe(415);
      }
    });
  });

  describe('getCredentialDocument (nuevo - US 29)', () => {
    it('invoca GET con responseType blob a /api/v1/professionals/{publicId}/credentials/{credentialId}/document', async () => {
      const blob = new Blob(['archivo-binario-pdf'], { type: 'application/pdf' });
      mockedGet.mockResolvedValueOnce({ data: blob });

      const result = await professionalService.getCredentialDocument('pro-public-1', 'cred-1234');

      expect(mockedGet).toHaveBeenCalledWith(
        '/api/v1/professionals/pro-public-1/credentials/cred-1234/document',
        {
          responseType: 'blob',
        },
      );
      expect(result).toBe(blob);
    });

    it('mapea error 404 (incluso si el cuerpo de error es un Blob) a ProfessionalApiError', async () => {
      const errorBlob = new Blob(['{"status":404,"error":"Not Found"}'], {
        type: 'application/json',
      });
      mockedGet.mockRejectedValueOnce(createAxiosError(404, errorBlob));

      try {
        await professionalService.getCredentialDocument('pro-1', 'cred-1');
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect(err).toBeInstanceOf(ProfessionalApiError);
        const error = err as ProfessionalApiError;
        expect(error.statusCode).toBe(404);
      }
    });

    it('mapea errores 401, 403, 500 y fallo de red a ProfessionalApiError', async () => {
      mockedGet.mockRejectedValueOnce(createAxiosError(401));
      await expect(
        professionalService.getCredentialDocument('pro-1', 'cred-1'),
      ).rejects.toThrow(ProfessionalApiError);

      mockedGet.mockRejectedValueOnce(createAxiosError(403));
      await expect(
        professionalService.getCredentialDocument('pro-1', 'cred-1'),
      ).rejects.toThrow(ProfessionalApiError);

      mockedGet.mockRejectedValueOnce(createAxiosError(500));
      await expect(
        professionalService.getCredentialDocument('pro-1', 'cred-1'),
      ).rejects.toThrow(ProfessionalApiError);

      mockedGet.mockRejectedValueOnce(createAxiosError(undefined, undefined, true));
      try {
        await professionalService.getCredentialDocument('pro-1', 'cred-1');
        expect.unreachable('Debe lanzar error');
      } catch (err) {
        expect((err as ProfessionalApiError).isNetworkError).toBe(true);
      }
    });
  });

  describe('agenda semanal (US 19A)', () => {
    it('obtiene la agenda desde GET /api/v1/professionals/me/schedule', async () => {
      const slots = [
        { dayOfWeek: 'MONDAY' as const, startTime: '08:00', endTime: '12:00' },
      ];
      mockedGet.mockResolvedValueOnce({ data: slots });

      await expect(professionalService.getMySchedule()).resolves.toEqual(slots);
      expect(mockedGet).toHaveBeenCalledWith('/api/v1/professionals/me/schedule');
    });

    it('reemplaza la agenda con PUT y el payload { slots }', async () => {
      const slots = [
        { dayOfWeek: 'MONDAY' as const, startTime: '08:00', endTime: '12:00' },
        { dayOfWeek: 'MONDAY' as const, startTime: '14:00', endTime: '18:00' },
      ];
      mockedPut.mockResolvedValueOnce({ data: slots });

      await expect(professionalService.updateMySchedule(slots)).resolves.toEqual(slots);
      expect(mockedPut).toHaveBeenCalledWith('/api/v1/professionals/me/schedule', {
        slots,
      });
    });

    it('mapea errores de la agenda a ProfessionalApiError', async () => {
      mockedGet.mockRejectedValueOnce(createAxiosError(400));
      await expect(professionalService.getMySchedule()).rejects.toBeInstanceOf(
        ProfessionalApiError,
      );

      mockedPut.mockRejectedValueOnce(createAxiosError(400));
      await expect(
        professionalService.updateMySchedule([
          { dayOfWeek: 'MONDAY', startTime: '15:00', endTime: '14:00' },
        ]),
      ).rejects.toBeInstanceOf(ProfessionalApiError);
    });
  });

  describe('tracking de ubicación (US 19B)', () => {
    it('envía la ubicación a POST /api/v1/professionals/me/location', async () => {
      mockedPost.mockResolvedValueOnce({ status: 204 });

      await expect(
        professionalService.updateMyLocation({ latitude: -34.6037, longitude: -58.3816 }),
      ).resolves.toBeUndefined();

      expect(mockedPost).toHaveBeenCalledWith('/api/v1/professionals/me/location', {
        latitude: -34.6037,
        longitude: -58.3816,
      });
    });

    it('mapea errores del endpoint de ubicación a ProfessionalApiError', async () => {
      mockedPost.mockRejectedValueOnce(createAxiosError(400));

      await expect(
        professionalService.updateMyLocation({ latitude: 105, longitude: 0 }),
      ).rejects.toBeInstanceOf(ProfessionalApiError);
    });
  });

  describe('interoperabilidad professionalServiceReal', () => {
    it('exporta professionalServiceReal igual a professionalService', () => {
      expect(professionalServiceReal).toBe(professionalService);
    });
  });

  describe('selección de professionalService', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.resetModules();
    });

    it('usa el mock cuando VITE_ENABLE_MOCK_API es true', async () => {
      vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
      vi.resetModules();

      const [{ professionalService: service }, { professionalMockService }] =
        await Promise.all([import('./professionalService'), import('./professionalService.mock')]);

      expect(service).toBe(professionalMockService);
    });

    it('usa el servicio real cuando VITE_ENABLE_MOCK_API no es true', async () => {
      vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
      vi.resetModules();

      const { professionalService: service, professionalServiceReal: real } =
        await import('./professionalService');

      expect(service).toBe(real);
    });
  });
});

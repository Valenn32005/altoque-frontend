import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useClientProfile,
  ERROR_MESSAGES,
  OWN_PROFILE_ERROR_MESSAGES,
} from './useClientProfile';
import { clientProfileService, ClientProfileApiError } from '../services/clientProfile';
import type { ClientProfile } from '../types/clientProfile';

vi.mock('../services/clientProfile', () => ({
  clientProfileService: {
    isValidClientId: vi.fn(),
    getClientProfile: vi.fn(),
    getMyClientProfile: vi.fn(),
  },
  ClientProfileApiError: class extends Error {
    readonly statusCode?: number;
    readonly apiError?: unknown;
    readonly isNetworkError: boolean;
    constructor(message: string, statusCode?: number, apiError?: unknown, isNetworkError = false) {
      super(message);
      this.name = 'ClientProfileApiError';
      this.statusCode = statusCode;
      this.apiError = apiError;
      this.isNetworkError = isNetworkError;
    }
  },
}));

const mockIsValidClientId = clientProfileService.isValidClientId as unknown as ReturnType<typeof vi.fn>;
const mockGetClientProfile = clientProfileService.getClientProfile as unknown as ReturnType<typeof vi.fn>;
const mockGetMyClientProfile = clientProfileService.getMyClientProfile as unknown as ReturnType<typeof vi.fn>;

const validClientId = '1001';

const mockProfileData: ClientProfile = {
  clientId: 1001,
  fullName: 'Ana María Rossi',
  avatarUrl: 'https://example.com/avatar.jpg',
  approximateZone: 'Caballito, CABA',
  memberSince: '2026-02-10T12:00:00Z',
  averageRating: 4.6,
  totalReviewsCount: 5,
  totalRequestsCount: 8,
  completedHiringsCount: 6,
  reviews: [
    {
      reviewId: 3001,
      rating: 5,
      comment: 'Muy buena comunicación.',
      createdAt: '2026-10-01T15:00:00Z',
      professionalName: 'Pedro Técnico',
    },
  ],
};

describe('useClientProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('debe iniciar con estado de carga', () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile.mockReturnValue(new Promise(() => {})); // pending promise

    const { result } = renderHook(() => useClientProfile(validClientId));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it('debe retornar los datos del perfil al completarse la petición con éxito', async () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile.mockResolvedValueOnce(mockProfileData);

    const { result } = renderHook(() => useClientProfile(validClientId));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockProfileData);
    expect(result.current.errorType).toBeNull();
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.statusCode).toBe(200);
  });

  it('debe manejar error 400 cuando el clientId no es válido', async () => {
    mockIsValidClientId.mockReturnValue(false);

    const { result } = renderHook(() => useClientProfile('id-invalido'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toBeNull();
    expect(result.current.errorType).toBe('INVALID_ID');
    expect(result.current.errorMessage).toBe(ERROR_MESSAGES.INVALID_ID);
    expect(result.current.statusCode).toBe(400);
    expect(mockGetClientProfile).not.toHaveBeenCalled();
  });

  it('debe manejar error 400 cuando el clientId es indefinido o vacío', async () => {
    const { result } = renderHook(() => useClientProfile(''));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.errorType).toBe('INVALID_ID');
    expect(result.current.errorMessage).toBe(ERROR_MESSAGES.INVALID_ID);
    expect(result.current.statusCode).toBe(400);
  });

  it('debe manejar error 401 cuando no está autenticado', async () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile.mockRejectedValueOnce(
      new ClientProfileApiError('Unauthorized', 401),
    );

    const { result } = renderHook(() => useClientProfile(validClientId));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.errorType).toBe('UNAUTHORIZED');
    expect(result.current.errorMessage).toBe(ERROR_MESSAGES.UNAUTHORIZED);
    expect(result.current.statusCode).toBe(401);
  });

  it('debe manejar error 403 cuando el usuario no es Profesional', async () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile.mockRejectedValueOnce(
      new ClientProfileApiError('Forbidden', 403),
    );

    const { result } = renderHook(() => useClientProfile(validClientId));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.errorType).toBe('FORBIDDEN');
    expect(result.current.errorMessage).toBe(ERROR_MESSAGES.FORBIDDEN);
    expect(result.current.statusCode).toBe(403);
  });

  it('debe manejar error 404 cuando el cliente no existe', async () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile.mockRejectedValueOnce(
      new ClientProfileApiError('Not Found', 404),
    );

    const { result } = renderHook(() => useClientProfile(validClientId));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.errorType).toBe('NOT_FOUND');
    expect(result.current.errorMessage).toBe(ERROR_MESSAGES.NOT_FOUND);
    expect(result.current.statusCode).toBe(404);
  });

  it('debe manejar error de conexión de red', async () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile.mockRejectedValueOnce(
      new ClientProfileApiError('Network Error', undefined, undefined, true),
    );

    const { result } = renderHook(() => useClientProfile(validClientId));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.errorType).toBe('NETWORK_ERROR');
    expect(result.current.errorMessage).toBe(ERROR_MESSAGES.NETWORK_ERROR);
    expect(result.current.statusCode).toBeNull();
  });

  it('debe permitir reintentar la solicitud con retry()', async () => {
    mockIsValidClientId.mockReturnValue(true);
    mockGetClientProfile
      .mockRejectedValueOnce(new ClientProfileApiError('Network Error', undefined, undefined, true))
      .mockResolvedValueOnce(mockProfileData);

    const { result } = renderHook(() => useClientProfile(validClientId));

    await waitFor(() => {
      expect(result.current.errorType).toBe('NETWORK_ERROR');
    });

    await act(async () => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockProfileData);
    expect(result.current.errorType).toBeNull();
  });

  it('debe consultar el perfil propio sin validar el id como numérico', async () => {
    mockGetMyClientProfile.mockResolvedValueOnce(mockProfileData);

    const { result } = renderHook(() =>
      useClientProfile('me', { useOwnProfile: true }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockGetMyClientProfile).toHaveBeenCalledTimes(1);
    expect(mockGetClientProfile).not.toHaveBeenCalled();
    expect(mockIsValidClientId).not.toHaveBeenCalled();
    expect(result.current.data).toEqual(mockProfileData);
  });

  it('debe usar mensajes propios ante un 403 del perfil propio', async () => {
    mockGetMyClientProfile.mockRejectedValueOnce(
      new ClientProfileApiError('Forbidden', 403),
    );

    const { result } = renderHook(() =>
      useClientProfile('me', { useOwnProfile: true }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.errorType).toBe('FORBIDDEN');
    expect(result.current.errorMessage).toBe(OWN_PROFILE_ERROR_MESSAGES.FORBIDDEN);
    expect(result.current.statusCode).toBe(403);
  });

  it('no debe consultar si autoFetch es false', () => {
    const { result } = renderHook(() =>
      useClientProfile('me', { useOwnProfile: true, autoFetch: false }),
    );

    expect(mockGetMyClientProfile).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
  });
});

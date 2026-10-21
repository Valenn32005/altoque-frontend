import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMyClientProfile } from './useMyClientProfile';
import { clientProfileService } from '../services/clientProfile';
import type { UserSession } from '../types/auth';
import type { ClientProfile } from '../types/clientProfile';
import { PROFILE_ERROR_MESSAGES } from '../utils/profileErrorMessages';

let mockUser: UserSession | null | undefined = undefined;
const mockLogout = vi.fn();
const mockUpdateSessionUser = vi.fn();

vi.mock('./useAuth', () => ({
  useAuth: () => ({
    user: mockUser,
    logout: mockLogout,
    updateSessionUser: mockUpdateSessionUser,
  }),
}));

vi.mock('../services/clientProfile', () => ({
  clientProfileService: {
    getMyProfile: vi.fn(),
    updateMyProfile: vi.fn(),
  },
}));

const mockedGetMyProfile = vi.mocked(clientProfileService.getMyProfile);
const mockedUpdateMyProfile = vi.mocked(clientProfileService.updateMyProfile);

const mockProfile: ClientProfile = {
  clientId: 101,
  fullName: 'Juan Pérez',
  avatarUrl: 'https://cdn.altoque.com/avatars/juan.jpg',
  phone: '+541198765432',
  approximateZone: 'Palermo, CABA',
  memberSince: '2026-01-15T10:00:00Z',
  averageRating: 4.8,
  totalReviewsCount: 3,
  totalRequestsCount: 5,
  completedHiringsCount: 4,
  reviews: [],
};

describe('useMyClientProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = undefined;
  });

  it('obtiene el perfil propio al montar exitosamente', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);

    const { result } = renderHook(() => useMyClientProfile());

    expect(result.current.isFetching).toBe(true);
    expect(result.current.profile).toBeNull();

    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(result.current.profile).toEqual(mockProfile);
    expect(result.current.errorMessage).toBeNull();
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
  });

  it('guarda cambios exitosamente y sincroniza la sesión con updateSessionUser', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);
    const updatedProfile: ClientProfile = {
      ...mockProfile,
      fullName: 'Juan Carlos Pérez',
      avatarUrl: 'https://cdn.altoque.com/avatars/nuevo.jpg',
    };
    mockedUpdateMyProfile.mockResolvedValueOnce(updatedProfile);

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.updateProfile({
        full_name: 'Juan Carlos Pérez',
        profile_photo_url: 'https://cdn.altoque.com/avatars/nuevo.jpg',
      });
    });

    expect(ok).toBe(true);
    expect(result.current.profile).toEqual(updatedProfile);
    expect(result.current.successMessage).toBe('Cambios guardados.');
    expect(result.current.errorMessage).toBeNull();
    expect(mockUpdateSessionUser).toHaveBeenCalledWith({
      fullName: 'Juan Carlos Pérez',
      profilePhotoUrl: 'https://cdn.altoque.com/avatars/nuevo.jpg',
    });
    // No debe re-consultar getMyProfile tras guardar
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
  });

  it('gestiona error 400 con mensaje del backend al actualizar', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);
    const error400 = {
      statusCode: 400,
      apiError: {
        message: 'El nombre no puede quedar vacío.',
      },
    };
    mockedUpdateMyProfile.mockRejectedValueOnce(error400);

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.updateProfile({ full_name: '' });
    });

    expect(ok).toBe(false);
    expect(result.current.errorMessage).toBe('El nombre no puede quedar vacío.');
    expect(result.current.successMessage).toBeNull();
    expect(mockUpdateSessionUser).not.toHaveBeenCalled();
  });

  it('ejecuta logout y fija mensaje de sesión expirada ante error 401 en carga', async () => {
    const error401 = { statusCode: 401 };
    mockedGetMyProfile.mockRejectedValueOnce(error401);

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.sessionExpired);
    expect(result.current.profile).toBeNull();
  });

  it('ejecuta logout y fija mensaje de sesión expirada ante error 401 al actualizar', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);
    const error401 = { statusCode: 401 };
    mockedUpdateMyProfile.mockRejectedValueOnce(error401);

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.updateProfile({ full_name: 'Test' });
    });

    expect(ok).toBe(false);
    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.sessionExpired);
  });

  it('permite reintentar la carga con refetch()', async () => {
    mockedGetMyProfile.mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.networkOrServerError);

    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.profile).toEqual(mockProfile);
    expect(result.current.errorMessage).toBeNull();
  });

  it('limpia mensajes de éxito y error con clearMessages()', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);
    mockedUpdateMyProfile.mockResolvedValueOnce(mockProfile);

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    await act(async () => {
      await result.current.updateProfile({ full_name: 'Juan' });
    });
    expect(result.current.successMessage).toBe('Cambios guardados.');

    act(() => {
      result.current.clearMessages();
    });
    expect(result.current.successMessage).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it('bloquea submits duplicados en vuelo', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);
    let resolveFirstSubmit: ((value: ClientProfile) => void) | undefined;
    mockedUpdateMyProfile.mockReturnValueOnce(
      new Promise<ClientProfile>((resolve) => {
        resolveFirstSubmit = resolve;
      }),
    );

    const { result } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let promise1: Promise<boolean>;
    act(() => {
      promise1 = result.current.updateProfile({ full_name: 'Primero' });
    });

    let secondResult = true;
    await act(async () => {
      secondResult = await result.current.updateProfile({ full_name: 'Segundo' });
    });

    expect(secondResult).toBe(false);
    expect(mockedUpdateMyProfile).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirstSubmit?.(mockProfile);
      await promise1;
    });
  });

  it('es resiliente ante el desmontaje del componente durante una operación asíncrona', async () => {
    let resolveFetch: ((value: ClientProfile) => void) | undefined;
    mockedGetMyProfile.mockReturnValueOnce(
      new Promise<ClientProfile>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    const { result, unmount } = renderHook(() => useMyClientProfile());
    expect(result.current.isFetching).toBe(true);

    unmount();

    expect(() => {
      resolveFetch?.(mockProfile);
    }).not.toThrow();
  });

  it('descarta la respuesta de carga de perfil si el usuario cierra sesión antes de que termine la petición', async () => {
    let resolveFetch!: (v: ClientProfile) => void;
    mockedGetMyProfile.mockReturnValueOnce(
      new Promise<ClientProfile>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    mockUser = {
      id: 1,
      fullName: 'Cliente Uno',
      email: 'cliente1@altoque.com',
      profilePhotoUrl: null,
      token: 'token-user-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyClientProfile());
    expect(result.current.isFetching).toBe(true);

    // Usuario cierra sesión mientras la petición está en vuelo
    mockUser = null;
    rerender();

    await act(async () => {
      resolveFetch(mockProfile);
    });

    // El perfil nunca se asigna porque la sesión activa es null
    expect(result.current.profile).toBeNull();
    expect(result.current.isFetching).toBe(false);
  });

  it('descarta la respuesta de updateProfile si el usuario cierra sesión antes de finalizar la mutación', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);

    mockUser = {
      id: 1,
      fullName: 'Cliente Uno',
      email: 'cliente1@altoque.com',
      profilePhotoUrl: null,
      token: 'token-user-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let resolveUpdate!: (v: ClientProfile) => void;
    mockedUpdateMyProfile.mockReturnValueOnce(
      new Promise<ClientProfile>((resolve) => {
        resolveUpdate = resolve;
      }),
    );

    let updatePromise!: Promise<boolean>;
    act(() => {
      updatePromise = result.current.updateProfile({ full_name: 'Nombre Actualizado' });
    });

    // Usuario cierra sesión mientras la actualización se procesaba
    mockUser = null;
    rerender();

    let updateOutcome = true;
    await act(async () => {
      resolveUpdate({ ...mockProfile, fullName: 'Nombre Actualizado' });
      updateOutcome = await updatePromise;
    });

    expect(updateOutcome).toBe(false);
    expect(result.current.profile).toBeNull();
    expect(mockUpdateSessionUser).not.toHaveBeenCalled();
  });

  it('descarta la respuesta de la sesión previa si el usuario cambia antes de terminar la carga', async () => {
    let resolveFirst!: (v: ClientProfile) => void;
    mockedGetMyProfile.mockReturnValueOnce(
      new Promise<ClientProfile>((resolve) => {
        resolveFirst = resolve;
      }),
    );

    const user2Profile: ClientProfile = {
      ...mockProfile,
      clientId: 2,
      fullName: 'Usuario Dos',
    };
    mockedGetMyProfile.mockResolvedValueOnce(user2Profile);

    mockUser = {
      id: 1,
      fullName: 'Usuario Uno',
      email: 'u1@test.com',
      profilePhotoUrl: null,
      token: 'token-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyClientProfile());

    // Cambia a Usuario 2 antes de que resuelva Usuario 1
    mockUser = {
      id: 2,
      fullName: 'Usuario Dos',
      email: 'u2@test.com',
      profilePhotoUrl: null,
      token: 'token-2',
      authenticatedAt: 2000,
    };
    rerender();

    await act(async () => {
      resolveFirst(mockProfile); // perfil del usuario 1
    });

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current.profile?.clientId).toBe(2);
    expect(result.current.profile?.fullName).toBe('Usuario Dos');
  });

  it('no provoca ciclos de consultas cuando updateProfile sincroniza el usuario con updateSessionUser', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfile);

    mockUser = {
      id: 1,
      fullName: 'Cliente Uno',
      email: 'cliente1@altoque.com',
      profilePhotoUrl: null,
      token: 'token-user-1',
      authenticatedAt: 1000,
    };

    mockUpdateSessionUser.mockImplementation(
      (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>) => {
        if (mockUser) {
          mockUser = { ...mockUser, ...updates };
        }
      },
    );

    const updatedMock: ClientProfile = {
      ...mockProfile,
      fullName: 'Cliente Actualizado',
      avatarUrl: 'https://cdn.altoque.com/avatars/new.jpg',
    };
    mockedUpdateMyProfile.mockResolvedValueOnce(updatedMock);

    const { result, rerender } = renderHook(() => useMyClientProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.updateProfile({ full_name: 'Cliente Actualizado' });
    });

    rerender();

    // getMyProfile sigue llamado exactamente 1 vez (sin loops ni refetches innecesarios)
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
    expect(mockUpdateSessionUser).toHaveBeenCalledWith({
      fullName: 'Cliente Actualizado',
      profilePhotoUrl: 'https://cdn.altoque.com/avatars/new.jpg',
    });
  });
});

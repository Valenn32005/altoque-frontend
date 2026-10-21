import { act, renderHook, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { useProfessionalProfile } from './useProfessionalProfile';
import { professionalService } from '../services/professionalService';
import type { ProfessionalProfile } from '../types/professional';

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn(),
    getMyProfessionalProfile: vi.fn(),
  },
}));

const mockedGetProfile = vi.mocked(professionalService.getProfessionalProfile);
const mockedGetMyProfile = vi.mocked(professionalService.getMyProfessionalProfile);

const profile: ProfessionalProfile = {
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  fullName: 'Mariano Rodríguez',
  profileImageUrl: null,
  trades: [{ id: 'e0a7f14b-7cb8-479e-a89e-436449191d8e', name: 'Gasista Matriculado' }],
  specialties: [],
  credentials: [],
  ratingSummary: { averageRating: 4.8, totalReviews: 34, hasReviews: true },
  recentReviews: [],
  portfolio: [],
};

function axiosError(status?: number): Error {
  return Object.assign(new Error('Request failed'), {
    isAxiosError: true,
    response: status === undefined ? undefined : { status },
  });
}

describe('useProfessionalProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga el perfil exitosamente', async () => {
    mockedGetProfile.mockResolvedValueOnce(profile);

    const { result } = renderHook(() => useProfessionalProfile(profile.id));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.profile).toEqual(profile);
    expect(result.current.error).toBeNull();
    expect(mockedGetProfile).toHaveBeenCalledWith(profile.id);
  });

  it('no realiza la petición cuando el UUID es inválido', async () => {
    const { result } = renderHook(() => useProfessionalProfile('id-invalido'));

    await waitFor(() => expect(result.current.error?.type).toBe('INVALID_UUID'));

    expect(result.current.isLoading).toBe(false);
    expect(mockedGetProfile).not.toHaveBeenCalled();
  });

  it('mapea el error 404 a NOT_FOUND', async () => {
    mockedGetProfile.mockRejectedValueOnce(axiosError(404));

    const { result } = renderHook(() => useProfessionalProfile(profile.id));

    await waitFor(() => expect(result.current.error?.type).toBe('NOT_FOUND'));

    expect(result.current.profile).toBeNull();
    expect(result.current.error?.status).toBe(404);
  });

  it('mapea errores sin respuesta a NETWORK_ERROR', async () => {
    mockedGetProfile.mockRejectedValueOnce(axiosError());

    const { result } = renderHook(() => useProfessionalProfile(profile.id));

    await waitFor(() => expect(result.current.error?.type).toBe('NETWORK_ERROR'));
  });

  it('permite reintentar la carga con refetch', async () => {
    mockedGetProfile.mockRejectedValueOnce(axiosError(500)).mockResolvedValueOnce(profile);

    const { result } = renderHook(() => useProfessionalProfile(profile.id));

    await waitFor(() => expect(result.current.error?.type).toBe('SERVER_ERROR'));

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.profile).toEqual(profile);
    expect(result.current.error).toBeNull();
    expect(mockedGetProfile).toHaveBeenCalledTimes(2);
  });

  it('usa /me cuando useOwnProfile es true', async () => {
    const ownProfile: ProfessionalProfile = { ...profile, active: false };
    mockedGetMyProfile.mockResolvedValueOnce(ownProfile);

    const { result } = renderHook(() =>
      useProfessionalProfile(undefined, { useOwnProfile: true }),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
    expect(mockedGetProfile).not.toHaveBeenCalled();
    expect(result.current.profile).toEqual(ownProfile);
  });
});

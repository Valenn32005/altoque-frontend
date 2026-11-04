import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMyProfessionalProfile } from './useMyProfessionalProfile';
import { professionalService } from '../services/professionalService';
import type { UserSession } from '../types/auth';
import type {
  CredentialResponseDTO,
  ProfessionalProfileOwnResponse,
} from '../types/professional';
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

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getMyProfile: vi.fn(),
    updateMyProfile: vi.fn(),
    addMySpecialty: vi.fn(),
    createCredential: vi.fn(),
    updateCredential: vi.fn(),
    deleteCredential: vi.fn(),
    uploadCredentialDocument: vi.fn(),
  },
}));

const mockedGetMyProfile = vi.mocked(professionalService.getMyProfile);
const mockedUpdateMyProfile = vi.mocked(professionalService.updateMyProfile);
const mockedAddMySpecialty = vi.mocked(professionalService.addMySpecialty);
const mockedCreateCredential = vi.mocked(professionalService.createCredential);
const mockedUpdateCredential = vi.mocked(professionalService.updateCredential);
const mockedDeleteCredential = vi.mocked(professionalService.deleteCredential);
const mockedUploadCredentialDocument = vi.mocked(
  professionalService.uploadCredentialDocument,
);

const mockBaseProfile: ProfessionalProfileOwnResponse = {
  id: 'pro-uuid-123',
  fullName: 'Mariano Rodríguez',
  profileImageUrl: 'https://cdn.altoque.com/avatars/mariano.jpg',
  active: true,
  trades: [{ id: 'trade-1', name: 'Electricidad' }],
  specialties: [
    { id: 'spec-tableros', tradeName: 'Electricidad', name: 'Tableros' },
    { id: 'spec-iluminacion', tradeName: 'Electricidad', name: 'Iluminación' },
  ],
  credentials: [
    {
      id: 'cred-1',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula COPIME',
      issuer: 'COPIME',
      licenseNumber: 'COP-123',
      year: 2018,
      isVerified: true,
    },
  ],
  ratingSummary: { averageRating: 4.9, totalReviews: 12, hasReviews: true },
  recentReviews: [],
  portfolio: [],
};

describe('useMyProfessionalProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = undefined;
  });

  it('obtiene el perfil propio tolerando ausencia del campo phone (asigna null)', async () => {
    // Simulamos respuesta sin propiedad phone
    const rawResponse = { ...mockBaseProfile };
    delete (rawResponse as { phone?: string | null }).phone;
    mockedGetMyProfile.mockResolvedValueOnce(rawResponse as ProfessionalProfileOwnResponse);

    const { result } = renderHook(() => useMyProfessionalProfile());
    expect(result.current.isFetching).toBe(true);

    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(result.current.profile?.phone).toBeNull();
    expect(result.current.profile?.fullName).toBe('Mariano Rodríguez');
    expect(result.current.errorMessage).toBeNull();
  });

  it('agrega una especialidad técnica al perfil y la conserva en el estado', async () => {
    mockUser = { id: 10, fullName: 'Mariano Rodríguez', email: 'pro@example.com', token: 'token' } as UserSession;
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    const specialty = {
      id: 'spec-custom',
      tradeName: 'Electricidad',
      name: 'Bombas presurizadoras',
    };
    mockedAddMySpecialty.mockResolvedValueOnce(specialty);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let added = false;
    await act(async () => {
      added = await result.current.addSpecialty({
        trade_code: 'electricidad',
        name: specialty.name,
      });
    });

    expect(added).toBe(true);
    expect(result.current.profile?.specialties).toContainEqual(specialty);
    expect(result.current.successMessage).toBe('Especialidad agregada.');
    expect(mockedAddMySpecialty).toHaveBeenCalledWith({
      trade_code: 'electricidad',
      name: specialty.name,
    });
  });

  it('obtiene el perfil propio con phone presente', async () => {
    mockedGetMyProfile.mockResolvedValueOnce({
      ...mockBaseProfile,
      phone: '+541155554444',
    });

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(result.current.profile?.phone).toBe('+541155554444');
  });

  it('actualiza disponibilidad y sincroniza sesión con updateSessionUser', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    const updatedProfile: ProfessionalProfileOwnResponse = {
      ...mockBaseProfile,
      active: false,
      fullName: 'Mariano A. Rodríguez',
    };
    mockedUpdateMyProfile.mockResolvedValueOnce(updatedProfile);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.updateProfile({ active: false, full_name: 'Mariano A. Rodríguez' });
    });

    expect(ok).toBe(true);
    expect(result.current.profile?.active).toBe(false);
    expect(result.current.successMessage).toBe('Cambios guardados.');
    expect(mockUpdateSessionUser).toHaveBeenCalledWith({
      fullName: 'Mariano A. Rodríguez',
      professionalProfileImageUrl: 'https://cdn.altoque.com/avatars/mariano.jpg',
    });
  });

  it('agrega una credencial nueva mediante addCredential y actualiza la lista', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    const createdCred: CredentialResponseDTO = {
      id: 'cred-nueva',
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Curso Tableros',
      issuer: 'UTN',
      licenseNumber: 'UTN-999',
      year: 2025,
      status: 'PENDING',
      documentUrl: null,
    };
    mockedCreateCredential.mockResolvedValueOnce(createdCred);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let response: CredentialResponseDTO | null = null;
    await act(async () => {
      response = await result.current.addCredential({
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Curso Tableros',
        issuer: 'UTN',
        licenseNumber: 'UTN-999',
        year: 2025,
      });
    });

    expect(response).toEqual(createdCred);
    expect(result.current.successMessage).toBe('Credencial agregada exitosamente.');
    expect(result.current.profile?.credentials).toHaveLength(2);
    expect(result.current.profile?.credentials[1]).toEqual({
      id: 'cred-nueva',
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Curso Tableros',
      issuer: 'UTN',
      licenseNumber: 'UTN-999',
      year: 2025,
      isVerified: false,
    });
  });

  it('actualiza una credencial existente mediante updateCredential', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    const updatedCred: CredentialResponseDTO = {
      id: 'cred-1',
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Matrícula actualizada',
      issuer: 'UTN',
      licenseNumber: 'UTN-1',
      year: 2024,
      status: 'PENDING',
      documentUrl: null,
    };
    mockedUpdateCredential.mockResolvedValueOnce(updatedCred);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    await act(async () => {
      await result.current.updateCredential('cred-1', {
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Matrícula actualizada',
        issuer: 'UTN',
        licenseNumber: 'UTN-1',
        year: 2024,
      });
    });

    expect(result.current.successMessage).toBe('Credencial actualizada exitosamente.');
    expect(result.current.profile?.credentials[0]).toEqual({
      id: 'cred-1',
      type: 'TECHNICAL_CERTIFICATION',
      title: 'Matrícula actualizada',
      issuer: 'UTN',
      licenseNumber: 'UTN-1',
      year: 2024,
      isVerified: true,
    });
  });

  it('elimina una credencial existente mediante deleteCredential', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    mockedDeleteCredential.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.deleteCredential('cred-1');
    });

    expect(ok).toBe(true);
    expect(result.current.successMessage).toBe('Credencial eliminada exitosamente.');
    expect(result.current.profile?.credentials).toHaveLength(0);
  });

  it('sube un comprobante documental exitosamente', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    const responseDTO: CredentialResponseDTO = {
      id: 'cred-1',
      type: 'OFFICIAL_LICENSE',
      title: 'Matrícula COPIME',
      issuer: 'COPIME',
      licenseNumber: 'COP-123',
      year: 2018,
      status: 'PENDING',
      documentUrl: '/docs/1.pdf',
    };
    mockedUploadCredentialDocument.mockResolvedValueOnce(responseDTO);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    const file = new File(['dummy'], 'matricula.pdf', { type: 'application/pdf' });
    let ok = false;
    await act(async () => {
      ok = await result.current.uploadDocument('cred-1', file);
    });

    expect(ok).toBe(true);
    expect(result.current.successMessage).toBe('Comprobante subido exitosamente.');
    expect(mockedUploadCredentialDocument).toHaveBeenCalledWith('cred-1', file);
  });

  it('elimina una especialidad cuando hay más de una conservando las restantes', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    const updatedSpecialties: ProfessionalProfileOwnResponse = {
      ...mockBaseProfile,
      specialties: [mockBaseProfile.specialties[1]],
    };
    mockedUpdateMyProfile.mockResolvedValueOnce(updatedSpecialties);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.removeSpecialty('spec-tableros');
    });

    expect(ok).toBe(true);
    expect(mockedUpdateMyProfile).toHaveBeenCalledWith({
      specialty_ids: ['spec-iluminacion'],
    });
    expect(result.current.profile?.specialties).toHaveLength(1);
    expect(result.current.successMessage).toBe('Especialidad eliminada.');
  });

  it('bloquea la eliminación si solo queda una especialidad (no llama al servicio)', async () => {
    const singleSpecialtyProfile: ProfessionalProfileOwnResponse = {
      ...mockBaseProfile,
      specialties: [mockBaseProfile.specialties[0]],
    };
    mockedGetMyProfile.mockResolvedValueOnce(singleSpecialtyProfile);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.removeSpecialty('spec-tableros');
    });

    expect(ok).toBe(false);
    expect(mockedUpdateMyProfile).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toBe('Debés conservar al menos una especialidad.');
  });

  it('ejecuta logout y fija mensaje de sesión expirada ante error 401 en carga', async () => {
    mockedGetMyProfile.mockRejectedValueOnce({ statusCode: 401 });

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.sessionExpired);
  });

  it('ejecuta logout y fija mensaje de sesión expirada ante error 401 en mutaciones', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    mockedUpdateMyProfile.mockRejectedValueOnce({ statusCode: 401 });

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.updateProfile({ active: false });
    });

    expect(ok).toBe(false);
    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(result.current.errorMessage).toBe(PROFILE_ERROR_MESSAGES.sessionExpired);
  });

  it('limpia mensajes con clearMessages() y permite refetch()', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    mockedUpdateMyProfile.mockResolvedValueOnce(mockBaseProfile);

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    await act(async () => {
      await result.current.updateProfile({ active: true });
    });
    expect(result.current.successMessage).toBe('Cambios guardados.');

    act(() => {
      result.current.clearMessages();
    });
    expect(result.current.successMessage).toBeNull();
    expect(result.current.errorMessage).toBeNull();

    await act(async () => {
      await result.current.refetch();
    });
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(2);
  });

  it('bloquea submits concurrentes en vuelo', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);
    let resolveFirst: ((val: ProfessionalProfileOwnResponse) => void) | undefined;
    mockedUpdateMyProfile.mockReturnValueOnce(
      new Promise<ProfessionalProfileOwnResponse>((resolve) => {
        resolveFirst = resolve;
      }),
    );

    const { result } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let promise1: Promise<boolean>;
    act(() => {
      promise1 = result.current.updateProfile({ active: false });
    });

    let secondOk = true;
    await act(async () => {
      secondOk = await result.current.updateProfile({ active: true });
    });

    expect(secondOk).toBe(false);
    expect(mockedUpdateMyProfile).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst?.(mockBaseProfile);
      await promise1;
    });
  });

  it('es resiliente ante el desmontaje durante carga asíncrona', async () => {
    let resolveFetch: ((val: ProfessionalProfileOwnResponse) => void) | undefined;
    mockedGetMyProfile.mockReturnValueOnce(
      new Promise<ProfessionalProfileOwnResponse>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    const { result, unmount } = renderHook(() => useMyProfessionalProfile());
    expect(result.current.isFetching).toBe(true);

    unmount();

    expect(() => {
      resolveFetch?.(mockBaseProfile);
    }).not.toThrow();
  });

  it('descarta la respuesta de carga si el usuario cierra sesión antes de que resuelva', async () => {
    let resolveFetch!: (val: ProfessionalProfileOwnResponse) => void;
    mockedGetMyProfile.mockReturnValueOnce(
      new Promise<ProfessionalProfileOwnResponse>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    mockUser = {
      id: 50,
      fullName: 'Pro Uno',
      email: 'pro1@altoque.com',
      profilePhotoUrl: null,
      token: 'pro-token-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyProfessionalProfile());
    expect(result.current.isFetching).toBe(true);

    // Logout en vuelo
    mockUser = null;
    rerender();

    await act(async () => {
      resolveFetch(mockBaseProfile);
    });

    expect(result.current.profile).toBeNull();
    expect(result.current.isFetching).toBe(false);
  });

  it('descarta la respuesta de updateProfile si el usuario cierra sesión durante la mutación', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);

    mockUser = {
      id: 50,
      fullName: 'Pro Uno',
      email: 'pro1@altoque.com',
      profilePhotoUrl: null,
      token: 'pro-token-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let resolveUpdate!: (val: ProfessionalProfileOwnResponse) => void;
    mockedUpdateMyProfile.mockReturnValueOnce(
      new Promise<ProfessionalProfileOwnResponse>((resolve) => {
        resolveUpdate = resolve;
      }),
    );

    let updatePromise!: Promise<boolean>;
    act(() => {
      updatePromise = result.current.updateProfile({ full_name: 'Nuevo Nombre Pro' });
    });

    mockUser = null;
    rerender();

    let outcome = true;
    await act(async () => {
      resolveUpdate({ ...mockBaseProfile, fullName: 'Nuevo Nombre Pro' });
      outcome = await updatePromise;
    });

    expect(outcome).toBe(false);
    expect(result.current.profile).toBeNull();
    expect(mockUpdateSessionUser).not.toHaveBeenCalled();
  });

  it('descarta la respuesta de addCredential si el usuario cierra sesión durante el guardado', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);

    mockUser = {
      id: 50,
      fullName: 'Pro Uno',
      email: 'pro1@altoque.com',
      profilePhotoUrl: null,
      token: 'pro-token-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let resolveCred!: (dto: CredentialResponseDTO) => void;
    mockedCreateCredential.mockReturnValueOnce(
      new Promise<CredentialResponseDTO>((resolve) => {
        resolveCred = resolve;
      }),
    );

    let addPromise!: Promise<CredentialResponseDTO | null>;
    act(() => {
      addPromise = result.current.addCredential({
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Certificado Solar',
      });
    });

    mockUser = null;
    rerender();

    let credOutcome: CredentialResponseDTO | null = null;
    await act(async () => {
      resolveCred({
        id: 'cred-tardia',
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Certificado Solar',
        issuer: null,
        licenseNumber: null,
        year: null,
        status: 'PENDING',
        documentUrl: null,
      });
      credOutcome = await addPromise;
    });

    expect(credOutcome).toBeNull();
    expect(result.current.profile).toBeNull();
  });

  it('descarta la respuesta de uploadDocument si el usuario cierra sesión durante la subida', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);

    mockUser = {
      id: 50,
      fullName: 'Pro Uno',
      email: 'pro1@altoque.com',
      profilePhotoUrl: null,
      token: 'pro-token-1',
      authenticatedAt: 1000,
    };

    const { result, rerender } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    let resolveUpload!: (dto: CredentialResponseDTO) => void;
    mockedUploadCredentialDocument.mockReturnValueOnce(
      new Promise<CredentialResponseDTO>((resolve) => {
        resolveUpload = resolve;
      }),
    );

    let uploadPromise!: Promise<boolean>;
    act(() => {
      uploadPromise = result.current.uploadDocument(
        'cred-1',
        new File(['doc'], 'doc.pdf', { type: 'application/pdf' }),
      );
    });

    mockUser = null;
    rerender();

    let uploadOutcome = true;
    await act(async () => {
      resolveUpload({
        id: 'cred-1',
        type: 'OFFICIAL_LICENSE',
        title: 'Matrícula',
        issuer: 'ENARGAS',
        licenseNumber: '123',
        year: null,
        status: 'PENDING',
        documentUrl: '/doc.pdf',
      });
      uploadOutcome = await uploadPromise;
    });

    expect(uploadOutcome).toBe(false);
    expect(result.current.profile).toBeNull();
  });

  it('no provoca ciclos de consultas cuando updateProfile sincroniza la sesión', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockBaseProfile);

    mockUser = {
      id: 50,
      fullName: 'Mariano Rodríguez',
      email: 'mariano@altoque.com',
      profilePhotoUrl: null,
      token: 'pro-token-1',
      authenticatedAt: 1000,
    };

    mockUpdateSessionUser.mockImplementation(
      (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>) => {
        if (mockUser) {
          mockUser = { ...mockUser, ...updates };
        }
      },
    );

    const updatedProfile: ProfessionalProfileOwnResponse = {
      ...mockBaseProfile,
      fullName: 'Mariano R.',
      profileImageUrl: 'https://cdn.altoque.com/avatars/mariano-new.jpg',
    };
    mockedUpdateMyProfile.mockResolvedValueOnce(updatedProfile);

    const { result, rerender } = renderHook(() => useMyProfessionalProfile());
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.updateProfile({ full_name: 'Mariano R.' });
    });

    rerender();

    // Sigue llamado exactamente 1 vez (sin llamadas extras tras updateSessionUser)
    expect(mockedGetMyProfile).toHaveBeenCalledTimes(1);
    expect(mockUpdateSessionUser).toHaveBeenCalledWith({
      fullName: 'Mariano R.',
      professionalProfileImageUrl: 'https://cdn.altoque.com/avatars/mariano-new.jpg',
    });
  });
});

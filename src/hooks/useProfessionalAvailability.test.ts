import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useProfessionalAvailability } from './useProfessionalAvailability';
import { professionalService } from '../services/professionalService';
import type { ProfessionalProfileOwnResponse } from '../types/professional';

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getMyProfile: vi.fn(),
    updateMyProfile: vi.fn(),
  },
}));

const mockedGetMyProfile = vi.mocked(professionalService.getMyProfile);
const mockedUpdateMyProfile = vi.mocked(professionalService.updateMyProfile);

const mockProfileWithUrgent: ProfessionalProfileOwnResponse = {
  id: 'pro-1',
  fullName: 'Daniel Pérez',
  profileImageUrl: null,
  phone: '+541144556677',
  active: true,
  acceptsUrgent: true,
  trades: [],
  specialties: [],
  credentials: [],
  ratingSummary: { averageRating: 5, totalReviews: 1, hasReviews: true },
  recentReviews: [],
  portfolio: [],
};

const mockProfileWithoutUrgent: ProfessionalProfileOwnResponse = {
  ...mockProfileWithUrgent,
  acceptsUrgent: false,
};

describe('useProfessionalAvailability (US 21)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('carga el perfil inicial y establece isActive = false si no acepta trabajos urgentes', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfileWithoutUrgent);

    const { result } = renderHook(() => useProfessionalAvailability());

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isActive).toBe(false);
    expect(result.current.errorMessage).toBeNull();
  });

  it('carga el perfil inicial y establece isActive = true si acepta trabajos urgentes', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfileWithUrgent);

    const { result } = renderHook(() => useProfessionalAvailability());

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isActive).toBe(true);
  });

  it('se basa en acceptsUrgent y no en la disponibilidad operativa (active)', async () => {
    mockedGetMyProfile.mockResolvedValueOnce({
      ...mockProfileWithUrgent,
      active: false,
    });

    const { result } = renderHook(() => useProfessionalAvailability());

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.isActive).toBe(true);
  });

  it('activa la disponibilidad exitosamente al conmutar y despliega mensaje de confirmación', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfileWithoutUrgent);
    mockedUpdateMyProfile.mockResolvedValueOnce(mockProfileWithUrgent);

    const { result } = renderHook(() => useProfessionalAvailability());

    await act(async () => {
      await Promise.resolve();
    });

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.toggleAvailability(true);
    });

    expect(success).toBe(true);
    expect(mockedUpdateMyProfile).toHaveBeenCalledWith({ accepts_urgent: true });
    expect(result.current.isActive).toBe(true);
    expect(result.current.successMessage).toContain('te activaste para trabajos urgentes');
    expect(result.current.errorMessage).toBeNull();
  });

  it('desactiva la disponibilidad exitosamente y remueve mensaje de confirmación', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfileWithUrgent);
    mockedUpdateMyProfile.mockResolvedValueOnce(mockProfileWithoutUrgent);

    const { result } = renderHook(() => useProfessionalAvailability());

    await act(async () => {
      await Promise.resolve();
    });

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.toggleAvailability(false);
    });

    expect(success).toBe(true);
    expect(mockedUpdateMyProfile).toHaveBeenCalledWith({ accepts_urgent: false });
    expect(result.current.isActive).toBe(false);
    expect(result.current.successMessage).toBeNull();
  });

  it('ejecuta rollback de estado y expone mensaje de error ante fallo del servidor', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfileWithoutUrgent);
    mockedUpdateMyProfile.mockRejectedValueOnce(new Error('Fallo de conexión con el servidor.'));

    const { result } = renderHook(() => useProfessionalAvailability());

    await act(async () => {
      await Promise.resolve();
    });

    let success: boolean | undefined;
    await act(async () => {
      success = await result.current.toggleAvailability(true);
    });

    expect(success).toBe(false);
    expect(result.current.isActive).toBe(false);
    expect(result.current.errorMessage).toBe('Fallo de conexión con el servidor.');
    expect(result.current.successMessage).toBeNull();
  });

  it('permite cerrar el banner de confirmación con dismissSuccessBanner', async () => {
    mockedGetMyProfile.mockResolvedValueOnce(mockProfileWithoutUrgent);
    mockedUpdateMyProfile.mockResolvedValueOnce(mockProfileWithUrgent);

    const { result } = renderHook(() => useProfessionalAvailability());

    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      await result.current.toggleAvailability(true);
    });

    expect(result.current.successMessage).not.toBeNull();

    act(() => {
      result.current.dismissSuccessBanner();
    });

    expect(result.current.successMessage).toBeNull();
  });
});

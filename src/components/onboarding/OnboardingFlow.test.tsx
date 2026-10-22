import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OnboardingFlow } from './OnboardingFlow';
import { onboardingService } from '../../services/onboardingService';

const mocks = vi.hoisted(() => ({
  updateProfile: vi.fn(async () => true),
  uploadPhoto: vi.fn(async () => true),
  refetch: vi.fn(async () => undefined),
}));

vi.mock('../../hooks/useMyClientProfile', () => ({
  useMyClientProfile: () => ({
    profile: {
      clientId: 1,
      fullName: 'Ana Cliente',
      avatarUrl: null,
      phone: '+541155554444',
      approximateZone: null,
      memberSince: '2026-01-01T00:00:00Z',
      averageRating: 0,
      totalReviewsCount: 0,
      totalRequestsCount: 0,
      completedHiringsCount: 0,
      reviews: [],
    },
    isFetching: false,
    isSubmitting: false,
    errorMessage: null,
    successMessage: null,
    updateProfile: mocks.updateProfile,
    uploadPhoto: mocks.uploadPhoto,
    refetch: mocks.refetch,
    clearMessages: vi.fn(),
  }),
}));

vi.mock('../../hooks/useMyProfessionalProfile', () => ({
  useMyProfessionalProfile: () => ({
    profile: {
      id: 'prof-1',
      fullName: 'Mariano Profesional',
      profileImageUrl: '/uploads/foto-mariano.jpg',
      phone: null,
      active: true,
      coverageZone: null,
      trades: [{ id: 'trade-1', name: 'Electricidad', code: 'electricidad' }],
      specialties: [],
      credentials: [],
      ratingSummary: { averageRating: null, totalReviews: 0, hasReviews: false },
      recentReviews: [],
      portfolio: [],
    },
    isFetching: false,
    isSubmitting: false,
    errorMessage: null,
    successMessage: null,
    updateProfile: mocks.updateProfile,
    uploadPhoto: mocks.uploadPhoto,
    refetch: mocks.refetch,
    clearMessages: vi.fn(),
  }),
}));

vi.mock('../../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => ({
    trades: [{ code: 'electricidad', name: 'Electricidad' }],
    status: 'success',
    error: null,
    reload: vi.fn(),
  }),
}));

vi.mock('../../services/onboardingService', () => ({
  onboardingService: {
    completeOnboarding: vi.fn(),
  },
}));

const mockCompleteOnboarding = vi.mocked(onboardingService.completeOnboarding);

describe('OnboardingFlow', () => {
  beforeEach(() => {
    mocks.updateProfile.mockClear();
    mocks.uploadPhoto.mockClear();
    mocks.refetch.mockClear();
    mockCompleteOnboarding.mockReset();
    mockCompleteOnboarding.mockResolvedValue({ profileCompleted: true });
  });

  it('persiste los datos del cliente y finaliza contra el backend antes de cerrar', async () => {
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="CLIENT" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(mocks.updateProfile).toHaveBeenCalledWith({
        full_name: 'Ana Cliente',
        phone: '+541155554444',
      }),
    );
    expect(mocks.uploadPhoto).not.toHaveBeenCalled();
    expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('no reenvía los oficios ya registrados al confirmar la cobertura profesional', async () => {
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="PROFESSIONAL" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.type(screen.getByLabelText(/Zona de cobertura/), 'Palermo, CABA');
    await user.click(screen.getByRole('button', { name: /Finalizar onboarding/i }));

    await waitFor(() =>
      expect(mocks.updateProfile).toHaveBeenCalledWith({
        full_name: 'Mariano Profesional',
        phone: null,
        coverage_zone: 'Palermo, CABA',
      }),
    );
    expect(mocks.uploadPhoto).not.toHaveBeenCalled();
    expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });
});

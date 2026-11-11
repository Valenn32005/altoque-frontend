import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render as rtlRender, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { OnboardingFlow } from './OnboardingFlow';
import { onboardingService } from '../../services/onboardingService';

/** El paso de cuenta bancaria usa `Link`: el wizard siempre vive dentro de un router. */
function render(ui: ReactElement) {
  return rtlRender(<MemoryRouter>{ui}</MemoryRouter>);
}

const mocks = vi.hoisted(() => ({
  geolocation: {
    latitude: null as number | null,
    longitude: null as number | null,
    accuracy: null as number | null,
    isLoading: false,
    error: null as string | null,
    isSupported: true,
    requestLocation: vi.fn(),
    clearError: vi.fn(),
  },
  locationSync: {
    status: 'idle' as const,
    lastSyncedAt: null as number | null,
    sync: vi.fn(async () => true),
  },
}));

vi.mock('../../hooks/useGeolocation', () => ({
  useGeolocation: () => mocks.geolocation,
}));

vi.mock('../../hooks/useProfessionalLocationSync', () => ({
  PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS: 5 * 60 * 1000,
  useProfessionalLocationSync: () => mocks.locationSync,
}));

const flowMocks = vi.hoisted(() => ({
  updateProfile: vi.fn(async () => true),
  changeTrades: vi.fn(async () => true),
  uploadPhoto: vi.fn(async () => true),
  refetch: vi.fn(async () => undefined),
  /** Oficios del perfil profesional y del catálogo; cada test puede ampliarlos. */
  profileTrades: [{ id: 'trade-1', name: 'Electricidad', code: 'electricidad' }] as {
    id: string;
    name: string;
    code: string;
  }[],
  catalogTrades: [{ code: 'electricidad', name: 'Electricidad' }] as {
    code: string;
    name: string;
  }[],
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
    updateProfile: flowMocks.updateProfile,
    uploadPhoto: flowMocks.uploadPhoto,
    refetch: flowMocks.refetch,
    clearMessages: vi.fn(),
  }),
}));

vi.mock('../../hooks/useMyProfessionalProfile', () => ({
  useMyProfessionalProfile: () => ({
    profile: {
      id: 'prof-1',
      fullName: 'Mariano Profesional',
      profileImageUrl: '/uploads/foto-mariano.jpg',
      visitCost: 15000,
      phone: null,
      active: true,
      trades: flowMocks.profileTrades,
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
    updateProfile: flowMocks.updateProfile,
    changeTrades: flowMocks.changeTrades,
    uploadPhoto: flowMocks.uploadPhoto,
    refetch: flowMocks.refetch,
    clearMessages: vi.fn(),
  }),
}));

vi.mock('../../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => ({
    trades: flowMocks.catalogTrades,
    status: 'success',
    error: null,
    reload: vi.fn(),
  }),
}));

vi.mock('../../hooks/useProfessionalBankAccount', () => ({
  useProfessionalBankAccount: () => ({
    loadStatus: 'ready',
    loadError: null,
    account: {
      accountType: 'CBU',
      accountIdentifier: '0170099220000067894512',
      holderName: 'Mariano Profesional',
      holderCuit: '20-******45-3',
      isVerified: false,
      updatedAt: '2026-11-10T12:00:00Z',
    },
    saveStatus: 'idle',
    saveError: null,
    save: vi.fn(),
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
    flowMocks.updateProfile.mockClear();
    flowMocks.changeTrades.mockClear();
    flowMocks.changeTrades.mockResolvedValue(true);
    flowMocks.uploadPhoto.mockClear();
    flowMocks.refetch.mockClear();
    flowMocks.profileTrades = [{ id: 'trade-1', name: 'Electricidad', code: 'electricidad' }];
    flowMocks.catalogTrades = [{ code: 'electricidad', name: 'Electricidad' }];
    mockCompleteOnboarding.mockReset();
    mockCompleteOnboarding.mockResolvedValue({ profileCompleted: true });
    mocks.geolocation.isLoading = false;
    mocks.geolocation.error = null;
    mocks.geolocation.isSupported = true;
    mocks.geolocation.requestLocation.mockReset();
    mocks.geolocation.requestLocation.mockResolvedValue({
      latitude: -34.6037,
      longitude: -58.3816,
      accuracy: 10,
    });
  });

  it('persiste los datos del cliente y finaliza contra el backend antes de cerrar', async () => {
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="CLIENT" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(flowMocks.updateProfile).toHaveBeenCalledWith({
        full_name: 'Ana Cliente',
        phone: '+541155554444',
      }),
    );
    expect(flowMocks.uploadPhoto).not.toHaveBeenCalled();
    expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('no reenvía los oficios ya registrados al confirmar el paso del profesional', async () => {
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="PROFESSIONAL" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    // Paso 5: zona de cobertura sin activar → el PATCH no lleva cobertura.
    expect(
      screen.getByRole('heading', { name: 'Zona de cobertura' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(flowMocks.updateProfile).toHaveBeenCalledWith({
        full_name: 'Mariano Profesional',
        phone: null,
        visit_cost: 15000,
      }),
    );
    expect(flowMocks.uploadPhoto).not.toHaveBeenCalled();
    expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('al cambiar los oficios los guarda con la declaración jurada firmada, antes del resto del perfil', async () => {
    flowMocks.catalogTrades = [
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ];
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="PROFESSIONAL" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    await user.click(screen.getByRole('checkbox', { name: /Acepto la declaración jurada/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(flowMocks.changeTrades).toHaveBeenCalledWith(['electricidad', 'plomeria'], true),
    );
    // El PATCH del perfil ya no lleva los oficios: solo se cambian con la declaración.
    expect(flowMocks.updateProfile).toHaveBeenCalledWith({
      full_name: 'Mariano Profesional',
      phone: null,
      visit_cost: 15000,
    });
    expect(flowMocks.changeTrades.mock.invocationCallOrder[0]).toBeLessThan(
      flowMocks.updateProfile.mock.invocationCallOrder[0],
    );
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('si falla el guardado de los oficios no continúa ni completa el onboarding', async () => {
    flowMocks.catalogTrades = [
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ];
    flowMocks.changeTrades.mockResolvedValue(false);
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="PROFESSIONAL" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    await user.click(screen.getByRole('checkbox', { name: /Acepto la declaración jurada/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => expect(flowMocks.changeTrades).toHaveBeenCalledTimes(1));
    expect(flowMocks.updateProfile).not.toHaveBeenCalled();
    expect(mockCompleteOnboarding).not.toHaveBeenCalled();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it('persiste la zona de cobertura capturada con el toggle en el PATCH del perfil', async () => {
    const user = userEvent.setup();
    const onFinished = vi.fn();
    render(<OnboardingFlow role="PROFESSIONAL" onFinished={onFinished} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    await user.click(screen.getByLabelText(/Zona de cobertura activa/i));
    expect(mocks.geolocation.requestLocation).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Radio de cobertura (km)')).toHaveValue('10');

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(flowMocks.updateProfile).toHaveBeenCalledWith({
        full_name: 'Mariano Profesional',
        phone: null,
        visit_cost: 15000,
        coverage_latitude: -34.6037,
        coverage_longitude: -58.3816,
        coverage_radius_km: 10,
      }),
    );
    expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('muestra seleccionados todos los oficios elegidos en el registro, no solo el primero', async () => {
    flowMocks.catalogTrades = [
      { code: 'plomeria', name: 'Plomería' },
      { code: 'pintura', name: 'Pintura' },
      { code: 'gas', name: 'Gas' },
      { code: 'electricidad', name: 'Electricidad' },
    ];
    flowMocks.profileTrades = [
      { id: 't1', name: 'Plomería', code: 'plomeria' },
      { id: 't2', name: 'Pintura', code: 'pintura' },
      { id: 't3', name: 'Gas', code: 'gas' },
    ];
    const user = userEvent.setup();
    render(<OnboardingFlow role="PROFESSIONAL" onFinished={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    expect(screen.getByRole('heading', { name: 'Confirmá tus oficios' })).toBeInTheDocument();
    expect(screen.getByText(/\(3 seleccionados\)/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Plomería' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Pintura' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Gas' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Electricidad' })).not.toBeChecked();
  });
});

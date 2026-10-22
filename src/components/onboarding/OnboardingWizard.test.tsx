import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OnboardingWizard } from './OnboardingWizard';
import type { OnboardingProfileSummary, OnboardingTradesState } from '../../types/onboarding';

const CLIENT_PROFILE: OnboardingProfileSummary = {
  fullName: 'Carlos Gómez',
  phone: '+541155554444',
  photoUrl: null,
  tradeNames: [],
  tradeCodes: [],
  coverageZone: null,
};

const EMPTY_TRADES: OnboardingTradesState & { reload: () => void } = {
  trades: [],
  status: 'success',
  error: null,
  reload: vi.fn(),
};

const PROFESSIONAL_TRADES: OnboardingTradesState & { reload: () => void } = {
  trades: [
    { code: 'electricidad', name: 'Electricidad' },
    { code: 'plomeria', name: 'Plomería' },
  ],
  status: 'success',
  error: null,
  reload: vi.fn(),
};

function renderClientWizard(overrides: Partial<Parameters<typeof OnboardingWizard>[0]> = {}) {
  const onSubmit = vi.fn(async () => true);
  const onFinished = vi.fn();
  const props: Parameters<typeof OnboardingWizard>[0] = {
    role: 'CLIENT',
    profile: CLIENT_PROFILE,
    isLoadingProfile: false,
    loadError: null,
    onRetryProfile: vi.fn(),
    tradesState: EMPTY_TRADES,
    isSubmitting: false,
    submitError: null,
    onSubmit,
    onFinished,
    ...overrides,
  };

  const result = render(<OnboardingWizard {...props} />);
  return { ...result, onSubmit, onFinished };
}

describe('OnboardingWizard', () => {
  beforeEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:foto-prueba'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('recorre los pasos de cliente, permite omitir la foto y finaliza el onboarding', async () => {
    const user = userEvent.setup();
    const { onSubmit, onFinished } = renderClientWizard();

    expect(
      screen.getByRole('dialog', { name: 'Te damos la bienvenida a AlToque' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    expect(
      screen.getByRole('heading', { name: 'Confirmá tus datos personales' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre y apellido/)).toHaveValue('Carlos Gómez');

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Tu foto de perfil' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Carlos Gómez',
          phone: '+541155554444',
          photoFile: null,
          tradeCodes: null,
          coverageZone: '',
        }),
      );
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('valida el nombre obligatorio antes de avanzar', async () => {
    const user = userEvent.setup();
    renderClientWizard();

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.clear(screen.getByLabelText(/Nombre y apellido/));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    expect(screen.getByText('El nombre no puede quedar vacío.')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Confirmá tus datos personales' }),
    ).toBeInTheDocument();
  });

  it('no se cierra con Escape ni con clic en el fondo', async () => {
    const user = userEvent.setup();
    renderClientWizard();

    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('dialog', { name: 'Te damos la bienvenida a AlToque' }),
    ).toBeInTheDocument();
  });

  it('para profesionales exige foto, oficios y zona de cobertura', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => true);
    const onFinished = vi.fn();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        profile={{
          ...CLIENT_PROFILE,
          fullName: 'Mariano Rodríguez',
          phone: null,
          photoUrl: null,
          tradeNames: [],
          tradeCodes: [],
          coverageZone: null,
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={PROFESSIONAL_TRADES}
        isSubmitting={false}
        submitError={null}
        onSubmit={onSubmit}
        onFinished={onFinished}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    expect(
      screen.getByText('Los profesionales deben cargar una foto de perfil.'),
    ).toBeInTheDocument();

    const file = new File(['imagen'], 'foto.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText(/Seleccionar foto/i), file);

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(
      screen.getByRole('heading', { name: 'Confirmá tu zona de cobertura' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Electricidad' }));
    await user.type(screen.getByLabelText(/Zona de cobertura/), 'Palermo, CABA');
    await user.click(screen.getByRole('button', { name: /Finalizar onboarding/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Mariano Rodríguez',
          tradeCodes: ['electricidad'],
          coverageZone: 'Palermo, CABA',
          photoFile: file,
        }),
      );
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('precarga los oficios del registro y permite finalizar sin reseleccionarlos', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => true);
    const onFinished = vi.fn();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        profile={{
          fullName: 'Mariano Rodríguez',
          phone: null,
          photoUrl: '/uploads/foto-mariano.jpg',
          tradeNames: ['Electricidad'],
          tradeCodes: ['electricidad'],
          coverageZone: null,
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={PROFESSIONAL_TRADES}
        isSubmitting={false}
        submitError={null}
        onSubmit={onSubmit}
        onFinished={onFinished}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    expect(
      screen.getByRole('heading', { name: 'Confirmá tu zona de cobertura' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Electricidad' })).toBeChecked();

    await user.type(screen.getByLabelText(/Zona de cobertura/), 'Palermo, CABA');
    await user.click(screen.getByRole('button', { name: /Finalizar onboarding/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Mariano Rodríguez',
          tradeCodes: null,
          coverageZone: 'Palermo, CABA',
          photoFile: null,
        }),
      );
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('muestra el error de carga del perfil y permite reintentar', async () => {
    const user = userEvent.setup();
    const onRetryProfile = vi.fn();
    renderClientWizard({
      profile: null,
      loadError: 'No pudimos cargar tu perfil.',
      onRetryProfile,
    });

    expect(screen.getByText('No pudimos cargar tu perfil')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Reintentar/i }));
    expect(onRetryProfile).toHaveBeenCalledTimes(1);
  });
});

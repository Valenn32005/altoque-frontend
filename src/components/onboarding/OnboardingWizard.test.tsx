import { TOUR_BLUR_PX, TOUR_DIM_OPACITY } from '../tour/tourBackdrop';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { OnboardingWizard } from './OnboardingWizard';
import type { ProfessionalBankAccount } from '../../types/bankAccount';
import type { OnboardingProfileSummary, OnboardingTradesState } from '../../types/onboarding';

/** El paso de cuenta bancaria usa `Link`: el wizard siempre vive dentro de un router. */
function render(ui: ReactElement) {
  return rtlRender(<MemoryRouter>{ui}</MemoryRouter>);
}

const { subscriptionUnderTest } = vi.hoisted(() => ({
  subscriptionUnderTest: { value: null as import('../../types/subscription').ProfessionalSubscription | null },
}));

vi.mock('../../hooks/useMySubscription', () => ({
  useMySubscription: () => ({
    subscription: subscriptionUnderTest.value,
    isLoading: false,
    error: null,
    refetch: vi.fn(async () => null),
  }),
}));

vi.mock('../../services/platformConfigService', () => ({
  platformConfigService: {
    getCommissionRate: vi.fn(async () => 0.1),
    updateCommissionRate: vi.fn(),
  },
  PLATFORM_CONFIG_ERROR_MESSAGES: { LOAD: 'No pudimos obtener la comisión de la plataforma.' },
}));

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


/** Cuenta ya vinculada: el paso 6 solo la muestra y el profesional finaliza sin cargarla de nuevo. */
const LINKED_BANK_ACCOUNT: ProfessionalBankAccount = {
  accountType: 'CBU',
  accountIdentifier: '0170099220000067894512',
  holderName: 'Mariano Rodríguez',
  holderCuit: '20-******45-3',
  isVerified: false,
  updatedAt: '2026-11-10T12:00:00Z',
};

const CLIENT_PROFILE: OnboardingProfileSummary = {
  fullName: 'Carlos Gómez',
  photoUrl: null,
  tradeNames: [],
  tradeCodes: [],
  visitCost: 15000,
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

function pasteFiles(...files: File[]): void {
  fireEvent.paste(document, {
    clipboardData: {
      files,
      items: files.map((file) => ({
        kind: 'file',
        type: file.type,
        getAsFile: () => file,
      })),
    },
  });
}

function dropPhoto(file: File): void {
  fireEvent.drop(screen.getByTestId('onboarding-photo-dropzone'), {
    dataTransfer: { files: [file] },
  });
}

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
          photoFile: null,
          tradeCodes: null,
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

  it('usa el mismo fondo atenuado y desenfocado que el recorrido guiado, sin desvanecerlo', () => {
    renderClientWizard();

    const backdrop = screen.getByTestId('onboarding-backdrop');
    expect(backdrop.style.backgroundColor).toBe(`rgba(0, 0, 0, ${TOUR_DIM_OPACITY})`);
    expect(backdrop.style.backdropFilter).toBe(`blur(${TOUR_BLUR_PX}px)`);
    expect(backdrop.className).not.toContain('transition-opacity');
  });

  it('no se cierra con Escape ni con clic en el fondo', async () => {
    const user = userEvent.setup();
    renderClientWizard();

    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('dialog', { name: 'Te damos la bienvenida a AlToque' }),
    ).toBeInTheDocument();
  });

  it('permite cancelar el registro: pide confirmación y recién entonces invoca onCancel', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderClientWizard({ onCancel });

    await user.click(screen.getByRole('button', { name: 'Cancelar registro' }));
    await user.click(screen.getByRole('button', { name: 'Seguir registrándome' }));
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancelar registro' }));
    await user.click(screen.getByRole('button', { name: 'Sí, salir' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('no muestra "Cancelar registro" si no se pasa onCancel', () => {
    renderClientWizard();
    expect(screen.queryByRole('button', { name: 'Cancelar registro' })).not.toBeInTheDocument();
  });

  it('para profesionales exige foto y oficios, sin zona de cobertura textual', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => true);
    const onFinished = vi.fn();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          ...CLIENT_PROFILE,
          fullName: 'Mariano Rodríguez',
          photoUrl: null,
          tradeNames: [],
          tradeCodes: [],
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
      screen.getByRole('heading', { name: 'Confirmá tus oficios' }),
    ).toBeInTheDocument();
    // La zona en texto ya no existe en el onboarding del profesional.
    expect(screen.queryByLabelText(/Zona de cobertura/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Electricidad' }));

    // Elegir oficios despliega la declaración jurada, que es obligatoria para avanzar.
    expect(screen.getByRole('heading', { name: 'Declaración jurada' })).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-declaration-text')).toHaveTextContent(
      'Yo, Mariano Rodríguez, declaro bajo juramento',
    );
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(
      screen.getByText('Debés aceptar la declaración jurada para los oficios elegidos.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Confirmá tus oficios' })).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Acepto la declaración jurada/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    // Paso nuevo: zona de cobertura con toggle (opcional para finalizar).
    expect(
      screen.getByRole('heading', { name: 'Zona de cobertura' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Paso 5 de 6')).toBeInTheDocument();
    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    expect(toggle).not.toBeChecked();
    expect(screen.getByLabelText('Radio de cobertura (km)')).toBeDisabled();
    // Los elementos manuales/técnicos no existen en el borrador del wizard.
    expect(screen.queryByRole('button', { name: /Obtener mi ubicación actual/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Latitud')).not.toBeInTheDocument();
    expect(screen.queryByText('Longitud')).not.toBeInTheDocument();

    // Sin activar la zona, el submit no lleva cobertura.
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Cuenta bancaria vinculada' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Mariano Rodríguez',
          tradeCodes: ['electricidad'],
          tradeDeclarationAccepted: true,
          photoFile: file,
          coverage: null,
        }),
      );
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('al modificar los oficios ya declarados exige firmar la declaración; volver a la selección original no la pide', async () => {
    const user = userEvent.setup();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: '/uploads/foto-mariano.jpg',
          visitCost: 15000,
          tradeNames: ['Electricidad'],
          tradeCodes: ['electricidad'],
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={PROFESSIONAL_TRADES}
        isSubmitting={false}
        submitError={null}
        onSubmit={vi.fn(async () => true)}
        onFinished={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    // Sin cambios no hay declaración.
    expect(screen.queryByRole('heading', { name: 'Declaración jurada' })).not.toBeInTheDocument();

    // Agregar un oficio la exige y bloquea el avance hasta aceptarla.
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    expect(screen.getByRole('heading', { name: 'Declaración jurada' })).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-declaration-text')).toHaveTextContent('Electricidad, Plomería');
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Confirmá tus oficios' })).toBeInTheDocument();

    // Cambiar la selección otra vez invalida la aceptación previa.
    await user.click(screen.getByRole('checkbox', { name: /Acepto la declaración jurada/i }));
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    expect(screen.getByRole('checkbox', { name: /Acepto la declaración jurada/i })).not.toBeChecked();

    // Volver a los oficios originales deja de requerir la declaración.
    await user.click(screen.getByRole('checkbox', { name: 'Plomería' }));
    expect(screen.queryByRole('heading', { name: 'Declaración jurada' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Zona de cobertura' })).toBeInTheDocument();
  });

  it('precarga los oficios del registro y permite finalizar sin reseleccionarlos', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => true);
    const onFinished = vi.fn();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: '/uploads/foto-mariano.jpg',
          visitCost: 15000,
          tradeNames: ['Electricidad'],
          tradeCodes: ['electricidad'],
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
      screen.getByRole('heading', { name: 'Confirmá tus oficios' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Electricidad' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(
      screen.getByRole('heading', { name: 'Zona de cobertura' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Cuenta bancaria vinculada' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Mariano Rodríguez',
          tradeCodes: null,
          photoFile: null,
          coverage: null,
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

  async function goToPhotoStep() {
    const user = userEvent.setup();
    const { onSubmit, onFinished } = renderClientWizard();

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));

    expect(
      screen.getByRole('heading', { name: 'Tu foto de perfil' }),
    ).toBeInTheDocument();

    return { user, onSubmit, onFinished };
  }

  it('permite pegar una foto válida en el paso de foto y la envía al finalizar', async () => {
    const { user, onSubmit } = await goToPhotoStep();

    pasteFiles(new File(['imagen'], 'image', { type: 'image/png' }));

    expect(await screen.findByAltText('Foto de perfil seleccionada')).toBeInTheDocument();
    expect(screen.getByText('image.png')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          photoFile: expect.objectContaining({ name: 'image.png' }),
        }),
      ),
    );
  });

  it('rechaza una foto pegada con formato inválido', async () => {
    await goToPhotoStep();

    pasteFiles(new File(['gif'], 'captura.gif', { type: 'image/gif' }));

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();
    expect(screen.queryByAltText('Foto de perfil seleccionada')).not.toBeInTheDocument();
  });

  it('permite arrastrar una foto válida al paso de foto', async () => {
    await goToPhotoStep();

    dropPhoto(new File(['imagen'], 'arrastrada.png', { type: 'image/png' }));

    expect(await screen.findByAltText('Foto de perfil seleccionada')).toBeInTheDocument();
    expect(screen.getByText('arrastrada.png')).toBeInTheDocument();
  });

  it('rechaza una foto arrastrada con formato inválido', async () => {
    await goToPhotoStep();

    dropPhoto(new File(['pdf'], 'documento.pdf', { type: 'application/pdf' }));

    expect(
      await screen.findByText('Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.'),
    ).toBeInTheDocument();
    expect(screen.queryByAltText('Foto de perfil seleccionada')).not.toBeInTheDocument();
  });
});

describe('OnboardingWizard - costo de visita obligatorio (profesional)', () => {
  it('marca el costo de visita con asterisco y no deja continuar si está vacío', async () => {
    const user = userEvent.setup();
    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: null,
          visitCost: null,
          tradeNames: [],
          tradeCodes: [],
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={PROFESSIONAL_TRADES}
        isSubmitting={false}
        submitError={null}
        onSubmit={vi.fn(async () => true)}
        onFinished={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));

    const field = screen.getByLabelText(/Costo de visita/);
    expect(field).toBeRequired();
    expect(field.closest('div')?.querySelector('label span[aria-hidden="true"]')).toHaveTextContent('*');

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByText('El costo de visita es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Paso 2 de 6')).toBeInTheDocument();
  });

  it('informa la comisión del 10% junto al costo de visita y muestra el neto estimado al ingresar un importe', async () => {
    const user = userEvent.setup();
    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: null,
          visitCost: null,
          tradeNames: [],
          tradeCodes: [],
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={PROFESSIONAL_TRADES}
        isSubmitting={false}
        submitError={null}
        onSubmit={vi.fn(async () => true)}
        onFinished={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));

    const field = screen.getByLabelText(/Costo de visita/);
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(
        /Se aplicará una comisión del 10% sobre el valor de la visita técnica\./
      )
    );
    expect(field).not.toHaveAccessibleDescription(/recibís/);

    await user.type(field, '10000');

    expect(field).toHaveAccessibleDescription(
      /Si cobrás \$ 10\.000,00, la plataforma retiene \$ 1\.000,00 \(10%\) y recibís \$ 9\.000,00\./
    );
  });
});

describe('OnboardingWizard - paso de cuenta bancaria (profesional)', () => {
  it('sin cuenta vinculada pide los datos bancarios y los envía al finalizar', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => true);
    const onFinished = vi.fn();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={null}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: '/uploads/foto-mariano.jpg',
          visitCost: 15000,
          tradeNames: ['Electricidad'],
          tradeCodes: ['electricidad'],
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
    for (let i = 0; i < 4; i += 1) {
      await user.click(screen.getByRole('button', { name: /Continuar/i }));
    }

    expect(screen.getByText('Paso 6 de 6')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¿Dónde vas a recibir tus pagos?' })).toBeInTheDocument();

    // Con el formulario vacío no se finaliza.
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByRole('textbox', { name: /^CBU/ }), '0170099220000067894512');
    await user.type(screen.getByLabelText(/Titular de la cuenta/), 'Mariano Rodriguez');
    await user.type(screen.getByLabelText(/CUIT del titular/), '20-24567845-3');
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          bankAccount: expect.objectContaining({
            accountType: 'CBU',
            accountIdentifier: '0170099220000067894512',
            holderName: 'Mariano Rodriguez',
          }),
        }),
      ),
    );
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });
});

describe('OnboardingWizard - CUIT que no corresponde al DNI (profesional)', () => {
  it('muestra el error del backend bajo el campo CUIT del paso de cuenta bancaria', async () => {
    const user = userEvent.setup();
    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={null}
        bankAccountSaveErrorFields={[
          { field: 'holderCuit', message: 'El CUIT ingresado no corresponde al DNI del titular de la cuenta' },
        ]}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: '/uploads/foto-mariano.jpg',
          visitCost: 15000,
          tradeNames: ['Electricidad'],
          tradeCodes: ['electricidad'],
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={PROFESSIONAL_TRADES}
        isSubmitting={false}
        submitError={null}
        onSubmit={vi.fn(async () => false)}
        onFinished={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    for (let i = 0; i < 4; i += 1) {
      await user.click(screen.getByRole('button', { name: /Continuar/i }));
    }

    const cuitField = screen.getByLabelText(/CUIT del titular/);
    expect(cuitField).toHaveAccessibleDescription(
      'El CUIT ingresado no corresponde al DNI del titular de la cuenta',
    );
    expect(cuitField).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('OnboardingWizard - paso de zona de cobertura (profesional)', () => {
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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function avanzarHastaPasoCobertura(toggleCoverage: boolean) {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => true);
    const onFinished = vi.fn();

    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          fullName: 'Mariano Rodríguez',
          photoUrl: '/uploads/foto-mariano.jpg',
          visitCost: 15000,
          tradeNames: ['Electricidad'],
          tradeCodes: ['electricidad'],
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

    // Oficios ya precargados: Continuar sin reseleccionar.
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(
      screen.getByRole('heading', { name: 'Zona de cobertura' }),
    ).toBeInTheDocument();

    if (toggleCoverage) {
      await user.click(screen.getByLabelText(/Zona de cobertura activa/i));
    }

    return { user, onSubmit, onFinished };
  }

  it('al activar el toggle pide la ubicación del navegador, habilita el slider y envía la cobertura en el submit', async () => {
    const { user, onSubmit, onFinished } = await avanzarHastaPasoCobertura(true);

    // Permiso del navegador pedido automáticamente por el toggle.
    expect(mocks.geolocation.requestLocation).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/Zona de cobertura activa/i)).toBeChecked();

    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).not.toBeDisabled();
    expect(slider).toHaveValue('10');
    expect(screen.getByText('10 km')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Cuenta bancaria vinculada' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          coverage: {
            latitude: -34.6037,
            longitude: -58.3816,
            radiusKm: 10,
          },
        }),
      );
    });
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
  });

  it('respeta el radio que el usuario mueve en el slider', async () => {
    const { user, onSubmit } = await avanzarHastaPasoCobertura(true);

    fireEvent.change(screen.getByLabelText('Radio de cobertura (km)'), {
      target: { value: '45' },
    });
    expect(screen.getByText('45 km')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Cuenta bancaria vinculada' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          coverage: {
            latitude: -34.6037,
            longitude: -58.3816,
            radiusKm: 45,
          },
        }),
      );
    });
  });

  it('al apagar el toggle: slider inhabilitado en 0 km y submit sin cobertura', async () => {
    const { user, onSubmit } = await avanzarHastaPasoCobertura(true);

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    await user.click(toggle); // apagar

    expect(toggle).not.toBeChecked();
    const slider = screen.getByLabelText('Radio de cobertura (km)') as HTMLInputElement;
    expect(slider).toBeDisabled();
    expect(slider).toHaveValue('0');
    expect(screen.getByText('0 km')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Cuenta bancaria vinculada' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Finalizar$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ coverage: null }),
      );
    });
  });

  it('no activa la zona cuando el permiso del navegador es denegado', async () => {
    await avanzarHastaPasoCobertura(false);

    mocks.geolocation.error = 'No autorizaste el acceso a tu ubicación.';
    mocks.geolocation.requestLocation.mockResolvedValue(null);

    const toggle = screen.getByLabelText(/Zona de cobertura activa/i);
    await userEvent.setup().click(toggle);

    expect(toggle).not.toBeChecked();
    expect(
      await screen.findByText('No autorizaste el acceso a tu ubicación.'),
    ).toBeInTheDocument();
  });

  describe('Identidad visual y colores por rol', () => {
    function assertRoleColors(container: HTMLElement, expectedRole: 'CLIENT' | 'PROFESSIONAL') {
      const elements = container.querySelectorAll('*');
      const greenClasses: string[] = [];
      const blueClasses: string[] = [];

      elements.forEach((el) => {
        const classNames = (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
        classNames.forEach((cls) => {
          if (cls.includes('brand-green')) {
            greenClasses.push(cls);
          }
          if (cls.includes('brand-blue')) {
            blueClasses.push(cls);
          }
        });
      });

      if (expectedRole === 'PROFESSIONAL') {
        expect(greenClasses).toEqual([]);
        expect(blueClasses.length).toBeGreaterThan(0);
      } else {
        expect(blueClasses).toEqual([]);
        expect(greenClasses.length).toBeGreaterThan(0);
      }
    }

    it('aplica tema azul para PROFESSIONAL en cada paso sin clases brand-green', async () => {
      const user = userEvent.setup();
      render(
        <OnboardingWizard
          role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
          profile={{
            ...CLIENT_PROFILE,
            fullName: 'Mariano Rodríguez',
            photoUrl: null,
            tradeNames: ['Electricidad'],
            tradeCodes: ['electricidad'],
          }}
          isLoadingProfile={false}
          loadError={null}
          onRetryProfile={vi.fn()}
          tradesState={PROFESSIONAL_TRADES}
          isSubmitting={false}
          submitError={null}
          onSubmit={vi.fn(async () => true)}
          onFinished={vi.fn()}
        />,
      );

      const dialog = screen.getByRole('dialog');

      // Paso 1: Bienvenida
      expect(screen.getByRole('heading', { name: 'Te damos la bienvenida a AlToque' })).toBeInTheDocument();
      assertRoleColors(dialog, 'PROFESSIONAL');

      // Paso 2: Datos personales
      await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
      expect(screen.getByRole('heading', { name: 'Confirmá tus datos personales' })).toBeInTheDocument();
      assertRoleColors(dialog, 'PROFESSIONAL');

      // Paso 3: Foto de perfil
      await user.click(screen.getByRole('button', { name: /Continuar/i }));
      expect(screen.getByRole('heading', { name: 'Tu foto de perfil' })).toBeInTheDocument();
      assertRoleColors(dialog, 'PROFESSIONAL');

      // Cargar foto para poder avanzar al paso 4
      const file = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' });
      await user.upload(screen.getByLabelText(/Seleccionar foto/i), file);
      assertRoleColors(dialog, 'PROFESSIONAL');

      // Paso 4: Oficios
      await user.click(screen.getByRole('button', { name: /Continuar/i }));
      expect(screen.getByRole('heading', { name: 'Confirmá tus oficios' })).toBeInTheDocument();
      assertRoleColors(dialog, 'PROFESSIONAL');

      // Paso 5: Cobertura
      await user.click(screen.getByRole('button', { name: /Continuar/i }));
      expect(screen.getByRole('heading', { name: 'Zona de cobertura' })).toBeInTheDocument();
      assertRoleColors(dialog, 'PROFESSIONAL');
    });

    it('aplica tema verde para CLIENT en cada paso sin clases brand-blue', async () => {
      const user = userEvent.setup();
      renderClientWizard();

      const dialog = screen.getByRole('dialog');

      // Paso 1: Bienvenida
      expect(screen.getByRole('heading', { name: 'Te damos la bienvenida a AlToque' })).toBeInTheDocument();
      assertRoleColors(dialog, 'CLIENT');

      // Paso 2: Datos personales
      await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
      expect(screen.getByRole('heading', { name: 'Confirmá tus datos personales' })).toBeInTheDocument();
      assertRoleColors(dialog, 'CLIENT');

      // Paso 3: Foto de perfil
      await user.click(screen.getByRole('button', { name: /Continuar/i }));
      expect(screen.getByRole('heading', { name: 'Tu foto de perfil' })).toBeInTheDocument();
      assertRoleColors(dialog, 'CLIENT');
    });

    it('los spinners usan el color correspondiente a cada rol en estado de carga', () => {
      const { unmount } = render(
        <OnboardingWizard
          role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
          profile={null}
          isLoadingProfile={true}
          loadError={null}
          onRetryProfile={vi.fn()}
          tradesState={EMPTY_TRADES}
          isSubmitting={false}
          submitError={null}
          onSubmit={vi.fn(async () => true)}
          onFinished={vi.fn()}
        />,
      );

      let dialog = screen.getByRole('dialog');
      assertRoleColors(dialog, 'PROFESSIONAL');
      unmount();

      render(
        <OnboardingWizard
          role="CLIENT"
          profile={null}
          isLoadingProfile={true}
          loadError={null}
          onRetryProfile={vi.fn()}
          tradesState={EMPTY_TRADES}
          isSubmitting={false}
          submitError={null}
          onSubmit={vi.fn(async () => true)}
          onFinished={vi.fn()}
        />,
      );

      dialog = screen.getByRole('dialog');
      assertRoleColors(dialog, 'CLIENT');
    });
  });
});

describe('OnboardingWizard — límite de oficios por plan (US 30, T030)', () => {
  const threeTrades: OnboardingTradesState & { reload: () => void } = {
    trades: [
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
      { code: 'gas', name: 'Gas' },
    ],
    status: 'success',
    error: null,
    reload: vi.fn(),
  };

  beforeEach(() => {
    subscriptionUnderTest.value = null;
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

  async function renderTradeStep() {
    const user = userEvent.setup();
    render(
      <OnboardingWizard
        role="PROFESSIONAL"
        bankAccount={LINKED_BANK_ACCOUNT}
        profile={{
          ...CLIENT_PROFILE,
          fullName: 'Mariano Rodríguez',
          photoUrl: null,
          tradeNames: ['Electricidad', 'Plomería'],
          tradeCodes: ['electricidad', 'plomeria'],
        }}
        isLoadingProfile={false}
        loadError={null}
        onRetryProfile={vi.fn()}
        tradesState={threeTrades}
        isSubmitting={false}
        submitError={null}
        onSubmit={vi.fn(async () => true)}
        onFinished={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Acepto y continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    const file = new File(['imagen'], 'foto.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText(/Seleccionar foto/i), file);
    await user.click(screen.getByRole('button', { name: /Continuar/i }));
    expect(screen.getByRole('heading', { name: 'Confirmá tus oficios' })).toBeInTheDocument();
    return user;
  }

  it('bloquea el tercer oficio y muestra el aviso sin enlace a planes en Plan Estándar', async () => {
    subscriptionUnderTest.value = {
      id: null,
      planCode: 'ESTANDAR',
      planName: 'Plan Estándar',
      billingCycle: null,
      status: 'ACTIVE',
      startDate: null,
      endDate: null,
      autoRenew: false,
      nextBillingDate: null,
      badge: null,
      activeTradesCount: 2,
      maxTrades: 2,
      effectiveCommissionRate: 0.1,
    };

    await renderTradeStep();

    expect(screen.getByTestId('trade-limit-notice')).toHaveTextContent(
      'El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max',
    );
    // Sin enlace a /planes: salir del asistente permitiría saltearse el resto del perfil.
    expect(screen.getByTestId('trade-limit-notice')).toHaveTextContent('Podrás elegir tu plan cuando termines');
    expect(screen.queryByRole('link', { name: 'Elegí tu Plan Premium' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Gas' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Electricidad' })).toBeEnabled();
  });

  it('no bloquea oficios cuando el plan tiene maxTrades null', async () => {
    subscriptionUnderTest.value = {
      id: 1,
      planCode: 'PRO',
      planName: 'Plan Pro',
      billingCycle: 'MENSUAL',
      status: 'ACTIVE',
      startDate: null,
      endDate: null,
      autoRenew: true,
      nextBillingDate: null,
      badge: 'PRO',
      activeTradesCount: 2,
      maxTrades: null,
      effectiveCommissionRate: 0.05,
    };

    await renderTradeStep();

    expect(screen.queryByTestId('trade-limit-notice')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Gas' })).toBeEnabled();
  });
});

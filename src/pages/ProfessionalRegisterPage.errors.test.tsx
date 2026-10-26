import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthErrorCode, Trade } from '../types/auth';
import type { TradesCatalogState } from '../types/professionalRegistration';
import { authService, AuthApiError } from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import { ProfessionalRegisterPage } from './ProfessionalRegisterPage';

const catalogMock = vi.hoisted(() => ({
  state: {
    status: 'success' as TradesCatalogState['status'],
    trades: [
      { code: 'electricidad', name: 'Electricidad' },
      { code: 'plomeria', name: 'Plomería' },
    ] as Trade[],
    error: null as string | null,
  },
  reload: vi.fn(),
}));

const googleMock = vi.hoisted(() => ({
  token: 'google-id-token',
  identity: { full_name: 'Martín Gómez', email: 'martin@example.com' },
}));

vi.mock('../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => ({ ...catalogMock.state, reload: catalogMock.reload }),
}));

vi.mock('../services/apiClient', () => ({
  default: {},
  setAuthToken: vi.fn(),
}));

const { mockEstablishSession } = vi.hoisted(() => ({ mockEstablishSession: vi.fn() }));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ establishSession: mockEstablishSession }),
}));

vi.mock('../components/auth/professional/GoogleRegisterButton', () => ({
  GoogleRegisterButton: ({
    onIdentity,
    onStatusChange,
  }: {
    onIdentity: (token: string, identity: { full_name: string; email: string }) => void;
    onStatusChange: (status: 'ready') => void;
  }) => (
    <button
      type="button"
      onClick={() => {
        onStatusChange('ready');
        onIdentity(googleMock.token, googleMock.identity);
      }}
    >
      Registrarme con Google
    </button>
  ),
}));

vi.mock('../services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('../services/authService')>('../services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      listTrades: vi.fn(),
      registerProfessional: vi.fn(),
      registerProfessionalWithGoogle: vi.fn(),
      resendVerification: vi.fn(),
    },
  };
});

const mockedRegisterProfessional = vi.mocked(authService.registerProfessional);
const mockedRegisterProfessionalWithGoogle = vi.mocked(
  authService.registerProfessionalWithGoogle,
);
const mockedResendVerification = vi.mocked(authService.resendVerification);
const mockedSetAuthToken = vi.mocked(setAuthToken);

function apiError(
  code: AuthErrorCode,
  options: {
    status?: number;
    fields?: Array<{ field: string; message: string }> | null;
  } = {},
) {
  return new AuthApiError('Backend technical message', {
    code,
    status: options.status,
    fields: options.fields ?? [],
  });
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/registro/profesional']}>
      <ProfessionalRegisterPage />
    </MemoryRouter>,
  );
}

function fillAccount(values: { dni?: string; password?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Nombre completo'), {
    target: { value: 'Ana Pérez' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'Ana@Example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: values.password ?? 'Password1#' },
  });
  fireEvent.change(screen.getByLabelText('DNI'), {
    target: { value: values.dni ?? '12345678' },
  });
}

async function selectTrade(name = 'Electricidad') {
  const trigger = await screen.findByRole('button', { name: 'Elegí tus oficios' });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByLabelText(name));
}

async function goToDeclaration(values: { dni?: string; password?: string } = {}) {
  fillAccount(values);
  await selectTrade();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  await screen.findByRole('heading', { name: 'Un paso más' });
}

async function submitDeclaration() {
  fireEvent.click(screen.getByLabelText('Acepto la declaración jurada'));
  fireEvent.click(
    screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
}

describe('ProfessionalRegisterPage — errores', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    catalogMock.state = {
      status: 'success',
      trades: [
        { code: 'electricidad', name: 'Electricidad' },
        { code: 'plomeria', name: 'Plomería' },
      ],
      error: null,
    };
    googleMock.token = 'google-id-token';
    googleMock.identity = { full_name: 'Martín Gómez', email: 'martin@example.com' };
  });

  it('muestra INVALID_DNI bajo el campo y conserva los datos', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('INVALID_DNI', { status: 400, fields: [{ field: 'dni', message: 'bad' }] }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toHaveValue('12345678');
    expect(screen.getByLabelText('DNI')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana Pérez');
  });

  it('muestra DNI_ALREADY_REGISTERED y permite corregir los datos', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('DNI_ALREADY_REGISTERED', { status: 409 }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(await screen.findByText('Ya existe una cuenta con ese DNI.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Un paso más' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Corregir datos' }));

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toHaveValue('12345678');
    expect(screen.getByText('Ya existe una cuenta con ese DNI.')).toBeInTheDocument();
  });

  it('maneja EMAIL_ALREADY_REGISTERED con fields vacío, reenvío y corrección', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('EMAIL_ALREADY_REGISTERED', { status: 409, fields: [] }),
    );
    mockedResendVerification.mockResolvedValueOnce({ message: 'ok' });

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(
      await screen.findByText('Ya existe una cuenta de AlToque con ese correo.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Si la cuenta es tuya, podés reenviar la verificación.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    await waitFor(() => {
      expect(mockedResendVerification).toHaveBeenCalledWith({ email: 'Ana@Example.com' });
    });
    expect(
      await screen.findByText(
        'Te enviamos un nuevo correo de verificación. Revisá tu bandeja de entrada.',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Corregir correo' }));
    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('Ana@Example.com');
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('readonly');
  });

  it('informa ACCOUNT_ALREADY_VERIFIED al reenviar la verificación', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('EMAIL_ALREADY_REGISTERED', { status: 409 }),
    );
    mockedResendVerification.mockRejectedValueOnce(
      apiError('ACCOUNT_ALREADY_VERIFIED', { status: 409 }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();
    await screen.findByRole('button', { name: 'Reenviar verificación' });

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(
        'La cuenta ya está activa. No es necesario reenviar la verificación.',
      ),
    ).toBeInTheDocument();
  });

  it('informa TOO_MANY_RESENDS al reenviar la verificación', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('EMAIL_ALREADY_REGISTERED', { status: 409 }),
    );
    mockedResendVerification.mockRejectedValueOnce(
      apiError('TOO_MANY_RESENDS', { status: 429 }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();
    await screen.findByRole('button', { name: 'Reenviar verificación' });

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));

    expect(
      await screen.findByText(
        'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.',
      ),
    ).toBeInTheDocument();
  });

  it('muestra INVALID_DECLARATION en declaración y oficios sin perder el paso', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('INVALID_DECLARATION', {
        status: 400,
        fields: [
          { field: 'declaration_accepted', message: 'bad' },
          { field: 'trades[0]', message: 'bad' },
        ],
      }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(
      await screen.findByText('Debés aceptar la declaración jurada para crear tu cuenta.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Uno de los oficios seleccionados ya no está disponible. Elegí otro.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Un paso más' })).toBeInTheDocument();
  });

  it('vuelve al paso 1 con errores de VALIDATION_ERROR de cuenta', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('VALIDATION_ERROR', {
        status: 400,
        fields: [
          { field: 'email', message: 'bad' },
          { field: 'password', message: 'bad' },
        ],
      }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ingresá un correo electrónico válido.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña no cumple con la política de seguridad.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toHaveValue('Password1#');
  });

  it('conserva los datos ante GOOGLE_INVALID_TOKEN y exige renovar el token', async () => {
    googleMock.token = 'expired-token';
    mockedRegisterProfessionalWithGoogle.mockRejectedValueOnce(
      apiError('GOOGLE_INVALID_TOKEN', { status: 403 }),
    );

    renderPage();
    await screen.findByRole('heading', { name: 'Datos de cuenta' });
    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password1#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    await selectTrade();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Un paso más' });
    await submitDeclaration();

    expect(
      await screen.findByText(
        'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    await screen.findByRole('heading', { name: 'Datos de cuenta' });
    expect(screen.getByLabelText('Contraseña')).toHaveValue('Password1#');
    expect(screen.getByLabelText('DNI')).toHaveValue('12345678');

    googleMock.token = 'fresh-token';
    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Un paso más' });

    mockedRegisterProfessionalWithGoogle.mockResolvedValueOnce({
      user_id: 1,
      professional_id: 2,
      full_name: 'Martín Gómez',
      email: 'martin@example.com',
      access_token: 'new-jwt',
      message: 'ok',
      verification_required: false,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockedRegisterProfessionalWithGoogle).toHaveBeenLastCalledWith({
        id_token: 'fresh-token',
        dni: '12345678',
        password: 'Password1#',
        trades: ['electricidad'],
        declaration_accepted: true,
      });
    });
    expect(mockEstablishSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        fullName: 'Martín Gómez',
        email: 'martin@example.com',
        role: 'PROFESSIONAL',
        token: 'new-jwt',
      }),
    );
  });

  it('vuelve a email ante GOOGLE_NOT_CONFIGURED y permite terminar el alta', async () => {
    mockedRegisterProfessionalWithGoogle.mockRejectedValueOnce(
      apiError('GOOGLE_NOT_CONFIGURED', { status: 503 }),
    );

    renderPage();
    await screen.findByRole('heading', { name: 'Datos de cuenta' });
    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password1#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    await selectTrade();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Un paso más' });
    await submitDeclaration();

    expect(
      await screen.findByText(
        'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.',
      ),
    ).toBeInTheDocument();

    mockedRegisterProfessional.mockResolvedValueOnce({
      user_id: 101,
      professional_id: 55,
      email: 'martin@example.com',
      message: 'ok',
      verification_required: true,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockedRegisterProfessional).toHaveBeenCalledWith({
        full_name: 'Martín Gómez',
        email: 'martin@example.com',
        password: 'Password1#',
        dni: '12345678',
        trades: ['electricidad'],
        declaration_accepted: true,
      });
    });
    expect(mockedRegisterProfessionalWithGoogle).toHaveBeenCalledTimes(1);
    expect(mockedSetAuthToken).not.toHaveBeenCalled();
    expect(mockEstablishSession).not.toHaveBeenCalled();
  });

  it('muestra un error amigable ante 500 y conserva el formulario', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(
      apiError('INTERNAL_ERROR', { status: 500 }),
    );

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Intentá nuevamente en unos instantes.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Un paso más' })).toBeInTheDocument();
    expect(screen.getByLabelText('Acepto la declaración jurada')).toBeChecked();
  });

  it('muestra un error de red en español y permite reintentar', async () => {
    mockedRegisterProfessional.mockRejectedValueOnce(new Error('Network Error'));

    renderPage();
    await goToDeclaration();
    await submitDeclaration();

    expect(
      await screen.findByText(
        'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeEnabled();
  });

  it('bloquea el avance cuando el catálogo está vacío', async () => {
    catalogMock.state = { status: 'empty', trades: [], error: null };

    renderPage();
    expect(await screen.findByText('No hay oficios disponibles.')).toBeInTheDocument();
    fillAccount();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Elegí al menos un oficio.')).toBeInTheDocument();
    expect(mockedRegisterProfessional).not.toHaveBeenCalled();
  });

  it('quita de la selección los oficios que ya no existen al recargar el catálogo', async () => {
    const view = renderPage();
    await goToDeclaration();

    catalogMock.state = {
      status: 'success',
      trades: [{ code: 'plomeria', name: 'Plomería' }],
      error: null,
    };
    view.rerender(
      <MemoryRouter initialEntries={['/registro/profesional']}>
        <ProfessionalRegisterPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(
        'Uno de los oficios seleccionados ya no está disponible. Elegí otro.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Electricidad')).not.toBeInTheDocument();
  });
});

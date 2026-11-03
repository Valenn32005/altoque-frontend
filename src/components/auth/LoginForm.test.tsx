import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import { LoginForm } from './LoginForm';
import { authService } from '../../services/authService';
import { AuthServiceError } from '../../types/auth';
import type { LoginResponse } from '../../types/auth';

vi.mock('../../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/authService')>();
  return {
    ...actual,
    authService: {
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      resendVerificationEmail: vi.fn(),
      saveSession: vi.fn(),
      getStoredSession: vi.fn(),
      clearSession: vi.fn(),
    },
  };
});

const mockAuthService = authService as unknown as {
  login: ReturnType<typeof vi.fn>;
  loginWithGoogle: ReturnType<typeof vi.fn>;
  resendVerificationEmail: ReturnType<typeof vi.fn>;
  getStoredSession: ReturnType<typeof vi.fn>;
  saveSession: ReturnType<typeof vi.fn>;
};

const mockLoginResponse: LoginResponse = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token-de-prueba',
};

function renderForm(onSuccess?: () => void) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginForm onSuccess={onSuccess} />
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function submitValidCredentials() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/Correo electrónico/i), 'usuario@ejemplo.com');
  await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123#');
  await user.click(screen.getByRole('button', { name: /Ingresar/i }));
}

describe('LoginForm · US1 envío exitoso', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renderiza los campos de correo y contraseña y el botón de acceso', async () => {
    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );
    expect(screen.getByLabelText(/^Contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ingresar/i })).toBeInTheDocument();
  });

  it('envía credenciales válidas y persiste la sesión', async () => {
    mockAuthService.login.mockResolvedValueOnce(mockLoginResponse);

    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );

    await submitValidCredentials();

    await waitFor(() => expect(mockAuthService.login).toHaveBeenCalledTimes(1));
    expect(mockAuthService.login).toHaveBeenCalledWith({
      email: 'usuario@ejemplo.com',
      password: 'Password123#',
    });
    expect(mockAuthService.saveSession).toHaveBeenCalledTimes(1);
  });

  it('normaliza el correo (trim + lowercase) antes de enviarlo', async () => {
    mockAuthService.login.mockResolvedValueOnce(mockLoginResponse);

    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Correo electrónico/i), '  Usuario@Ejemplo.com  ');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123#');
    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    await waitFor(() => expect(mockAuthService.login).toHaveBeenCalledTimes(1));
    expect(mockAuthService.login).toHaveBeenCalledWith({
      email: 'usuario@ejemplo.com',
      password: 'Password123#',
    });
  });

  it('ejecuta el callback onSuccess tras un login exitoso', async () => {
    const onSuccess = vi.fn();
    mockAuthService.login.mockResolvedValueOnce(mockLoginResponse);

    renderForm(onSuccess);
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );

    await submitValidCredentials();

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
  });

  it('no ejecuta onSuccess si el login falla', async () => {
    const onSuccess = vi.fn();
    mockAuthService.login.mockRejectedValueOnce(new Error('boom'));

    renderForm(onSuccess);
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );

    await submitValidCredentials();

    await waitFor(() => expect(mockAuthService.login).toHaveBeenCalledTimes(1));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('prellena el correo con initialEmail', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginForm initialEmail="prellenado@ejemplo.com" />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toHaveValue('prellenado@ejemplo.com'),
    );
  });
});

describe('LoginForm · US2 validación en cliente y rechazo seguro', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  async function renderReady() {
    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );
  }

  it('muestra errores de obligatoriedad sin despachar petición HTTP', async () => {
    const user = userEvent.setup();
    await renderReady();

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(screen.getByText('El correo electrónico es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument();
    expect(mockAuthService.login).not.toHaveBeenCalled();
  });

  it('advierte el formato de correo inválido al desenfocar el campo', async () => {
    const user = userEvent.setup();
    await renderReady();

    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    await user.type(emailInput, 'correo-mal-formado');
    await user.tab();

    expect(screen.getByText('Formato de correo electrónico inválido')).toBeInTheDocument();
    expect(mockAuthService.login).not.toHaveBeenCalled();
  });

  it('marca el input con aria-invalid cuando hay error', async () => {
    const user = userEvent.setup();
    await renderReady();

    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(screen.getByLabelText(/Correo electrónico/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('limpia el error del campo cuando el usuario corrige la entrada', async () => {
    const user = userEvent.setup();
    await renderReady();

    const emailInput = screen.getByLabelText(/Correo electrónico/i);
    await user.type(emailInput, 'correo-mal-formado');
    await user.tab();
    expect(screen.getByText('Formato de correo electrónico inválido')).toBeInTheDocument();

    await user.clear(emailInput);
    await user.type(emailInput, 'usuario@ejemplo.com');

    await waitFor(() =>
      expect(screen.queryByText('Formato de correo electrónico inválido')).not.toBeInTheDocument(),
    );
  });

  it('deshabilita el botón durante el envío para prevenir dobles submits', async () => {
    const user = userEvent.setup();
    let resolveLogin: ((value: LoginResponse) => void) | undefined;
    mockAuthService.login.mockReturnValueOnce(
      new Promise<LoginResponse>((resolve) => {
        resolveLogin = resolve;
      }),
    );

    await renderReady();
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'usuario@ejemplo.com');
    await user.type(screen.getByLabelText(/^Contraseña/i), 'Password123#');

    const submit = screen.getByRole('button', { name: /Ingresar/i });
    await user.click(submit);

    await waitFor(() => expect(submit).toBeDisabled());
    await user.click(submit);
    expect(mockAuthService.login).toHaveBeenCalledTimes(1);

    resolveLogin?.(mockLoginResponse);
    await waitFor(() => expect(submit).not.toBeDisabled());
  });

  it('muestra el mensaje genérico uniforme ante un 401 (anti-enumeración)', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError('Correo electrónico o contraseña incorrectos', 401, 'invalid_credentials'),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(screen.getByText('Correo electrónico o contraseña incorrectos')).toBeInTheDocument(),
    );
  });
});

describe('LoginForm · US3 cuentas no verificadas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  async function renderReady() {
    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );
  }

  it('muestra la alerta informativa ante un 403', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError(
        'Tu cuenta requiere activación previa. Por favor revisá tu correo electrónico.',
        403,
        'unverified_account',
      ),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(screen.getByText(/requiere activación previa/i)).toBeInTheDocument(),
    );
  });

  it('ofrece el botón para reenviar el correo de activación', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError('Cuenta no verificada', 403, 'unverified_account'),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Reenviar correo de activación/i }),
      ).toBeInTheDocument(),
    );
  });

  it('dispara resendVerificationEmail y confirma el reenvío', async () => {
    const user = userEvent.setup();
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError('Cuenta no verificada', 403, 'unverified_account'),
    );
    mockAuthService.resendVerificationEmail.mockResolvedValueOnce({
      message: 'Nuevo enlace de activación enviado a tu correo electrónico.',
    });

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Reenviar correo de activación/i }),
      ).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: /Reenviar correo de activación/i }));

    await waitFor(() => expect(mockAuthService.resendVerificationEmail).toHaveBeenCalledTimes(1));
    expect(mockAuthService.resendVerificationEmail).toHaveBeenCalledWith('usuario@ejemplo.com');
    await waitFor(() =>
      expect(screen.getByText(/Nuevo enlace de activación/i)).toBeInTheDocument(),
    );
  });
});

describe('LoginForm · US4 rate limiting y contingencia de red', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  async function renderReady() {
    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );
  }

  it('muestra la alerta de advertencia ante un 429', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError(
        'Demasiados intentos fallidos. Por favor espere unos momentos antes de reintentar.',
        429,
        'rate_limited',
      ),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(screen.getByText(/Demasiados intentos fallidos/i)).toBeInTheDocument(),
    );
  });

  it('muestra un aviso de conexión ante un fallo de red sin perder los datos del formulario', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError(
        'No fue posible conectar con el servidor. Revisá tu conexión a internet o intentá más tarde.',
        0,
        'network_error',
      ),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(screen.getByText(/No fue posible conectar con el servidor/i)).toBeInTheDocument(),
    );
    // El contexto del formulario se preserva.
    expect(screen.getByLabelText(/Correo electrónico/i)).toHaveValue('usuario@ejemplo.com');
  });

  it('restaura el botón de envío tras un fallo de red', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError('No fue posible conectar con el servidor.', 0, 'network_error'),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Ingresar/i })).not.toBeDisabled(),
    );
  });

  it('alterna el tipo del input de contraseña con el checkbox "Mostrar contraseña"', async () => {
    const user = userEvent.setup();
    await renderReady();

    const passwordInput = screen.getByLabelText(/^Contraseña/i);
    const showPasswordCheckbox = screen.getByLabelText(/Mostrar contraseña/i);

    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(showPasswordCheckbox).not.toBeChecked();

    await user.type(passwordInput, 'MiClave123#');
    expect(passwordInput).toHaveValue('MiClave123#');
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(showPasswordCheckbox);
    expect(showPasswordCheckbox).toBeChecked();
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(showPasswordCheckbox);
    expect(showPasswordCheckbox).not.toBeChecked();
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('renderiza el link "Registrate" al pie apuntando a /registro', async () => {
    await renderReady();

    expect(screen.getByText(/¿No tenés una cuenta\?/i)).toBeInTheDocument();
    const registerLink = screen.getByRole('link', { name: /Registrate/i });
    expect(registerLink).toBeInTheDocument();
    expect(registerLink).toHaveAttribute('href', '/registro');
  });

  it('muestra alerta destacada de cuenta suspendida (ban) sin botón de reenviar correo', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError(
        'Tu cuenta fue suspendida de forma permanente por un administrador.',
        403,
        'account_banned',
      ),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(
        screen.getByText('Tu cuenta fue suspendida de forma permanente por un administrador.'),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText('Cuenta suspendida')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Reenviar correo de activación/i }),
    ).not.toBeInTheDocument();
  });

  it('muestra alerta destacada de cuenta restringida sin botón de reenviar correo', async () => {
    mockAuthService.login.mockRejectedValueOnce(
      new AuthServiceError(
        'Tu cuenta está restringida hasta el 17 de diciembre de 2026.',
        403,
        'account_restricted',
      ),
    );

    await renderReady();
    await submitValidCredentials();

    await waitFor(() =>
      expect(
        screen.getByText('Tu cuenta está restringida hasta el 17 de diciembre de 2026.'),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText('Cuenta restringida')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Reenviar correo de activación/i }),
    ).not.toBeInTheDocument();
  });

  it('renderiza initialFeedback si es provisto al componente', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginForm
            initialFeedback={{
              type: 'account_banned',
              message: 'Aviso flash inicial',
            }}
          />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Aviso flash inicial')).toBeInTheDocument());
    expect(screen.getByText('Cuenta suspendida')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Reenviar correo de activación/i }),
    ).not.toBeInTheDocument();
  });
});



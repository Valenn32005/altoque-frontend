import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import { ClientRegisterPage } from './ClientRegisterPage';
import { authService } from '../services/authService';
import { setAuthToken } from '../services/apiClient';

const { mockEstablishSession, mockSavePendingRegistrationUser } = vi.hoisted(() => ({
  mockEstablishSession: vi.fn(),
  mockSavePendingRegistrationUser: vi.fn(),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ establishSession: mockEstablishSession }),
}));

vi.mock('../services/pendingRegistration', async () => {
  const actual = await vi.importActual<typeof import('../services/pendingRegistration')>(
    '../services/pendingRegistration',
  );
  return {
    ...actual,
    savePendingRegistrationUser: mockSavePendingRegistrationUser,
  };
});

vi.mock('../services/apiClient', () => ({
  default: {},
  setAuthToken: vi.fn(),
}));

vi.mock('../services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('../services/authService')>('../services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      registerClient: vi.fn(),
      resendVerification: vi.fn(),
      registerWithGoogle: vi.fn(),
    },
  };
});

const mockedRegisterClient = vi.mocked(authService.registerClient);
const mockedRegisterWithGoogle = vi.mocked(authService.registerWithGoogle);
const mockedSetAuthToken = vi.mocked(setAuthToken);

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes)
    .map((byte) => String.fromCharCode(byte))
    .join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const GOOGLE_TOKEN = `${toBase64Url('{"alg":"none"}')}.${toBase64Url(
  JSON.stringify({ name: 'Martín Gómez', email: 'martin@example.com' }),
)}.signature`;

function installGoogle() {
  let credentialCallback: ((response: { credential: string }) => void) | undefined;
  const initialize = vi.fn(
    (config: { callback: (response: { credential: string }) => void }) => {
      credentialCallback = config.callback;
    },
  );
  const prompt = vi.fn();
  const renderButton = vi.fn();
  window.google = { accounts: { id: { initialize, renderButton, prompt } } };

  return {
    initialize,
    renderButton,
    prompt,
    deliverCredential: () => credentialCallback?.({ credential: GOOGLE_TOKEN }),
  };
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/registro/cliente']}>
      <Routes>
        <Route path="/registro/cliente" element={<ClientRegisterPage />} />
        <Route path="/dashboard" element={<p>marcador-dashboard</p>} />
        <Route path="/" element={<p>Inicio autenticado</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillValidFields() {
  fireEvent.change(screen.getByLabelText('Nombre completo'), {
    target: { value: 'Juan Pérez' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'juan.perez@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'Password123#' },
  });
  fireEvent.change(screen.getByLabelText('DNI'), {
    target: { value: '12345678' },
  });
  fireEvent.click(
    screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    }),
  );
}

describe('ClientRegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    delete window.google;
    vi.unstubAllEnvs();
  });

  it('muestra el panel informativo de cliente y el formulario', () => {
    renderPage();

    expect(screen.getByText('Soy cliente')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Necesito resolver un problema en casa' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Registro de cliente' })).toBeInTheDocument();
  });

  it('envía el DNI en el alta con email, sin guardar sesión', async () => {
    mockedRegisterClient.mockResolvedValueOnce({
      user_id: 42,
      message: 'Registro exitoso',
    });

    renderPage();
    fillValidFields();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockedRegisterClient).toHaveBeenCalledWith({
        full_name: 'Juan Pérez',
        email: 'juan.perez@example.com',
        password: 'Password123#',
        dni: '12345678',
      });
    });
    expect(mockedSetAuthToken).not.toHaveBeenCalled();

    expect(
      await screen.findByRole('heading', { name: 'Revisá tu correo' }),
    ).toBeInTheDocument();
    expect(screen.getByText('juan.perez@example.com')).toBeInTheDocument();
  });

  it('crea la cuenta recién al enviar el formulario completo con Google y guarda sesión', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const google = installGoogle();
    mockedRegisterWithGoogle.mockResolvedValueOnce({
      user_id: 202,
      full_name: 'Martín Gómez',
      email: 'martin@example.com',
      profile_photo_url: 'https://lh3.googleusercontent.com/photo.jpg',
      access_token: 'jwt-google-client',
    });

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(google.initialize).toHaveBeenCalled();
      expect(google.prompt).toHaveBeenCalled();
    });

    await act(async () => {
      google.deliverCredential();
    });

    expect(mockedRegisterWithGoogle).not.toHaveBeenCalled();
    expect(mockedSetAuthToken).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Martín Gómez');
    expect(screen.getByLabelText('Nombre completo')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');

    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /Acepto los Términos y Condiciones de AlToque/i,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockedRegisterWithGoogle).toHaveBeenCalledWith({
        id_token: GOOGLE_TOKEN,
        dni: '12345678',
        password: 'Password123#',
      });
    });

    const payload = mockedRegisterWithGoogle.mock.calls[0][0] as unknown as Record<
      string,
      unknown
    >;
    expect(payload).not.toHaveProperty('full_name');
    expect(payload).not.toHaveProperty('email');
    expect(payload).not.toHaveProperty('profile_photo_url');
    expect(mockEstablishSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 202,
        fullName: 'Martín Gómez',
        email: 'martin@example.com',
        profilePhotoUrl: 'https://lh3.googleusercontent.com/photo.jpg',
        role: 'CLIENT',
        token: 'jwt-google-client',
      }),
    );

    expect(
      await screen.findByText('marcador-dashboard'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Revisá tu correo' })).not.toBeInTheDocument();
    expect(screen.queryByText(/completar perfil/i)).not.toBeInTheDocument();
    expect(document.querySelector('img')).not.toBeInTheDocument();
  });

  it('muestra el error de DNI del backend bajo el campo y conserva los datos', async () => {
    mockedRegisterClient.mockRejectedValueOnce({
      code: 'DNI_ALREADY_REGISTERED',
      message: 'Technical backend message',
      fields: [{ field: 'dni', message: 'Technical backend message' }],
    });

    renderPage();
    fillValidFields();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText('Ya existe una cuenta con ese DNI.')).toBeInTheDocument();
    expect(screen.queryByText('Technical backend message')).not.toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toHaveValue('12345678');
    expect(screen.getByLabelText('Email')).toHaveValue('juan.perez@example.com');
  });

  it('pasa role CLIENT a savePendingRegistrationUser en el alta con email', async () => {
    mockedRegisterClient.mockResolvedValueOnce({
      user_id: 42,
      message: 'Registro exitoso',
    });

    renderPage();
    fillValidFields();
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockSavePendingRegistrationUser).toHaveBeenCalledWith({
        id: 42,
        fullName: 'Juan Pérez',
        email: 'juan.perez@example.com',
        role: 'CLIENT',
      });
    });
  });

  it('pasa role CLIENT a establishSession en el alta con Google', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const google = installGoogle();
    mockedRegisterWithGoogle.mockResolvedValueOnce({
      user_id: 202,
      full_name: 'Martín Gómez',
      email: 'martin@example.com',
      profile_photo_url: 'https://lh3.googleusercontent.com/photo.jpg',
      access_token: 'jwt-google-client',
    });

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Registrarme con Google' }));

    await waitFor(() => {
      expect(google.initialize).toHaveBeenCalled();
    });

    await act(async () => {
      google.deliverCredential();
    });

    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /Acepto los Términos y Condiciones de AlToque/i,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mockEstablishSession).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 202,
          role: 'CLIENT',
        }),
      );
    });
  });

  it('mantiene el botón de registro deshabilitado hasta tildar la casilla de Términos y Condiciones', () => {
    renderPage();

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Martín Gómez' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'martin@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123#' },
    });
    fireEvent.change(screen.getByLabelText('DNI'), {
      target: { value: '12345678' },
    });

    const submitBtn = screen.getByRole('button', { name: 'Crear cuenta' });
    const termsCheckbox = screen.getByRole('checkbox', {
      name: /Acepto los Términos y Condiciones de AlToque/i,
    });

    expect(submitBtn).toBeDisabled();
    fireEvent.click(termsCheckbox);
    expect(submitBtn).not.toBeDisabled();
  });
});

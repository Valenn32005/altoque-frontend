import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../context/AuthContext';
import { GoogleLoginButton } from './GoogleLoginButton';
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
  loginWithGoogle: ReturnType<typeof vi.fn>;
  saveSession: ReturnType<typeof vi.fn>;
  getStoredSession: ReturnType<typeof vi.fn>;
};

const mockLoginResponse: LoginResponse = {
  id: 2,
  fullName: 'María González',
  email: 'maria.gonzalez@gmail.com',
  profilePhotoUrl: 'https://lh3.googleusercontent.com/a/foto.jpg',
  token: 'jwt-token-google',
};

function renderButton(props: Parameters<typeof GoogleLoginButton>[0] = {}) {
  return render(
    <AuthProvider>
      <GoogleLoginButton {...props} />
    </AuthProvider>,
  );
}

describe('GoogleLoginButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
    delete window.google;
    vi.unstubAllEnvs();
  });

  it('dispara el botón oficial de Google cuando está configurado', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id');
    const onHiddenClick = vi.fn();
    const renderGoogleButtonMock = vi.fn((parent: HTMLElement) => {
      const button = document.createElement('div');
      button.setAttribute('role', 'button');
      button.addEventListener('click', onHiddenClick);
      parent.appendChild(button);
    });
    const initialize = vi.fn();
    const prompt = vi.fn();
    window.google = {
      accounts: { id: { initialize, renderButton: renderGoogleButtonMock, prompt } },
    };

    renderButton();

    await waitFor(() => expect(renderGoogleButtonMock).toHaveBeenCalled());
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: /Continuar con Google/i }));

    expect(onHiddenClick).toHaveBeenCalledTimes(1);
    expect(prompt).not.toHaveBeenCalled();
  });

  it('renderiza el botón "Continuar con Google"', async () => {
    renderButton();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Continuar con Google/i })).toBeInTheDocument(),
    );
  });

  it('respeta la prop disabled', async () => {
    renderButton({ disabled: true });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Continuar con Google/i })).toBeDisabled(),
    );
  });

  it('ejecuta onSuccess tras procesar el idToken devuelto por Google', async () => {
    const onSuccess = vi.fn();
    mockAuthService.loginWithGoogle.mockResolvedValueOnce(mockLoginResponse);

    renderButton({ onSuccess });
    const button = await screen.findByRole('button', { name: /Continuar con Google/i });
    await userEvent.setup().click(button);

    // El botón expone el mismo handler que GIS invoca con la credencial.
    button.dispatchEvent(
      new CustomEvent('google-credential', { detail: { credential: 'google-id-token' } }),
    );

    await waitFor(() => expect(mockAuthService.loginWithGoogle).toHaveBeenCalled());
    expect(mockAuthService.loginWithGoogle).toHaveBeenCalledWith({ idToken: 'google-id-token' });
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(mockAuthService.saveSession).toHaveBeenCalledTimes(1);
  });

  it('captura los errores del servicio y ejecuta onError sin romper el componente', async () => {
    const onError = vi.fn();
    mockAuthService.loginWithGoogle.mockRejectedValueOnce(
      new AuthServiceError('No fue posible verificar la cuenta de Google', 401, 'network_error'),
    );

    renderButton({ onError });
    const button = await screen.findByRole('button', { name: /Continuar con Google/i });
    button.dispatchEvent(
      new CustomEvent('google-credential', { detail: { credential: 'google-id-token' } }),
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].message).toContain('verificar la cuenta de Google');
  });

  it('notifica la cancelación del usuario sin dejar sesión incompleta', async () => {
    const onError = vi.fn();
    mockAuthService.loginWithGoogle.mockRejectedValueOnce(new Error('popup_closed_by_user'));

    renderButton({ onError });
    const button = await screen.findByRole('button', { name: /Continuar con Google/i });
    button.dispatchEvent(
      new CustomEvent('google-error', { detail: { error: 'popup_closed_by_user' } }),
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(mockAuthService.saveSession).not.toHaveBeenCalled();
  });
});

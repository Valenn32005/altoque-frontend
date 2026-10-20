import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from './AuthContext';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import type { LoginResponse, UserSession } from '../types/auth';

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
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
  getStoredSession: ReturnType<typeof vi.fn>;
  saveSession: ReturnType<typeof vi.fn>;
  clearSession: ReturnType<typeof vi.fn>;
};

const mockLoginResponse: LoginResponse = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token-de-prueba',
};

const storedSession: UserSession = {
  ...mockLoginResponse,
  profilePhotoUrl: null,
  authenticatedAt: 1700000000000,
};

/** Componente sonda que expone el contexto de auth para aserciones. */
function AuthProbe() {
  const { user, isAuthenticated, isInitializing, login, loginWithGoogle, logout } = useAuth();

  return (
    <div>
      <span data-testid="is-authenticated">{String(isAuthenticated)}</span>
      <span data-testid="is-initializing">{String(isInitializing)}</span>
      <span data-testid="user-name">{user?.fullName ?? 'invitado'}</span>
      <button onClick={() => void login({ email: 'usuario@ejemplo.com', password: 'Password123#' })}>
        login
      </button>
      <button onClick={() => void loginWithGoogle('google-id-token')}>google</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>,
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('expone estado de visitante cuando no hay sesión almacenada', async () => {
    renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
    );
    expect(screen.getByTestId('is-authenticated').textContent).toBe('false');
    expect(screen.getByTestId('user-name').textContent).toBe('invitado');
  });

  it('restaura la sesión persistida al montar (recarga F5)', async () => {
    mockAuthService.getStoredSession.mockReturnValue(storedSession);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(storedSession));

    renderWithProvider();

    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
    expect(screen.getByTestId('user-name').textContent).toBe('Juan Pérez');
  });

  it('login exitoso persiste la sesión y actualiza el estado global', async () => {
    const user = userEvent.setup();
    mockAuthService.login.mockResolvedValueOnce(mockLoginResponse);

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
    );

    await user.click(screen.getByText('login'));

    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
    expect(mockAuthService.saveSession).toHaveBeenCalledTimes(1);
    expect(mockAuthService.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Juan Pérez', token: 'jwt-token-de-prueba' }),
    );
  });

  it('logout limpia la sesión y resetea el estado', async () => {
    const user = userEvent.setup();
    mockAuthService.getStoredSession.mockReturnValue(storedSession);

    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));

    await user.click(screen.getByText('logout'));

    await waitFor(() =>
      expect(screen.getByTestId('is-authenticated').textContent).toBe('false'),
    );
    expect(mockAuthService.clearSession).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('user-name').textContent).toBe('invitado');
  });

  it('loginWithGoogle persiste la sesión federada', async () => {
    const user = userEvent.setup();
    mockAuthService.loginWithGoogle.mockResolvedValueOnce(mockLoginResponse);

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
    );

    await user.click(screen.getByText('google'));

    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
    expect(mockAuthService.loginWithGoogle).toHaveBeenCalledWith({ idToken: 'google-id-token' });
    expect(mockAuthService.saveSession).toHaveBeenCalledTimes(1);
  });
});

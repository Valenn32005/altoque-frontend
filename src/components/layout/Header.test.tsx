import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from './Header';
import { AuthProvider } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import type { LoginResponse, UserSession } from '../../types/auth';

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
  getStoredSession: ReturnType<typeof vi.fn>;
  clearSession: ReturnType<typeof vi.fn>;
};

const mockLoginResponse: LoginResponse = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token',
};

const storedSession: UserSession = {
  ...mockLoginResponse,
  profilePhotoUrl: null,
  authenticatedAt: 1700000000000,
};

function renderHeader(props: Parameters<typeof Header>[0] = {}) {
  return render(
    <AuthProvider>
      <Header {...props} />
    </AuthProvider>,
  );
}

describe('Header · visitante', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('muestra el enlace "Iniciar Sesión" y oculta el logout', async () => {
    renderHeader();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: /Cerrar Sesión/i })).not.toBeInTheDocument();
  });

  it('invoca onNavigateLogin al hacer clic', async () => {
    const onNavigateLogin = vi.fn();
    const user = userEvent.setup();

    renderHeader({ onNavigateLogin });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: /Iniciar Sesión/i }));
    expect(onNavigateLogin).toHaveBeenCalledTimes(1);
  });
});

describe('Header · autenticado', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(storedSession);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('muestra el nombre del usuario y el botón "Cerrar Sesión"', async () => {
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Cerrar Sesión/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Iniciar Sesión/i })).not.toBeInTheDocument();
  });

  it('limpia la sesión al cerrar sesión', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Cerrar Sesión/i }));

    expect(mockAuthService.clearSession).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );
  });
});

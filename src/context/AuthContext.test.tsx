import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { clientProfileService } from '../services/clientProfile';
import { professionalService } from '../services/professionalService';
import {
  SESSION_STORAGE_KEY,
  setAuthToken,
  getAuthToken,
  SANCTION_EVENT_NAME,
  getSanctionListenerCount,
} from '../services/apiClient';
import type { LoginResponse, UserSession } from '../types/auth';

vi.mock('../services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn(),
    getMyProfessionalProfile: vi.fn().mockRejectedValue(new Error('not professional')),
  },
}));

vi.mock('../services/clientProfile', () => ({
  clientProfileService: {
    getMyClientProfile: vi.fn().mockRejectedValue(new Error('not client')),
  },
}));

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      resendVerificationEmail: vi.fn(),
      saveSession: vi.fn(),
      getStoredSession: vi.fn(),
      clearSession: vi.fn(),
      switchRole: vi.fn(),
    },
  };
});

const mockAuthService = authService as unknown as {
  login: ReturnType<typeof vi.fn>;
  loginWithGoogle: ReturnType<typeof vi.fn>;
  getStoredSession: ReturnType<typeof vi.fn>;
  saveSession: ReturnType<typeof vi.fn>;
  clearSession: ReturnType<typeof vi.fn>;
  switchRole: ReturnType<typeof vi.fn>;
};

const mockGetMyProfessionalProfile = vi.mocked(professionalService.getMyProfessionalProfile);
const mockGetMyClientProfile = vi.mocked(clientProfileService.getMyClientProfile);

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
  const {
    user,
    isAuthenticated,
    isInitializing,
    pendingRoleSelection,
    login,
    loginWithGoogle,
    selectRole,
    switchRole,
    establishSession,
    updateSessionUser,
    logout,
  } = useAuth();

  return (
    <div>
      <span data-testid="is-authenticated">{String(isAuthenticated)}</span>
      <span data-testid="is-initializing">{String(isInitializing)}</span>
      <span data-testid="user-name">{user?.fullName ?? 'invitado'}</span>
      <span data-testid="user-role">{user?.role ?? 'sin-rol'}</span>
      <span data-testid="user-photo">{user?.profilePhotoUrl ?? 'sin-foto'}</span>
      <span data-testid="user-profile-completed">
        {user ? String(user.profileCompleted) : 'sin-sesion'}
      </span>
      <span data-testid="pending-roles">
        {pendingRoleSelection ? pendingRoleSelection.availableRoles.join(',') : 'sin-pending'}
      </span>
      <button onClick={() => void login({ email: 'usuario@ejemplo.com', password: 'Password123#' })}>
        login
      </button>
      <button onClick={() => void loginWithGoogle('google-id-token')}>google</button>
      <button onClick={() => void selectRole('CLIENT').catch(() => {})}>select-role-client</button>
      <button
        onClick={() =>
          void selectRole('PROFESSIONAL').catch(() => {
            // El modal real muestra el error; la sonda solo descarta la promesa.
          })
        }
      >
        select-role-pro
      </button>
      <button onClick={() => void switchRole('PROFESSIONAL')}>switch-to-pro</button>
      <button
        onClick={() =>
          establishSession({
            id: 1,
            fullName: 'Ana Registro',
            email: 'ana@ejemplo.com',
            token: 'jwt-registro',
          })
        }
      >
        establish
      </button>
      <button
        onClick={() =>
          establishSession({
            id: 2,
            fullName: 'Pedro Pro',
            email: 'pedro@ejemplo.com',
            token: 'jwt-pro',
            role: 'PROFESSIONAL',
          })
        }
      >
        establish-role
      </button>
      <button
        onClick={() =>
          updateSessionUser({
            fullName: 'Nombre Actualizado',
            profilePhotoUrl: 'https://cdn.ejemplo.com/nueva.jpg',
          })
        }
      >
        update-user
      </button>
      <button onClick={() => updateSessionUser({ profileCompleted: true })}>
        complete-onboarding
      </button>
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

  it('completa el rol y professionalId de una sesión vieja de profesional', async () => {
    const professionalId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
    mockAuthService.getStoredSession.mockReturnValue(storedSession);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(storedSession));
    mockGetMyProfessionalProfile.mockResolvedValueOnce({
      id: professionalId,
      fullName: 'Juan Pérez',
      profileImageUrl: null,
      trades: [],
      specialties: [],
      credentials: [],
      ratingSummary: { averageRating: 0, totalReviews: 0, hasReviews: false },
      recentReviews: [],
      portfolio: [],
    });

    renderWithProvider();

    await waitFor(() =>
      expect(mockAuthService.saveSession).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'PROFESSIONAL',
          professionalId,
        }),
      ),
    );
    expect(screen.getByTestId('user-name').textContent).toBe('Juan Pérez');
  });

  it('completa el rol de una sesión vieja de cliente', async () => {
    mockAuthService.getStoredSession.mockReturnValue(storedSession);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(storedSession));
    mockGetMyClientProfile.mockResolvedValueOnce({
      clientId: 1,
      fullName: 'Juan Pérez',
      phone: '+541112345678',
      avatarUrl: null,
      approximateZone: 'Palermo, CABA',
      memberSince: '2026-01-10T00:00:00Z',
      averageRating: 0,
      totalReviewsCount: 0,
      totalRequestsCount: 0,
      completedHiringsCount: 0,
      reviews: [],
    });

    renderWithProvider();

    await waitFor(() =>
      expect(mockAuthService.saveSession).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'CLIENT',
          professionalId: null,
        }),
      ),
    );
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

  it('logout también limpia el token persistido por el flujo de registro', async () => {
    const user = userEvent.setup();
    mockAuthService.getStoredSession.mockReturnValue(storedSession);
    // Escenario: el usuario se registró (flujo de registro guarda su token)
    // y luego inicia sesión con el flujo de login.
    setAuthToken('token-del-registro');

    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));

    await user.click(screen.getByText('logout'));

    await waitFor(() =>
      expect(screen.getByTestId('is-authenticated').textContent).toBe('false'),
    );
    expect(getAuthToken()).toBeNull();
  });

  it('establishSession persiste la sesión, sincroniza el token y actualiza el estado', async () => {
    const user = userEvent.setup();

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
    );

    await user.click(screen.getByText('establish'));

    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
    expect(screen.getByTestId('user-name').textContent).toBe('Ana Registro');
    expect(mockAuthService.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        fullName: 'Ana Registro',
        email: 'ana@ejemplo.com',
        token: 'jwt-registro',
        profilePhotoUrl: null,
        profileCompleted: false,
      }),
    );
    const saved = mockAuthService.saveSession.mock.calls[0][0] as Record<string, unknown>;
    expect('role' in saved).toBe(false);
    expect(screen.getByTestId('user-role').textContent).toBe('sin-rol');
    expect(screen.getByTestId('user-profile-completed').textContent).toBe('false');
    // La clave legada del registro queda sincronizada para el interceptor.
    expect(getAuthToken()).toBe('jwt-registro');
  });

  it('establishSession con role asigna y persiste el rol especificado', async () => {
    const user = userEvent.setup();

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
    );

    await user.click(screen.getByText('establish-role'));

    await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
    expect(screen.getByTestId('user-name').textContent).toBe('Pedro Pro');
    expect(screen.getByTestId('user-role').textContent).toBe('PROFESSIONAL');
    expect(mockAuthService.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 2,
        fullName: 'Pedro Pro',
        role: 'PROFESSIONAL',
      }),
    );
  });

  it('updateSessionUser actualiza el estado y persiste en localStorage (y no hace nada sin sesión)', async () => {
    const user = userEvent.setup();

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
    );

    // Sin sesión activa, no hace nada
    await user.click(screen.getByText('update-user'));
    expect(mockAuthService.saveSession).not.toHaveBeenCalled();
    expect(screen.getByTestId('user-name').textContent).toBe('invitado');

    // Establecemos una sesión
    await user.click(screen.getByText('establish'));
    await waitFor(() => expect(screen.getByTestId('user-name').textContent).toBe('Ana Registro'));
    mockAuthService.saveSession.mockClear();

    // Con sesión activa, actualiza nombre y foto y persiste
    await user.click(screen.getByText('update-user'));
    expect(screen.getByTestId('user-name').textContent).toBe('Nombre Actualizado');
    expect(screen.getByTestId('user-photo').textContent).toBe('https://cdn.ejemplo.com/nueva.jpg');
    expect(mockAuthService.saveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        fullName: 'Nombre Actualizado',
        profilePhotoUrl: 'https://cdn.ejemplo.com/nueva.jpg',
      }),
    );

    // El onboarding actualiza el flag en la sesión y lo persiste.
    await user.click(screen.getByText('complete-onboarding'));
    expect(screen.getByTestId('user-profile-completed').textContent).toBe('true');
    expect(mockAuthService.saveSession).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 1, profileCompleted: true }),
    );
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

  it('updateSessionUser mantiene identidad referencial estable evitando ciclos de renderizado', async () => {
    let capturedFirst: unknown;
    let capturedSecond: unknown;

    function IdentityChecker() {
      const { updateSessionUser, establishSession } = useAuth();
      if (!capturedFirst) {
        capturedFirst = updateSessionUser;
      } else {
        capturedSecond = updateSessionUser;
      }
      return (
        <button
          onClick={() =>
            establishSession({
              id: 1,
              fullName: 'User',
              email: 'u@example.com',
              token: 't',
            })
          }
        >
          trigger-rerender
        </button>
      );
    }

    render(
      <AuthProvider>
        <IdentityChecker />
      </AuthProvider>,
    );

    const user = userEvent.setup();
    await user.click(screen.getByText('trigger-rerender'));

    expect(capturedFirst).toBeDefined();
    expect(capturedSecond).toBe(capturedFirst);
  });

  describe('soporte de roles duales (specs/04-dual-role-frontend)', () => {
    it('login con un solo rol persiste la sesión inmediatamente (user no es null, pendingRoleSelection es null)', async () => {
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'CLIENT',
        roles: ['CLIENT'],
      });

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      await user.click(screen.getByText('login'));

      await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
      expect(screen.getByTestId('user-name').textContent).toBe('Juan Pérez');
      expect(screen.getByTestId('user-role').textContent).toBe('CLIENT');
      expect(screen.getByTestId('pending-roles').textContent).toBe('sin-pending');
      expect(mockAuthService.saveSession).toHaveBeenCalledTimes(1);
    });

    it('login con dos roles (roles: ["CLIENT", "PROFESSIONAL"]) no persiste la sesión (user sigue null, isAuthenticated false, pendingRoleSelection contiene la respuesta)', async () => {
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      await user.click(screen.getByText('login'));

      await waitFor(() =>
        expect(screen.getByTestId('pending-roles').textContent).toBe('CLIENT,PROFESSIONAL'),
      );
      expect(screen.getByTestId('is-authenticated').textContent).toBe('false');
      expect(screen.getByTestId('user-name').textContent).toBe('invitado');
      expect(mockAuthService.saveSession).not.toHaveBeenCalled();
    });

    it('selectRole("CLIENT") después de un login dual llama a switch-role y persiste la sesión con el rol sincronizado', async () => {
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'PROFESSIONAL',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });
      mockAuthService.switchRole.mockResolvedValueOnce({
        token: 'jwt-client-token',
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
        message: 'Rol activo actualizado correctamente',
      });

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      await user.click(screen.getByText('login'));
      await waitFor(() =>
        expect(screen.getByTestId('pending-roles').textContent).toBe('CLIENT,PROFESSIONAL'),
      );

      await user.click(screen.getByText('select-role-client'));

      await waitFor(() => expect(screen.getByTestId('is-authenticated').textContent).toBe('true'));
      // La elección se sincroniza con el backend (users.role alimenta los guards).
      expect(mockAuthService.switchRole).toHaveBeenCalledWith('CLIENT');
      expect(screen.getByTestId('user-role').textContent).toBe('CLIENT');
      expect(screen.getByTestId('pending-roles').textContent).toBe('sin-pending');
      expect(mockAuthService.saveSession).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'CLIENT',
          roles: ['CLIENT', 'PROFESSIONAL'],
          // El token devuelto por switch-role reemplaza al del login y queda activo.
          token: 'jwt-client-token',
        }),
      );
      expect(getAuthToken()).toBe('jwt-client-token');
    });

    it('selectRole("PROFESSIONAL") después de un login dual llama a switch-role con PROFESSIONAL y persiste ese rol', async () => {
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });
      mockAuthService.switchRole.mockResolvedValueOnce({
        token: 'jwt-pro-token',
        role: 'PROFESSIONAL',
        roles: ['CLIENT', 'PROFESSIONAL'],
        message: 'Rol activo actualizado correctamente',
      });

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      await user.click(screen.getByText('login'));
      await waitFor(() =>
        expect(screen.getByTestId('pending-roles').textContent).toBe('CLIENT,PROFESSIONAL'),
      );

      await user.click(screen.getByText('select-role-pro'));

      await waitFor(() => expect(screen.getByTestId('user-role').textContent).toBe('PROFESSIONAL'));
      expect(mockAuthService.switchRole).toHaveBeenCalledWith('PROFESSIONAL');
      expect(mockAuthService.saveSession).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'PROFESSIONAL',
          token: 'jwt-pro-token',
        }),
      );
    });

    it('si el switch-role falla, selectRole no persiste la sesión y mantiene el modal pendiente', async () => {
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'PROFESSIONAL',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });
      mockAuthService.switchRole.mockRejectedValueOnce(new Error('ROLE_NOT_ASSIGNED'));

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      await user.click(screen.getByText('login'));
      await waitFor(() =>
        expect(screen.getByTestId('pending-roles').textContent).toBe('CLIENT,PROFESSIONAL'),
      );

      await user.click(screen.getByText('select-role-client'));
      await waitFor(() =>
        expect(screen.getByTestId('pending-roles').textContent).toBe('CLIENT,PROFESSIONAL'),
      );

      expect(screen.getByTestId('is-authenticated').textContent).toBe('false');
      expect(screen.getByTestId('user-name').textContent).toBe('invitado');
      expect(mockAuthService.saveSession).not.toHaveBeenCalled();
    });

    it('switchRole llama a authService.switchRole, actualiza el token y el rol en la sesión', async () => {
      const activeSession: UserSession = {
        ...mockLoginResponse,
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
        profilePhotoUrl: null,
        authenticatedAt: Date.now(),
      };
      mockAuthService.getStoredSession.mockReturnValue(activeSession);
      mockAuthService.switchRole.mockResolvedValueOnce({
        token: 'jwt-new-pro-token',
        role: 'PROFESSIONAL',
        roles: ['CLIENT', 'PROFESSIONAL'],
        message: 'Rol cambiado exitosamente',
      });

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );
      expect(screen.getByTestId('user-role').textContent).toBe('CLIENT');

      await user.click(screen.getByText('switch-to-pro'));

      await waitFor(() => expect(screen.getByTestId('user-role').textContent).toBe('PROFESSIONAL'));
      expect(mockAuthService.switchRole).toHaveBeenCalledWith('PROFESSIONAL');
      expect(mockAuthService.saveSession).toHaveBeenCalledWith(
        expect.objectContaining({
          token: 'jwt-new-pro-token',
          role: 'PROFESSIONAL',
          roles: ['CLIENT', 'PROFESSIONAL'],
        }),
      );
      expect(getAuthToken()).toBe('jwt-new-pro-token');
    });

    it('hidratación con rol ADMIN no consulta perfil profesional ni de cliente', async () => {
      const adminSession: UserSession = {
        ...mockLoginResponse,
        profilePhotoUrl: null,
        role: 'ADMIN',
        roles: ['ADMIN'],
        authenticatedAt: Date.now(),
      };
      mockAuthService.getStoredSession.mockReturnValue(adminSession);

      renderWithProvider();

      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      expect(screen.getByTestId('user-role').textContent).toBe('ADMIN');
      expect(mockGetMyProfessionalProfile).not.toHaveBeenCalled();
      expect(mockGetMyClientProfile).not.toHaveBeenCalled();
    });

    it('login con rol ADMIN persiste la sesión directamente sin pendingRoleSelection', async () => {
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'ADMIN',
        roles: ['ADMIN'],
      });

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );

      await user.click(screen.getByText('login'));

      await waitFor(() => expect(screen.getByTestId('user-role').textContent).toBe('ADMIN'));
      expect(screen.getByTestId('pending-roles').textContent).toBe('sin-pending');
      expect(mockAuthService.saveSession).toHaveBeenCalledWith(
        expect.objectContaining({
          role: 'ADMIN',
          roles: ['ADMIN'],
        }),
      );
    });

    it('switchRole cuando el rol activo es ADMIN es un no-op y no llama a authService.switchRole', async () => {
      const adminSession: UserSession = {
        ...mockLoginResponse,
        profilePhotoUrl: null,
        role: 'ADMIN',
        roles: ['ADMIN'],
        authenticatedAt: Date.now(),
      };
      mockAuthService.getStoredSession.mockReturnValue(adminSession);

      renderWithProvider();

      const user = userEvent.setup();
      await waitFor(() =>
        expect(screen.getByTestId('is-initializing').textContent).toBe('false'),
      );
      expect(screen.getByTestId('user-role').textContent).toBe('ADMIN');

      await user.click(screen.getByText('switch-to-pro'));

      expect(mockAuthService.switchRole).not.toHaveBeenCalled();
      expect(screen.getByTestId('user-role').textContent).toBe('ADMIN');
    });
  });

  describe('intercepción y eventos de cuenta sancionada', () => {
    it('evento de sanción ejecuta logout y navega a /login con replace', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: ['CLIENT'],
      });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <AuthProvider>
            <AuthProbe />
            <Routes>
              <Route path="/dashboard" element={<p>marcador-dashboard</p>} />
              <Route path="/login" element={<p>marcador-login</p>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      );

      await waitFor(() =>
        expect(screen.getByTestId('is-authenticated').textContent).toBe('true'),
      );

      // Despacha el evento emitido por el interceptor de apiClient
      window.dispatchEvent(
        new CustomEvent(SANCTION_EVENT_NAME, {
          detail: { code: 'ACCOUNT_BANNED', message: 'Cuenta suspendida' },
        }),
      );

      await waitFor(() => {
        expect(screen.getByTestId('is-authenticated').textContent).toBe('false');
      });
      expect(mockAuthService.clearSession).toHaveBeenCalled();
      expect(await screen.findByText('marcador-login')).toBeInTheDocument();
    });

    it('el listener de sanciones se da de baja al desmontar AuthProvider', () => {
      const initialCount = getSanctionListenerCount();

      const { unmount } = render(
        <MemoryRouter>
          <AuthProvider>
            <AuthProbe />
          </AuthProvider>
        </MemoryRouter>,
      );

      expect(getSanctionListenerCount()).toBe(initialCount + 1);

      unmount();

      expect(getSanctionListenerCount()).toBe(initialCount);
    });

    it('ciclo completo: sanción -> logout -> nuevo login -> nueva sanción vuelve a cortar la sesión', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: ['CLIENT'],
      });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <AuthProvider>
            <AuthProbe />
            <Routes>
              <Route path="/dashboard" element={<p>marcador-dashboard</p>} />
              <Route path="/login" element={<p>marcador-login</p>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      );

      await waitFor(() =>
        expect(screen.getByTestId('is-authenticated').textContent).toBe('true'),
      );

      // 1. Primera sanción
      window.dispatchEvent(
        new CustomEvent(SANCTION_EVENT_NAME, {
          detail: { code: 'ACCOUNT_RESTRICTED', message: 'Restringido' },
        }),
      );

      await waitFor(() =>
        expect(screen.getByTestId('is-authenticated').textContent).toBe('false'),
      );
      expect(await screen.findByText('marcador-login')).toBeInTheDocument();

      // 2. Nuevo login exitoso (restablece sesión y semáforo con persist)
      mockAuthService.login.mockResolvedValueOnce({
        ...mockLoginResponse,
        role: 'CLIENT',
        roles: ['CLIENT'],
      });

      const user = userEvent.setup();
      await user.click(screen.getByText('login'));

      await waitFor(() =>
        expect(screen.getByTestId('is-authenticated').textContent).toBe('true'),
      );

      // 3. Segunda sanción: vuelve a desalojar y cerrar sesión
      window.dispatchEvent(
        new CustomEvent(SANCTION_EVENT_NAME, {
          detail: { code: 'ACCOUNT_BANNED', message: 'Baneado' },
        }),
      );

      await waitFor(() =>
        expect(screen.getByTestId('is-authenticated').textContent).toBe('false'),
      );
    });
  });
});

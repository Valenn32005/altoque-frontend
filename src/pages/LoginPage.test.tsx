import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginPage } from './LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import { SANCTION_NOTICE_STORAGE_KEY } from '../services/apiClient';
import { DASHBOARD_PATH } from '../constants/routes';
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
    },
  };
});

const mockAuthService = authService as unknown as {
  getStoredSession: ReturnType<typeof vi.fn>;
  login: ReturnType<typeof vi.fn>;
};

const storedSession: UserSession = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token',
  authenticatedAt: 1700000000000,
};

const loginResponse: LoginResponse = {
  id: 1,
  fullName: 'Juan Pérez',
  email: 'usuario@ejemplo.com',
  profilePhotoUrl: null,
  token: 'jwt-token',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <LoginPage />
        <Routes>
          <Route path="/" element={<p>marcador-home</p>} />
          <Route path={DASHBOARD_PATH} element={<p>marcador-dashboard</p>} />
          <Route path="/admin" element={<p>marcador-admin</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('renderiza el formulario, el separador y el botón de Google', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    renderPage();

    await waitFor(() =>
      expect(screen.getByLabelText(/Correo electrónico/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/O continúa con/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continuar con Google/i })).toBeInTheDocument();
  });

  it('redirige al Dashboard si ya hay una sesión activa (FR-014)', async () => {
    mockAuthService.getStoredSession.mockReturnValue(storedSession);

    renderPage();

    expect(await screen.findByText('marcador-dashboard')).toBeInTheDocument();
  });

  it('vuelve a /verificar-identidad tras iniciar sesión un Profesional (US 34, FR-004)', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      ...storedSession,
      role: 'PROFESSIONAL',
      roles: ['PROFESSIONAL'],
    });

    // LoginPage vive en su propia ruta: al navegar se desmonta, como en la app real.
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: '/verificar-identidad' } }]}
      >
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path={DASHBOARD_PATH} element={<p>marcador-dashboard</p>} />
            <Route path="/verificar-identidad" element={<p>marcador-verificacion</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('marcador-verificacion')).toBeInTheDocument();
  });

  it('redirige a /admin si ya hay una sesión activa con rol ADMIN', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      ...storedSession,
      role: 'ADMIN',
      roles: ['ADMIN'],
    });

    renderPage();

    expect(await screen.findByText('marcador-admin')).toBeInTheDocument();
  });

  it('navega al Dashboard después de iniciar sesión correctamente', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);
    mockAuthService.login.mockResolvedValueOnce(loginResponse);

    renderPage();

    fireEvent.change(await screen.findByLabelText(/Correo electrónico/i), {
      target: { value: 'usuario@ejemplo.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Password123#' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(await screen.findByText('marcador-dashboard')).toBeInTheDocument();
    expect(mockAuthService.login).toHaveBeenCalledWith({
      email: 'usuario@ejemplo.com',
      password: 'Password123#',
    });
  });

  it('navega a /admin después de iniciar sesión correctamente como ADMIN', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);
    mockAuthService.login.mockImplementation(async () => {
      const resp = {
        ...loginResponse,
        role: 'ADMIN',
        roles: ['ADMIN'],
      };
      mockAuthService.getStoredSession.mockReturnValue(resp);
      return resp;
    });

    renderPage();

    fireEvent.change(await screen.findByLabelText(/Correo electrónico/i), {
      target: { value: 'admin@altoque.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Password123#' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(await screen.findByText('marcador-admin')).toBeInTheDocument();
  });

  it('renderiza la estructura modal accesible con role="dialog"', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    renderPage();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'login-title');
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('navega a "/" al hacer clic en el botón "×" de cerrar', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    renderPage();

    const closeButton = await screen.findByRole('button', { name: /Cerrar/i });
    fireEvent.click(closeButton);

    expect(await screen.findByText('marcador-home')).toBeInTheDocument();
  });

  it('navega a "/" al presionar la tecla Escape', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    renderPage();

    await screen.findByRole('dialog');
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(await screen.findByText('marcador-home')).toBeInTheDocument();
  });

  it('navega a "/" al hacer clic en el overlay exterior', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    const { container } = renderPage();

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const overlay = container.firstElementChild as HTMLElement;
    fireEvent.click(overlay);

    expect(await screen.findByText('marcador-home')).toBeInTheDocument();
  });

  it('no cierra el modal si se hace clic dentro del contenedor', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);

    renderPage();

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(dialog);

    expect(screen.queryByText('marcador-home')).not.toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it('consume el aviso flash de sanción desde sessionStorage y lo muestra una sola vez', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);
    sessionStorage.setItem(
      SANCTION_NOTICE_STORAGE_KEY,
      JSON.stringify({
        code: 'ACCOUNT_BANNED',
        message: 'Tu cuenta fue suspendida de forma permanente por un administrador.',
      }),
    );

    renderPage();

    expect(
      await screen.findByText('Tu cuenta fue suspendida de forma permanente por un administrador.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Cuenta suspendida')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Reenviar correo de activación/i }),
    ).not.toBeInTheDocument();

    // Debe eliminarse inmediatamente de sessionStorage para que sea de un solo uso
    expect(sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY)).toBeNull();
  });

  it('un JSON corrupto en sessionStorage se ignora, se elimina y no rompe la página', async () => {
    mockAuthService.getStoredSession.mockReturnValue(null);
    sessionStorage.setItem(SANCTION_NOTICE_STORAGE_KEY, '{ json-invalido-corrupto');

    renderPage();

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByText('Cuenta suspendida')).not.toBeInTheDocument();
    expect(sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY)).toBeNull();
  });
});

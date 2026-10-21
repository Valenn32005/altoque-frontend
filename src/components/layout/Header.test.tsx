import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Header } from './Header';
import { AuthProvider } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import type { LoginResponse, UserSession } from '../../types/auth';

vi.mock('../../services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn(),
    getMyProfessionalProfile: vi.fn().mockRejectedValue(new Error('not professional')),
  },
}));

vi.mock('../../services/clientProfile', () => ({
  clientProfileService: {
    getMyClientProfile: vi.fn().mockRejectedValue(new Error('not client')),
  },
}));

vi.mock('../../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/authService')>();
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

/** Renderiza el Header con un Router de prueba que expone marcadores por ruta. */
function renderHeader(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Header />
        <Routes>
          <Route path="/login" element={<p>marcador-login</p>} />
          <Route path="/registro" element={<p>marcador-registro</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Header · estructura y navegación', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('ofrece únicamente el acceso “Crear cuenta” al selector de rol', () => {
    renderHeader();

    expect(
      screen.queryByRole('link', { name: 'Registrarme como profesional' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Soy profesional')).not.toBeInTheDocument();

    const client = screen.getByRole('link', { name: 'Crear cuenta' });
    expect(client).toHaveAttribute('href', '/registro');
  });

  it('navega a /registro al hacer clic en "Crear cuenta"', async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole('link', { name: 'Crear cuenta' }));

    expect(await screen.findByText('marcador-registro')).toBeInTheDocument();
  });
});

describe('Header · visitante', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockAuthService.getStoredSession.mockReturnValue(null);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('muestra el botón "Iniciar Sesión" y oculta el logout', async () => {
    renderHeader();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: /Cerrar Sesión/i })).not.toBeInTheDocument();
  });

  it('navega a /login al hacer clic en "Iniciar Sesión"', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: /Iniciar Sesión/i }));

    expect(await screen.findByText('marcador-login')).toBeInTheDocument();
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
    expect(screen.queryByRole('link', { name: 'Ver mi perfil' })).not.toBeInTheDocument();
  });

  it('muestra "Ver mi perfil" con el id público cuando el usuario es profesional', async () => {
    const professionalId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
    mockAuthService.getStoredSession.mockReturnValue({
      ...storedSession,
      role: 'PROFESSIONAL',
      professionalId,
    });

    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Ver mi perfil' })).toHaveAttribute(
      'href',
      `/profesionales/${professionalId}`,
    );
  });

  it('usa /profesionales/me cuando el profesional no tiene id público en la sesión', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      ...storedSession,
      role: 'PROFESSIONAL',
      professionalId: null,
    });

    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Ver mi perfil' })).toHaveAttribute(
      'href',
      '/profesionales/me',
    );
  });

  it('muestra "Ver mi perfil" apuntando a /clientes/me cuando el usuario es cliente', async () => {
    mockAuthService.getStoredSession.mockReturnValue({
      ...storedSession,
      role: 'CLIENT',
      professionalId: null,
    });

    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Ver mi perfil' })).toHaveAttribute(
      'href',
      '/clientes/me',
    );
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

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
      switchRole: vi.fn(),
    },
  };
});

const mockAuthService = authService as unknown as {
  getStoredSession: ReturnType<typeof vi.fn>;
  clearSession: ReturnType<typeof vi.fn>;
  saveSession: ReturnType<typeof vi.fn>;
  switchRole: ReturnType<typeof vi.fn>;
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
function renderHeader(
  initialPath = '/',
  variant: 'public' | 'client' = 'public',
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <Header variant={variant} />
        <Routes>
          <Route path="/" element={<p>marcador-inicio</p>} />
          <Route path="/login" element={<p>marcador-login</p>} />
          <Route path="/registro" element={<p>marcador-registro</p>} />
          <Route path="/mi-perfil" element={<p>marcador-mi-perfil</p>} />
          <Route path="/mi-perfil/editar" element={<p>marcador-editar-perfil</p>} />
          <Route path="/admin" element={<p>marcador-admin</p>} />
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

  it('usa el azul público por defecto', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toHaveClass('bg-brand-blue');
  });

  it('no muestra la flecha de volver en la portada ni en el login', () => {
    const { unmount } = renderHeader('/');
    expect(screen.queryByRole('button', { name: 'Volver' })).not.toBeInTheDocument();
    unmount();

    renderHeader('/login');
    expect(screen.queryByRole('button', { name: 'Volver' })).not.toBeInTheDocument();
  });

  it('muestra la flecha de volver en las demás pantallas públicas y, sin historial, lleva a la portada', async () => {
    const user = userEvent.setup();
    renderHeader('/registro');

    await user.click(screen.getByRole('button', { name: 'Volver' }));

    expect(await screen.findByText('marcador-inicio')).toBeInTheDocument();
  });

  it('aplica el verde de la identidad de cliente con variant="client"', () => {
    renderHeader('/mi-perfil/editar', 'client');

    expect(screen.getByRole('banner')).toHaveClass('bg-brand-green');
    expect(screen.getByRole('banner')).not.toHaveClass('bg-brand-blue');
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

  it('muestra el botón "Iniciar Sesión" y oculta cualquier elemento del menú de usuario', async () => {
    renderHeader();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Mi perfil' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Editar perfil' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Cerrar sesión/i })).not.toBeInTheDocument();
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

  it('muestra el botón de usuario con avatar y nombre, y despliega el menú con opciones', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    const menuButton = screen.getByRole('button', { name: /Menú de Juan Pérez/i });
    expect(menuButton).toHaveAttribute('aria-haspopup', 'menu');
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(menuButton);

    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu', { name: 'Menú de usuario' });
    expect(menu).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Mi perfil' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Editar perfil' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Iniciar Sesión/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Crear cuenta' })).not.toBeInTheDocument();
  });

  it('no muestra el acceso a "Crear cuenta" cuando el usuario está autenticado', async () => {
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'Crear cuenta' })).not.toBeInTheDocument();
  });

  it('limpia la sesión al seleccionar "Cerrar sesión" dentro del menú', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }));

    expect(mockAuthService.clearSession).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toBeInTheDocument();
  });

  it('navega a /mi-perfil y cierra el menú al hacer clic en "Mi perfil"', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

    const miPerfilLink = screen.getByRole('menuitem', { name: 'Mi perfil' });
    await user.click(miPerfilLink);

    expect(await screen.findByText('marcador-mi-perfil')).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('navega a /mi-perfil/editar y cierra el menú al hacer clic en "Editar perfil"', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

    const editPerfilLink = screen.getByRole('menuitem', { name: 'Editar perfil' });
    await user.click(editPerfilLink);

    expect(await screen.findByText('marcador-editar-perfil')).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('cierra el menú al presionar Escape y devuelve el foco al botón de usuario', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    const menuButton = screen.getByRole('button', { name: /Menú de Juan Pérez/i });
    await user.click(menuButton);

    expect(screen.getByRole('menu')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
  });

  it('cierra el menú al hacer clic fuera', async () => {
    const user = userEvent.setup();
    renderHeader();

    await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
    const menuButton = screen.getByRole('button', { name: /Menú de Juan Pérez/i });
    await user.click(menuButton);

    expect(screen.getByRole('menu')).toBeInTheDocument();

    await user.click(screen.getByText('Inicio'));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  describe('conmutación de rol dual (specs/04-dual-role-frontend)', () => {
    it('muestra "Cambiar a Profesional" cuando el usuario tiene roles duales y rol activo CLIENT', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });

      renderHeader();

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      expect(
        screen.getByRole('menuitem', { name: 'Cambiar a Profesional' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('menuitem', { name: 'Cambiar a Cliente' }),
      ).not.toBeInTheDocument();
    });

    it('muestra "Cambiar a Cliente" cuando el usuario tiene roles duales y rol activo PROFESSIONAL', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'PROFESSIONAL',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });

      renderHeader();

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      expect(
        screen.getByRole('menuitem', { name: 'Cambiar a Cliente' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('menuitem', { name: 'Cambiar a Profesional' }),
      ).not.toBeInTheDocument();
    });

    it('llama a switchRole con "PROFESSIONAL" al hacer clic en "Cambiar a Profesional"', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: ['CLIENT', 'PROFESSIONAL'],
      });
      mockAuthService.switchRole.mockResolvedValueOnce({
        token: 'new-pro-token',
        role: 'PROFESSIONAL',
        roles: ['CLIENT', 'PROFESSIONAL'],
        message: 'Rol cambiado exitosamente',
      });

      renderHeader('/mi-perfil');

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      const switchBtn = screen.getByRole('menuitem', { name: 'Cambiar a Profesional' });
      await user.click(switchBtn);

      await waitFor(() => {
        expect(mockAuthService.switchRole).toHaveBeenCalledWith('PROFESSIONAL');
      });
      expect(await screen.findByText('marcador-inicio')).toBeInTheDocument();
    });

    it('no muestra opción de cambio de rol cuando el usuario tiene un solo rol o no tiene roles', async () => {
      // Caso 1: Un solo rol en arreglo roles
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: ['CLIENT'],
      });

      const { unmount } = renderHeader();

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      expect(
        screen.queryByRole('menuitem', { name: /Cambiar a/i }),
      ).not.toBeInTheDocument();

      unmount();

      // Caso 2: Sesión legada sin propiedad roles
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: undefined,
      });

      renderHeader();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      expect(
        screen.queryByRole('menuitem', { name: /Cambiar a/i }),
      ).not.toBeInTheDocument();
    });

    it('el menú del CLIENT solo ofrece Mi perfil, Editar perfil y Cerrar sesión', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'CLIENT',
        roles: ['CLIENT'],
      });

      renderHeader();

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
        'Mi perfil',
        'Editar perfil',
        'Cerrar sesión',
      ]);
    });

    it('no muestra "Mis Favoritos" en el menú para usuarios con rol PROFESSIONAL', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'PROFESSIONAL',
        roles: ['PROFESSIONAL'],
      });

      renderHeader();

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      expect(
        screen.queryByRole('menuitem', { name: 'Mis Favoritos' }),
      ).not.toBeInTheDocument();
    });

    it('para un usuario ADMIN muestra únicamente "Panel de administración" y "Cerrar sesión"', async () => {
      mockAuthService.getStoredSession.mockReturnValue({
        ...storedSession,
        role: 'ADMIN',
        roles: ['ADMIN'],
      });

      renderHeader();

      const user = userEvent.setup();
      await waitFor(() => expect(screen.getByText('Juan Pérez')).toBeInTheDocument());
      await user.click(screen.getByRole('button', { name: /Menú de Juan Pérez/i }));

      const adminLink = screen.getByRole('menuitem', { name: 'Panel de administración' });
      expect(adminLink).toBeInTheDocument();
      expect(adminLink).toHaveAttribute('href', '/admin');

      expect(screen.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument();

      expect(screen.queryByRole('menuitem', { name: 'Mi perfil' })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: 'Editar perfil' })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: 'Mis Favoritos' })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: 'Mis cotizaciones' })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /Cambiar a/i })).not.toBeInTheDocument();

      await user.click(adminLink);
      expect(screen.getByText('marcador-admin')).toBeInTheDocument();
    });
  });
});

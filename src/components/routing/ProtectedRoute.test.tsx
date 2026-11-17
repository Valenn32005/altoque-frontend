import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from './ProtectedRoute';
import type { UserRole, UserSession } from '../../types/auth';

const mockLogout = vi.fn();
let mockAuthValue = {
  user: null as UserSession | null,
  isAuthenticated: false,
  isInitializing: false,
  logout: mockLogout,
};

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => mockAuthValue,
}));

function createSession(role?: UserRole): UserSession {
  const session: UserSession = {
    id: 1,
    fullName: 'Usuario Prueba',
    email: 'test@ejemplo.com',
    profilePhotoUrl: null,
    token: 'jwt-token',
    authenticatedAt: Date.now(),
  };
  if (role !== undefined) {
    session.role = role;
  }
  return session;
}

function renderProtected(
  allowedRoles?: readonly UserRole[],
  children?: React.ReactNode,
  initialPath = '/protegida',
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route
          path="/protegida"
          element={
            <ProtectedRoute allowedRoles={allowedRoles}>
              {children ?? <div>Contenido Protegido</div>}
            </ProtectedRoute>
          }
        />
        <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
          <Route path="/outlet" element={<div>Contenido en Outlet</div>} />
        </Route>
        <Route path="/login" element={<div>Página de Login</div>} />
        <Route path="/admin" element={<div>Panel de Administración</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthValue = {
      user: null,
      isAuthenticated: false,
      isInitializing: false,
      logout: mockLogout,
    };
  });

  it('muestra estado de carga sin redirigir mientras isInitializing sea true', () => {
    mockAuthValue = {
      user: null,
      isAuthenticated: false,
      isInitializing: true,
      logout: mockLogout,
    };

    renderProtected();

    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
    expect(screen.queryByText('Página de Login')).not.toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('conserva la ruta pedida en el estado al redirigir a /login (US 34, FR-004)', () => {
    function LoginProbe() {
      const location = useLocation();
      return <p>from:{String((location.state as { from?: string } | null)?.from)}</p>;
    }
    render(
      <MemoryRouter initialEntries={['/verificar-identidad']}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route
            path="/verificar-identidad"
            element={
              <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
                <p>Contenido Protegido</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('from:/verificar-identidad')).toBeInTheDocument();
  });

  it('redirige a /login cuando no hay sesión activa y ya terminó de inicializar', () => {
    mockAuthValue = {
      user: null,
      isAuthenticated: false,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected();

    expect(screen.getByText('Página de Login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('muestra aviso de re-login ante sesión activa con role undefined y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    mockAuthValue = {
      user: createSession(undefined),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['CLIENT']);

    expect(
      screen.getByRole('heading', {
        name: 'Para ver tu perfil necesitamos que vuelvas a iniciar sesión',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();

    const loginButton = screen.getByRole('button', { name: 'Iniciar sesión' });
    await user.click(loginButton);

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Página de Login')).toBeInTheDocument();
  });

  it('muestra aviso de permiso denegado cuando el rol no está en allowedRoles', () => {
    mockAuthValue = {
      user: createSession('CLIENT'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['PROFESSIONAL']);

    expect(
      screen.getByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
    expect(screen.queryByText('Página de Login')).not.toBeInTheDocument();
  });

  it('renderiza el contenido cuando el rol del usuario está permitido', () => {
    mockAuthValue = {
      user: createSession('PROFESSIONAL'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['PROFESSIONAL']);

    expect(screen.getByText('Contenido Protegido')).toBeInTheDocument();
  });

  it('permite el acceso a cualquier rol definido cuando allowedRoles es omitido', () => {
    mockAuthValue = {
      user: createSession('CLIENT'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(undefined);

    expect(screen.getByText('Contenido Protegido')).toBeInTheDocument();
  });

  it('renderiza un Outlet cuando no se pasan children directamente', () => {
    mockAuthValue = {
      user: createSession('CLIENT'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['CLIENT'], undefined, '/outlet');

    expect(screen.getByText('Contenido en Outlet')).toBeInTheDocument();
  });

  it('permite el acceso a un ADMIN cuando allowedRoles incluye ADMIN', () => {
    mockAuthValue = {
      user: createSession('ADMIN'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['ADMIN']);

    expect(screen.getByText('Contenido Protegido')).toBeInTheDocument();
  });

  it('redirige a /admin cuando un ADMIN intenta acceder a una ruta que no admite ADMIN', () => {
    mockAuthValue = {
      user: createSession('ADMIN'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['CLIENT']);

    expect(screen.getByText('Panel de Administración')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('redirige a /admin cuando un ADMIN intenta acceder a una ruta protegida general sin allowedRoles', () => {
    mockAuthValue = {
      user: createSession('ADMIN'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(undefined);

    expect(screen.getByText('Panel de Administración')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('muestra aviso de permiso denegado cuando un CLIENT intenta acceder a una ruta solo para ADMIN', () => {
    mockAuthValue = {
      user: createSession('CLIENT'),
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };

    renderProtected(['ADMIN']);

    expect(
      screen.getByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });
  it('con requireCompletedProfile redirige al dashboard mientras el onboarding esté pendiente', () => {
    mockAuthValue = {
      user: { ...createSession('PROFESSIONAL'), profileCompleted: false },
      isAuthenticated: true,
      isInitializing: false,
      logout: mockLogout,
    };
    render(
      <MemoryRouter initialEntries={['/planes']}>
        <Routes>
          <Route
            path="/planes"
            element={
              <ProtectedRoute allowedRoles={['PROFESSIONAL']} requireCompletedProfile>
                <div>Planes</div>
              </ProtectedRoute>
            }
          />
          <Route path="/dashboard" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('Planes')).not.toBeInTheDocument();
  });
});

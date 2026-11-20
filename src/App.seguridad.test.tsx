import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { AuthProvider } from './context/AuthContext';
import { authService } from './services/authService';
import type { UserRole, UserSession } from './types/auth';

// La hidratación del AuthProvider dispara estas tres consultas: sin los mocks
// el test queda esperando respuestas de red que nunca llegan.
vi.mock('./services/authService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./services/authService')>();
  return {
    ...actual,
    authService: {
      ...actual.authService,
      getStoredSession: vi.fn(),
      saveSession: vi.fn(),
      clearSession: vi.fn(),
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      switchRole: vi.fn(),
    },
  };
});

vi.mock('./services/professionalService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./services/professionalService')>();
  return {
    ...actual,
    professionalService: {
      ...actual.professionalService,
      getMyProfessionalProfile: vi
        .fn()
        .mockRejectedValue(new Error('Sin perfil profesional')),
    },
  };
});

vi.mock('./services/clientProfile', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('./services/clientProfile')>();
  return {
    ...actual,
    clientProfileService: {
      ...actual.clientProfileService,
      getMyClientProfile: vi
        .fn()
        .mockRejectedValue(new Error('Sin perfil de cliente')),
    },
  };
});

// Marcadores: estos tests verifican la tabla de rutas y los guards, no el
// contenido de cada pantalla (que ya tiene sus propios tests colocated).
vi.mock('./pages/HomePage', () => ({
  HomePage: () => <p>marcador-inicio-publico</p>,
}));
vi.mock('./pages/DashboardPage', () => ({
  DashboardPage: () => <p>marcador-dashboard</p>,
}));
vi.mock('./pages/admin/AdminDashboardPage', () => ({
  AdminDashboardPage: () => <p>marcador-panel-admin</p>,
}));
vi.mock('./pages/PlansPage', () => ({
  PlansPage: () => <p>marcador-planes</p>,
}));
vi.mock('./pages/IdentityVerificationPage', () => ({
  IdentityVerificationPage: () => <p>marcador-verificacion-identidad</p>,
}));

const mockedGetStoredSession = vi.mocked(authService.getStoredSession);

function sessionFor(role: UserRole): UserSession {
  return {
    id: role === 'ADMIN' ? 999 : role === 'PROFESSIONAL' ? 202 : 101,
    fullName: 'Usuario de prueba',
    email: `${role.toLowerCase()}@ejemplo.com`,
    profilePhotoUrl: null,
    professionalProfileImageUrl: null,
    profileCompleted: true,
    role,
    roles: [role],
    token: `jwt-token-${role}`,
    authenticatedAt: Date.now(),
  };
}

function renderRoutes(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Seguridad de rutas · visitantes sin sesión', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    mockedGetStoredSession.mockReturnValue(null);
  });

  it.each([
    '/dashboard',
    '/planes',
    '/metricas',
    '/mis-cotizaciones',
    '/mis-trabajos',
    '/mi-historial',
    '/verificar-identidad',
    '/chat',
    '/notificaciones',
    '/buscar',
    '/admin',
    '/admin/reportes',
    '/admin/verificaciones',
    '/admin/disputas',
    '/admin/bugs',
    '/admin/configuracion',
  ])(
    'la ruta protegida %s redirige a /login cuando no hay sesión',
    async (ruta) => {
      renderRoutes(ruta);

      expect(
        await screen.findByRole('heading', { name: 'Iniciar sesión' })
      ).toBeInTheDocument();
      expect(screen.getByText('marcador-inicio-publico')).toBeInTheDocument();
    }
  );
});

describe('Seguridad de rutas · roles no autorizados', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it.each([
    ['CLIENT', '/planes'],
    ['CLIENT', '/metricas'],
    ['PROFESSIONAL', '/buscar'],
    ['CLIENT', '/verificar-identidad'],
    ['PROFESSIONAL', '/admin'],
    ['CLIENT', '/admin/reportes'],
    ['CLIENT', '/mis-cotizaciones'],
  ] as const)(
    'un %s que intenta entrar en %s ve el aviso de permiso denegado',
    async (rol, ruta) => {
      mockedGetStoredSession.mockReturnValue(sessionFor(rol));

      renderRoutes(ruta);

      expect(
        await screen.findByRole('heading', {
          name: 'No tenés permiso para ver esta página',
        })
      ).toBeInTheDocument();
      expect(
        screen.getByText('Esta sección no corresponde a tu tipo de cuenta.')
      ).toBeInTheDocument();
    }
  );
});

describe('Seguridad de rutas · roles autorizados', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it.each([
    ['PROFESSIONAL', '/planes', 'marcador-planes'],
    ['PROFESSIONAL', '/verificar-identidad', 'marcador-verificacion-identidad'],
    ['ADMIN', '/admin', 'marcador-panel-admin'],
    ['CLIENT', '/dashboard', 'marcador-dashboard'],
  ] as const)(
    'un %s con sesión puede acceder a %s',
    async (rol, ruta, marcador) => {
      mockedGetStoredSession.mockReturnValue(sessionFor(rol));

      renderRoutes(ruta);

      expect(await screen.findByText(marcador)).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', {
          name: 'No tenés permiso para ver esta página',
        })
      ).not.toBeInTheDocument();
    }
  );

  it('un CLIENT autenticado que vuelve a /login es redirigido al dashboard', async () => {
    mockedGetStoredSession.mockReturnValue(sessionFor('CLIENT'));

    renderRoutes('/login');

    expect(await screen.findByText('marcador-dashboard')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Iniciar sesión' })
    ).not.toBeInTheDocument();
  });

  it('un ADMIN autenticado que vuelve a /login es redirigido al panel de administración', async () => {
    mockedGetStoredSession.mockReturnValue(sessionFor('ADMIN'));

    renderRoutes('/login');

    expect(await screen.findByText('marcador-panel-admin')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Iniciar sesión' })
    ).not.toBeInTheDocument();
  });
});

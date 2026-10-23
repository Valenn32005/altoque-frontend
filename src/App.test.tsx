import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import App, { AppRoutes } from './App';
import { AuthProvider } from './context/AuthContext';
import { SESSION_STORAGE_KEY } from './services/apiClient';

vi.mock('./services/health', () => ({
  healthService: {
    getHealthStatus: vi.fn().mockResolvedValue({
      status: 'UP',
      timestamp: '2026-10-15T22:30:00Z',
      version: '1.0.0',
      components: { database: { status: 'UP' } },
    }),
  },
}));

vi.mock('./services/clientProfile', () => {
  const profile = {
    clientId: 1001,
    fullName: 'Carlos Gómez',
    phone: '+541112345678',
    avatarUrl: null,
    approximateZone: 'Palermo, CABA',
    memberSince: '2026-01-15T00:00:00Z',
    averageRating: 4.8,
    totalReviewsCount: 3,
    totalRequestsCount: 5,
    completedHiringsCount: 4,
    reviews: [],
  };

  return {
    clientProfileService: {
      isValidClientId: vi.fn().mockReturnValue(true),
      getClientProfile: vi.fn().mockResolvedValue(profile),
      getMyClientProfile: vi.fn().mockResolvedValue(profile),
      getMyProfile: vi.fn().mockResolvedValue({
      clientId: 1001,
      fullName: 'Carlos Gómez',
      avatarUrl: null,
      phone: '+54 11 9876-5432',
      approximateZone: 'Palermo, CABA',
      memberSince: '2026-01-15T00:00:00Z',
      averageRating: 4.8,
      totalReviewsCount: 3,
      totalRequestsCount: 5,
      completedHiringsCount: 4,
      reviews: [],
    }),
    updateMyProfile: vi.fn().mockResolvedValue({}),
  },
    ClientProfileApiError: class extends Error {
      readonly statusCode?: number;
      constructor(message: string, statusCode?: number) {
        super(message);
        this.name = 'ClientProfileApiError';
        this.statusCode = statusCode;
      }
    },
  };
});

vi.mock('./services/authService', async () => {
  const actual =
    await vi.importActual<typeof import('./services/authService')>('./services/authService');
  return {
    ...actual,
    authService: {
      ...actual.authService,
      listTrades: vi.fn().mockResolvedValue([]),
    },
  };
});

vi.mock('./services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn().mockResolvedValue({
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Mariano Rodríguez',
      profileImageUrl: null,
      trades: [],
      specialties: [],
      credentials: [],
      ratingSummary: { averageRating: null, totalReviews: 0, hasReviews: false },
      recentReviews: [],
      portfolio: [],
    }),
    getMyProfessionalProfile: vi.fn(),
    getMyProfile: vi.fn().mockResolvedValue({
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Mariano Rodríguez',
      profileImageUrl: null,
      phone: '+54 11 1122-3344',
      active: true,
      trades: [],
      specialties: [],
      credentials: [],
      ratingSummary: { averageRating: null, totalReviews: 0, hasReviews: false },
      recentReviews: [],
      portfolio: [],
    }),
    updateMyProfile: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('./hooks/useMyPortfolio', () => ({
  useMyPortfolio: vi.fn().mockReturnValue({
    works: [],
    isLoading: false,
    error: null,
    operation: null,
    refetch: vi.fn().mockResolvedValue(undefined),
    addWork: vi.fn().mockResolvedValue(true),
    addPhoto: vi.fn().mockResolvedValue(true),
    updateWork: vi.fn().mockResolvedValue(true),
    deleteWork: vi.fn().mockResolvedValue(true),
    deletePhoto: vi.fn().mockResolvedValue(true),
    reorderWorks: vi.fn().mockResolvedValue(true),
    reorderPhotos: vi.fn().mockResolvedValue(true),
    clearError: vi.fn(),
  }),
}));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('renderiza el header con el branding AlToque', async () => {
    render(<App />);
    expect(screen.getByText('AlToque')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Registrarme como profesional' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Crear cuenta' })[0]).toHaveAttribute(
      'href',
      '/registro',
    );
    await waitFor(() => {
      expect(
        screen.getByText('Del boca a boca a encontrar, al toque, quién te lo resuelve.'),
      ).toBeInTheDocument();
    });
  });

  it('renderiza el footer', () => {
    render(<App />);
    expect(screen.getAllByText(/Del boca a boca a encontrar/)[0]).toBeInTheDocument();
  });

  it('renderiza el hero y las secciones de la HomePage', async () => {
    render(<App />);
    expect(
      screen.getByText('Del boca a boca a encontrar, al toque, quién te lo resuelve.'),
    ).toBeInTheDocument();
    expect(screen.getByText('¿Qué necesitás arreglar?')).toBeInTheDocument();
    expect(screen.getByText('Una misma plataforma, dos formas de usarla')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Profesionales en AlToque')).toBeInTheDocument();
    });
  });

  it('renderiza la ruta /clients/:clientId con el perfil de cliente', async () => {
    render(
      <MemoryRouter initialEntries={['/clients/1001']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Carlos Gómez' })).toBeInTheDocument();
    });
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
  });

  it('renderiza la ruta en español /clientes/:clientId con el perfil de cliente', async () => {
    render(
      <MemoryRouter initialEntries={['/clientes/1001']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Carlos Gómez' })).toBeInTheDocument();
    });
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
  });

  it('renderiza la ruta /clientes/me con el perfil propio', async () => {
    render(
      <MemoryRouter initialEntries={['/clientes/me']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Carlos Gómez' })).toBeInTheDocument();
    });
    expect(screen.getByText('Tu perfil de cliente')).toBeInTheDocument();
    expect(screen.getByText('+541112345678')).toBeInTheDocument();
  });

  it('renderiza el perfil al navegar a /profesionales/:id', async () => {
    render(
      <MemoryRouter initialEntries={['/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Mariano Rodríguez' }),
    ).toBeInTheDocument();
  });

  it('renderiza la ruta /mi-portfolio con el título de la página', async () => {
    render(
      <MemoryRouter initialEntries={['/mi-portfolio']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Mi portfolio' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Todavía no cargaste trabajos con fotos'),
    ).toBeInTheDocument();
  });

  it('renderiza la vista unificada de registro en /registro', () => {
    render(
      <MemoryRouter initialEntries={['/registro']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: '¿Cómo querés usar AlToque?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Soy cliente')).toBeInTheDocument();
    expect(screen.getByText('Soy profesional')).toBeInTheDocument();
  });

  it('renderiza la ruta /registro/profesional sin alterar las demás', async () => {
    render(
      <MemoryRouter initialEntries={['/registro/profesional']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Datos de cuenta' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Ofrezco mis servicios de oficio' }),
    ).toBeInTheDocument();
  });

  it('renderiza una página 404 para rutas desconocidas', () => {
    render(
      <MemoryRouter initialEntries={['/ruta-inexistente']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
  });

  it('redirige a /login al acceder a /mi-perfil sin sesión activa', async () => {
    localStorage.clear();
    render(
      <MemoryRouter initialEntries={['/mi-perfil']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Iniciá sesión en AlToque' }),
    ).toBeInTheDocument();
  });

  it('renderiza la página de perfil propio al acceder a /mi-perfil con sesión autenticada', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    render(
      <MemoryRouter initialEntries={['/mi-perfil']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Carlos Gómez' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Rol Cliente')).toBeInTheDocument();
  });

  it('redirige a /login al acceder a /mi-perfil/editar sin sesión activa', async () => {
    localStorage.clear();
    render(
      <MemoryRouter initialEntries={['/mi-perfil/editar']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Iniciá sesión en AlToque' }),
    ).toBeInTheDocument();
  });

  it('renderiza la página de edición de perfil al acceder a /mi-perfil/editar con sesión autenticada', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    render(
      <MemoryRouter initialEntries={['/mi-perfil/editar']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Editar perfil' }),
    ).toBeInTheDocument();
  });

  it('redirige al Dashboard al acceder a la raíz con sesión autenticada', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Buscar profesionales por oficio'),
    ).toBeInTheDocument();
    expect(screen.queryByText('¿Qué necesitás arreglar?')).not.toBeInTheDocument();
  });

  it('niega el acceso de un profesional a las rutas de solicitudes de cliente', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Mariano Rodríguez',
        email: 'mariano@altoque.com',
        role: 'PROFESSIONAL',
        token: 'jwt-token-456',
        authenticatedAt: Date.now(),
      }),
    );

    render(
      <MemoryRouter initialEntries={['/solicitudes']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
  });

  it('protege /dashboard y redirige a /login sin sesión activa', async () => {
    localStorage.clear();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Iniciá sesión en AlToque' }),
    ).toBeInTheDocument();
  });
});

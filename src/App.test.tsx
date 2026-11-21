import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import App, { AppRoutes } from './App';
import { AuthProvider } from './context/AuthContext';
import { SESSION_STORAGE_KEY } from './services/apiClient';
import { useProfessionalSolicitudes } from './hooks/useProfessionalSolicitudes';
import type { UseProfessionalSolicitudesResult } from './hooks/useProfessionalSolicitudes';
import { useProfessionalSolicitudDetail } from './hooks/useProfessionalSolicitudDetail';
import type { UseProfessionalSolicitudDetailResult } from './hooks/useProfessionalSolicitudDetail';
import { useMisSolicitudes } from './hooks/useMisSolicitudes';
import type { UseMisSolicitudesResult } from './hooks/useMisSolicitudes';
import { useCancelSolicitud } from './hooks/useCancelSolicitud';
import type { UseCancelSolicitudResult } from './hooks/useCancelSolicitud';
import { useTradesCatalog } from './hooks/useTradesCatalog';
import type { UseTradesCatalogResult } from './hooks/useTradesCatalog';
import { useSolicitudDetail } from './hooks/useSolicitudDetail';
import type { UseSolicitudDetailResult } from './hooks/useSolicitudDetail';
import { useClientSolicitudDetail } from './hooks/useClientSolicitudDetail';
import type { UseClientSolicitudDetailResult } from './hooks/useClientSolicitudDetail';
import type { ProfessionalServiceRequestDetail } from './types/professionalSolicitud';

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

vi.mock('./services/ratingService', () => ({
  ratingService: {
    getPendingReviews: vi.fn().mockResolvedValue([]),
    getServiceReviewStatus: vi.fn(),
    submitServiceReview: vi.fn(),
    getClientReviewStatus: vi.fn(),
    submitClientReview: vi.fn(),
    getCommunityReviewStatus: vi.fn(),
    submitCommunityReview: vi.fn(),
    getClientCommunityReviews: vi.fn(),
  },
}));

vi.mock('./services/favoritesService', () => ({
  favoritesService: {
    getFavorites: vi.fn().mockResolvedValue({
      content: [],
      pageable: { pageNumber: 0, pageSize: 20 },
      totalElements: 0,
      totalPages: 0,
      last: true,
      first: true,
      empty: true,
    }),
    checkIsFavorite: vi.fn().mockResolvedValue(false),
    addFavorite: vi.fn().mockResolvedValue(undefined),
    removeFavorite: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('./services/paymentService', () => ({
  paymentService: {
    listClientPayments: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
    }),
    getClientPaymentDetail: vi.fn().mockResolvedValue({
      id: 101,
      serviceRequestId: 45,
      serviceRequestTitle: 'Arreglo eléctrico',
      quotationId: 12,
      professionalId: 3,
      professionalName: 'Carlos',
      grossAmount: 15000,
      commissionAmount: 1500,
      netAmount: 13500,
      status: 'RETAINED',
      paymentMethodCode: 'APRO',
      receiptNumber: 'AT-2026-000101',
      hasOpenDispute: false,
      retainedAt: '2026-11-08T13:00:00Z',
      serviceCompletedAt: null,
      releaseDueAt: null,
      creditedAt: null,
    }),
    downloadReceiptPdf: vi.fn(),
    acceptAndPay: vi.fn(),
  },
}));

vi.mock('./services/bankAccountService', () => ({
  bankAccountService: {
    getBankAccount: vi.fn().mockResolvedValue(null),
    updateBankAccount: vi.fn(),
  },
}));

vi.mock('./services/settlementService', () => ({
  settlementService: {
    listSettlements: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
    }),
  },
}));

vi.mock('./services/adminService', () => ({
  adminService: {
    getSummary: vi.fn().mockResolvedValue({
      totalClients: 10,
      totalProfessionals: 5,
      pendingReports: 1,
    }),
    getTransactedVolume: vi.fn().mockResolvedValue({
      from: '2026-11-01',
      to: '2026-11-30',
      granularity: 'DAY',
      total: 0,
      points: [],
    }),
    getReports: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
    }),
    getReport: vi.fn().mockResolvedValue({
      id: 123,
      createdAt: '2026-11-03T10:00:00Z',
      status: 'PENDIENTE',
      reasons: ['FRAUDE'],
      description: 'Reporte de prueba',
      reporter: { id: 1, fullName: 'Reportante', email: 'rep@test.com' },
      reportedUser: { id: 2, fullName: 'Reportado', email: 'rep2@test.com', role: 'CLIENT' },
      activeSanction: null,
      evidences: [],
    }),
    getEvidenceBlob: vi.fn(),
    updateReportStatus: vi.fn(),
    applySanction: vi.fn(),
    revokeSanction: vi.fn(),
  },
  AdminApiError: class extends Error {
    readonly code: string;
    readonly status?: number;
    constructor(message: string, code: string, status?: number) {
      super(message);
      this.name = 'AdminApiError';
      this.code = code;
      this.status = status;
    }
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
    getMyProfessionalProfile: vi.fn().mockResolvedValue({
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

vi.mock('./hooks/useProfessionalSolicitudes', () => ({
  useProfessionalSolicitudes: vi.fn(),
}));

vi.mock('./hooks/useProfessionalSolicitudDetail', () => ({
  useProfessionalSolicitudDetail: vi.fn(),
  SOLICITUD_NOT_AVAILABLE_MESSAGE: 'La solicitud ya no está disponible',
}));

vi.mock('./hooks/useMisSolicitudes', () => ({
  useMisSolicitudes: vi.fn(),
}));

vi.mock('./hooks/useCancelSolicitud', () => ({
  useCancelSolicitud: vi.fn(),
}));

vi.mock('./hooks/useTradesCatalog', () => ({
  useTradesCatalog: vi.fn(),
}));

vi.mock('./hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(() => ({
    status: 'loading',
    quotations: [],
    rawQuotations: [],
    serviceRequest: null,
    error: null,
    reload: vi.fn(),
    sortBy: 'DATE_DESC',
    setSortBy: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
  })),
}));
vi.mock('./hooks/useSolicitudDetail', () => ({
  useSolicitudDetail: vi.fn(),
}));

vi.mock('./hooks/useClientSolicitudDetail', () => ({
  useClientSolicitudDetail: vi.fn(),
}));

const mockedUseProfessionalSolicitudes = vi.mocked(useProfessionalSolicitudes);
const mockedUseProfessionalSolicitudDetail = vi.mocked(
  useProfessionalSolicitudDetail,
);
const mockedUseMisSolicitudes = vi.mocked(useMisSolicitudes);
const mockedUseCancelSolicitud = vi.mocked(useCancelSolicitud);
const mockedUseTradesCatalog = vi.mocked(useTradesCatalog);
const mockedUseSolicitudDetail = vi.mocked(useSolicitudDetail);
const mockedUseClientSolicitudDetail = vi.mocked(useClientSolicitudDetail);

const professionalRequest: ProfessionalServiceRequestDetail = {
  id: 7,
  title: 'Pérdida de agua en la cocina',
  description: 'Se rompió una cañería debajo de la pileta.',
  tradeCode: 'PLOMERIA',
  tradeName: 'Plomería',
  serviceLocation: 'Caballito',
  distanceKm: 2.4,
  status: 'OPEN',
  createdAt: '2026-10-24T12:00:00Z',
  clientId: 987654,
  availability: 'Mañanas',
  photos: [],
};

const professionalSolicitudesResult: UseProfessionalSolicitudesResult = {
  status: 'success',
  requests: [],
  error: null,
  page: 0,
  totalElements: 0,
  totalPages: 0,
  hasNext: false,
  isLoading: false,
  goToPage: vi.fn(),
  goToFirstPage: vi.fn(),
  retry: vi.fn(),
  refetch: vi.fn(),
  filters: {},
  applyFilters: vi.fn(),
  clearFilters: vi.fn(),
};

const professionalDetailIdleResult: UseProfessionalSolicitudDetailResult = {
  status: 'idle',
  solicitud: null,
  error: null,
  retry: vi.fn(),
  refresh: vi.fn(),
};

function setSession(role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN') {
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      id: role === 'PROFESSIONAL' ? 202 : role === 'ADMIN' ? 999 : 101,
      fullName:
        role === 'PROFESSIONAL'
          ? 'Mariano Rodríguez'
          : role === 'ADMIN'
            ? 'Administrador AlToque'
            : 'Carlos Gómez',
      email:
        role === 'PROFESSIONAL'
          ? 'mariano@altoque.com'
          : role === 'ADMIN'
            ? 'admin@altoque.com'
            : 'carlos@altoque.com',
      role,
      token:
        role === 'PROFESSIONAL'
          ? 'jwt-token-456'
          : role === 'ADMIN'
            ? 'jwt-token-admin'
            : 'jwt-token-123',
      authenticatedAt: Date.now(),
    }),
  );
}

function renderRoutes(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    window.history.pushState({}, '', '/');

    mockedUseProfessionalSolicitudes.mockReturnValue(
      professionalSolicitudesResult,
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      professionalDetailIdleResult,
    );

    const misSolicitudesResult: UseMisSolicitudesResult = {
      status: 'success',
      requests: [],
      error: null,
      reload: vi.fn(),
    };
    mockedUseMisSolicitudes.mockReturnValue(misSolicitudesResult);

    const cancelSolicitudResult: UseCancelSolicitudResult = {
      status: 'idle',
      error: null,
      cancelled: null,
      cancel: vi.fn().mockResolvedValue(false),
    };
    mockedUseCancelSolicitud.mockReturnValue(cancelSolicitudResult);

    const tradesCatalogResult: UseTradesCatalogResult = {
      status: 'success',
      trades: [],
      error: null,
      reload: vi.fn(),
    };
    mockedUseTradesCatalog.mockReturnValue(tradesCatalogResult);

    const solicitudDetailResult: UseSolicitudDetailResult = {
      status: 'error',
      solicitud: null,
      error: { code: 'UNKNOWN', message: 'No pudimos cargar la solicitud.' },
    };
    mockedUseSolicitudDetail.mockReturnValue(solicitudDetailResult);

    const clientDetailIdleResult: UseClientSolicitudDetailResult = {
      status: 'loading',
      solicitud: null,
      acceptedQuotation: null,
      activeQuotationsCount: 0,
      quotationsLoadFailed: false,
      error: null,
      claimStatus: 'idle',
      claimError: null,
      claimSuccessMessage: null,
      refetch: vi.fn().mockResolvedValue(undefined),
      submitClaim: vi.fn().mockResolvedValue(false),
    };
    mockedUseClientSolicitudDetail.mockReturnValue(clientDetailIdleResult);
  });

  it('renderiza la navbar de la portada con el branding AlToque', async () => {
    render(<App />);
    expect(screen.getByTestId('landing-navbar')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AlToque, inicio' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Registrarme como profesional' }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Crear cuenta' })[0]).toHaveAttribute(
      'href',
      '/registro',
    );
    await waitFor(() => {
      expect(
        screen.getAllByText('Del boca a boca a encontrar, al toque, quién te lo resuelve.')[0],
      ).toBeInTheDocument();
    });
  });

  it('renderiza el footer', () => {
    render(<App />);
    expect(screen.getAllByText(/Del boca a boca a encontrar/)[0]).toBeInTheDocument();
  });

  it('renderiza el hero y las secciones de la HomePage', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Resolvelo, al toque.' })).toBeInTheDocument();
    expect(screen.getByText('¿Qué necesitás arreglar?')).toBeInTheDocument();
    expect(screen.getByText('Una plataforma, dos formas de usarla')).toBeInTheDocument();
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

  it('renderiza la vista unificada de registro en /registro', async () => {
    render(
      <MemoryRouter initialEntries={['/registro']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    );

    // La pantalla se carga bajo demanda (React.lazy).
    expect(
      await screen.findByRole('heading', { name: '¿Cómo querés usar AlToque?' }),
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
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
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
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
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
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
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
      await screen.findByRole('heading', { name: 'Tu resumen' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar por oficio o nombre del profesional'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('¿Qué necesitás arreglar?')).not.toBeInTheDocument();
  });

  it('renderiza el panel profesional en /solicitudes para un profesional', async () => {
    setSession('PROFESSIONAL');

    renderRoutes('/solicitudes');

    expect(
      await screen.findByRole('heading', { name: 'Solicitudes en tu zona' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Mis solicitudes' }),
    ).not.toBeInTheDocument();
  });

  it('renderiza Mis solicitudes en /solicitudes para un cliente', async () => {
    setSession('CLIENT');

    renderRoutes('/solicitudes');

    expect(
      await screen.findByRole('heading', { name: 'Mis solicitudes' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Solicitudes en tu zona' }),
    ).not.toBeInTheDocument();
  });

  it('mantiene /solicitudes/nueva disponible para un cliente', async () => {
    setSession('CLIENT');

    renderRoutes('/solicitudes/nueva');

    expect(
      await screen.findByRole('heading', { name: 'Nueva solicitud' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: 'No tenés permiso para ver esta página',
      }),
    ).not.toBeInTheDocument();
  });

  it('US 37: permite a un cliente acceder a /solicitudes/urgente', async () => {
    setSession('CLIENT');

    renderRoutes('/solicitudes/urgente');

    expect(await screen.findByRole('heading', { name: 'Solicitud urgente' })).toBeInTheDocument();
  });

  it('US 37: niega a un profesional el acceso a /solicitudes/urgente', async () => {
    setSession('PROFESSIONAL');

    renderRoutes('/solicitudes/urgente');

    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Solicitud urgente' })).not.toBeInTheDocument();
  });

  it('US 37: redirige a /login a un visitante que accede a /solicitudes/urgente', async () => {
    renderRoutes('/solicitudes/urgente');

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Solicitud urgente' })).not.toBeInTheDocument();
  });

  it('permite a un profesional acceder a /trabajos-activos', async () => {
    setSession('PROFESSIONAL');

    renderRoutes('/trabajos-activos');

    expect(await screen.findByRole('heading', { name: 'Trabajos activos', level: 1 })).toBeInTheDocument();
  });

  it('permite a un cliente acceder a /trabajos-activos', async () => {
    setSession('CLIENT');

    renderRoutes('/trabajos-activos');

    expect(await screen.findByRole('heading', { name: 'Trabajos activos', level: 1 })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).not.toBeInTheDocument();
  });

  it('mantiene /solicitudes/:id/editar disponible para un cliente', async () => {
    setSession('CLIENT');

    renderRoutes('/solicitudes/7/editar');

    expect(
      await screen.findByRole('heading', { name: 'Editar solicitud' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: 'No tenés permiso para ver esta página',
      }),
    ).not.toBeInTheDocument();
  });

  it('resuelve /solicitudes/:id para un profesional', async () => {
    setSession('PROFESSIONAL');
    mockedUseProfessionalSolicitudDetail.mockReturnValue({
      status: 'success',
      solicitud: professionalRequest,
      error: null,
      retry: vi.fn(),
      refresh: vi.fn(),
    });

    renderRoutes('/solicitudes/7');

    expect(
      await screen.findByRole('heading', {
        name: 'Pérdida de agua en la cocina',
      }),
    ).toBeInTheDocument();
    expect(
        screen.queryByRole('link', { name: /Volver al listado/ }),
      ).not.toBeInTheDocument();
  });

  it('permite el acceso de un cliente a /solicitudes/:id y muestra su detalle', async () => {
    setSession('CLIENT');

    renderRoutes('/solicitudes/7');

    // ClientSolicitudDetailPage renders a "Detalle de la solicitud" heading (or loading state)
    // The hook returns loading state by default, so we just verify it was called and no access-denied heading appears
    expect(
      screen.queryByRole('heading', {
        name: 'No tenés permiso para ver esta página',
      }),
    ).not.toBeInTheDocument();
    expect(mockedUseClientSolicitudDetail).toHaveBeenCalled();
    expect(mockedUseProfessionalSolicitudDetail).not.toHaveBeenCalled();
  });

  it('la página de pago /solicitudes/:id/presupuestos/:quotationId/pago está disponible para un cliente', async () => {
    setSession('CLIENT');

    renderRoutes('/solicitudes/7/presupuestos/9/pago');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contratar y pagar' }),
    ).toBeInTheDocument();
  });

  it('la página de pago no está disponible para un profesional', async () => {
    setSession('PROFESSIONAL');

    renderRoutes('/solicitudes/7/presupuestos/9/pago');

    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Contratar y pagar' })).not.toBeInTheDocument();
  });

  it('la página de pago redirige a /login sin sesión activa', async () => {
    renderRoutes('/solicitudes/7/presupuestos/9/pago');

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('redirige a /login al acceder a /solicitudes/:id sin sesión activa', async () => {
    localStorage.clear();

    renderRoutes('/solicitudes/7');

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(mockedUseProfessionalSolicitudDetail).not.toHaveBeenCalled();
  });

  it('con /solicitudes/abc muestra Solicitud no encontrada sin pedir datos', async () => {
    setSession('PROFESSIONAL');

    renderRoutes('/solicitudes/abc');

    expect(
      await screen.findByRole('heading', {
        name: 'Solicitud no encontrada',
      }),
    ).toBeInTheDocument();
    expect(mockedUseProfessionalSolicitudDetail).toHaveBeenLastCalledWith(null);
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
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
  });

  it('permite a un cliente acceder a /mis-favoritos', async () => {
    setSession('CLIENT');

    renderRoutes('/mis-favoritos');

    expect(
      await screen.findByRole('heading', { name: 'Favoritos' }),
    ).toBeInTheDocument();
  });

  it('niega el acceso de un profesional a /mis-favoritos', async () => {
    setSession('PROFESSIONAL');

    renderRoutes('/mis-favoritos');

    expect(
      await screen.findByRole('heading', {
        name: 'No tenés permiso para ver esta página',
      }),
    ).toBeInTheDocument();
  });

  it('redirige a /login al acceder a /mis-favoritos sin sesión activa', async () => {
    localStorage.clear();

    renderRoutes('/mis-favoritos');

    expect(
      await screen.findByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
  });

  it('US 13: permite a un cliente acceder a /mis-pagos y a /mis-pagos/:id', async () => {
    setSession('CLIENT');
    const first = renderRoutes('/mis-pagos');

    expect(await screen.findByRole('heading', { name: 'Mis pagos' })).toBeInTheDocument();
    first.unmount();

    renderRoutes('/mis-pagos/101');
    expect(await screen.findByTestId('payment-receipt-number')).toHaveTextContent('AT-2026-000101');
  });

  it('US 13: niega el acceso de un profesional a /mis-pagos y /mis-pagos/:id', async () => {
    setSession('PROFESSIONAL');
    const first = renderRoutes('/mis-pagos');

    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
    first.unmount();

    renderRoutes('/mis-pagos/101');
    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
  });

  it('US 13: permite a un profesional acceder a /mis-liquidaciones y /mi-cuenta-bancaria', async () => {
    setSession('PROFESSIONAL');
    const first = renderRoutes('/mis-liquidaciones');

    expect(await screen.findByRole('heading', { name: 'Mis liquidaciones' })).toBeInTheDocument();
    first.unmount();

    renderRoutes('/mi-cuenta-bancaria');
    // La ruta anterior redirige a la pestaña de cuenta bancaria de editar perfil.
    expect(await screen.findByRole('tab', { name: 'Cuenta bancaria', selected: true })).toBeInTheDocument();
  });

  it('US 13: niega el acceso de un cliente a /mis-liquidaciones y /mi-cuenta-bancaria', async () => {
    setSession('CLIENT');
    const first = renderRoutes('/mis-liquidaciones');

    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
    first.unmount();

    renderRoutes('/mi-cuenta-bancaria');
    expect(
      await screen.findByRole('heading', { name: 'No tenés permiso para ver esta página' }),
    ).toBeInTheDocument();
  });

  it('US 13: redirige a /login al acceder a /mis-liquidaciones y /mi-cuenta-bancaria sin sesión', async () => {
    localStorage.clear();
    const first = renderRoutes('/mis-liquidaciones');

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    first.unmount();

    renderRoutes('/mi-cuenta-bancaria');
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it.each([
    ['CLIENT', '/mis-pagos', 'Mis pagos'],
    ['CLIENT', '/mis-pagos/101', 'Comprobante'],
    ['PROFESSIONAL', '/mis-liquidaciones', 'Mis liquidaciones'],
    ['PROFESSIONAL', '/mi-perfil/editar?tab=cuenta-bancaria', 'Cuenta bancaria'],
  ] as const)(
    'US 13: %s en %s usa el layout del dashboard, sin el encabezado público y con un solo pie de página',
    async (role, path, expectedText) => {
      setSession(role);
      window.history.pushState({}, '', path);

      render(<App />);

      expect(await screen.findByText(expectedText)).toBeInTheDocument();
      // El encabezado público (con su subtítulo) no debe aparecer dentro del dashboard.
      expect(screen.queryByText('Marketplace de Servicios')).not.toBeInTheDocument();
      // El pie lo aporta el layout del dashboard: no debe duplicarse con el global.
      expect(screen.getAllByText(/Del boca a boca a encontrar/)).toHaveLength(1);
    },
  );

  it('US 13: redirige a /login al acceder a /mis-pagos sin sesión activa', async () => {
    localStorage.clear();

    renderRoutes('/mis-pagos');

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('RootRoute redirige a /admin cuando el usuario autenticado tiene rol ADMIN', async () => {
    setSession('ADMIN');

    renderRoutes('/');

    expect(
      await screen.findByRole('heading', { name: 'Panel de administración' }),
    ).toBeInTheDocument();
  });

  it('permite a un ADMIN acceder a /admin y no muestra cabecera pública', async () => {
    setSession('ADMIN');
    window.history.pushState({}, '', '/admin');

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Panel de administración' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });

  it('permite a un ADMIN acceder a /admin/reportes/:id y ver el detalle del reporte', async () => {
    setSession('ADMIN');
    window.history.pushState({}, '', '/admin/reportes/123');

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Reporte #123' }),
    ).toBeInTheDocument();
  });
});

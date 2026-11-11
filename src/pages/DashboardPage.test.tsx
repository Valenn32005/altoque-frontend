import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from './DashboardPage';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { quotationService } from '../services/quotationService';
import { favoritesService } from '../services/favoritesService';
import { solicitudService } from '../services/solicitudService';
import type { RecentClientQuotation, PagedProfessionalQuotationSummary } from '../types/quotation';
import type { PaginatedFavoritesResponse } from '../types/favorites';

vi.mock('../services/quotationService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/quotationService')>();
  return {
    ...actual,
    quotationService: {
      ...actual.quotationService,
      getRecentClientQuotations: vi.fn(),
      listMyQuotations: vi.fn(),
      getMyQuotationDetail: vi.fn(),
    },
  };
});

vi.mock('../services/solicitudService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/solicitudService')>();
  return {
    ...actual,
    solicitudService: {
      ...actual.solicitudService,
      listMy: vi.fn(),
    },
  };
});

vi.mock('../services/favoritesService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/favoritesService')>();
  return {
    ...actual,
    favoritesService: {
      ...actual.favoritesService,
      getFavorites: vi.fn(),
    },
  };
});

// El panel de resumen lateral consulta pagos, billetera y liquidaciones: se mockean vacíos
// para que estos tests solo dependan de los datos que cada caso define.
vi.mock('../services/paymentService', () => ({
  paymentService: {
    listClientPayments: vi.fn().mockResolvedValue({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }),
  },
}));

vi.mock('../services/walletService', () => ({
  walletService: { getWallet: vi.fn().mockResolvedValue({ balance: 0, currency: 'ARS' }) },
}));

vi.mock('../services/settlementService', () => ({
  settlementService: {
    listSettlements: vi.fn().mockResolvedValue({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }),
  },
}));

const mockGetRecentClientQuotations = vi.mocked(
  quotationService.getRecentClientQuotations,
);
const mockListMyQuotations = vi.mocked(quotationService.listMyQuotations);
const mockGetMyQuotationDetail = vi.mocked(quotationService.getMyQuotationDetail);
const mockGetFavorites = vi.mocked(favoritesService.getFavorites);
const mockListMySolicitudes = vi.mocked(solicitudService.listMy);

vi.mock('../components/onboarding/OnboardingFlow', () => ({
  OnboardingFlow: ({
    role,
    onFinished,
  }: {
    role: 'CLIENT' | 'PROFESSIONAL';
    onFinished: () => void;
  }) => (
    <div role="dialog" aria-label={`Onboarding ${role}`}>
      <button type="button" onClick={onFinished}>
        Completar onboarding
      </button>
    </div>
  ),
}));

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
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

    mockListMySolicitudes.mockResolvedValue([]);
    mockGetRecentClientQuotations.mockResolvedValue([]);
    mockGetFavorites.mockResolvedValue({
      content: [],
      pageable: { pageNumber: 0, pageSize: 3 },
      totalElements: 0,
      totalPages: 0,
      last: true,
      first: true,
      empty: true,
    });
    mockListMyQuotations.mockResolvedValue({
      content: [],
      page: 0,
      size: 3,
      totalElements: 0,
      totalPages: 0,
      isLast: true,
      hasNext: false,
    });
  });

  it('muestra el layout privado con buscador, notificaciones y las tres tarjetas', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cotizaciones recibidas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Favoritos' })).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar por oficio o nombre del profesional'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Buscar profesionales' })[0]).toHaveAttribute(
      'href',
      '/buscar',
    );
    expect(screen.getByRole('img', { name: 'AlToque' })).toHaveClass('bg-brand-green');
    expect(
      screen.getByRole('button', { name: 'Menú de Carlos Gómez' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mi perfil' })).not.toBeInTheDocument();
  });

  it('adapta el tema y las secciones del Dashboard al rol profesional', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Mariano Profesional',
        email: 'mariano@altoque.com',
        role: 'PROFESSIONAL',
        profileCompleted: true,
        token: 'jwt-token-professional',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cotizaciones enviadas' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Cotizaciones recibidas' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Favoritos' })).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar por oficio o nombre del profesional'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();

    const logo = screen.getByRole('img', { name: 'AlToque' });
    expect(logo).toHaveClass('bg-brand-blue');
    expect(logo).not.toHaveClass('bg-brand-green');
    expect(
      screen.getByRole('button', { name: 'Menú de Mariano Profesional' }).querySelector('span'),
    ).toHaveClass('text-brand-blue');
  });

  it('no abre el onboarding si profileCompleted ya es true', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        profileCompleted: true,
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it('muestra el onboarding automáticamente si profileCompleted es false y habilita el Dashboard al finalizar', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        profileCompleted: false,
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    expect(screen.getByRole('dialog', { name: 'Onboarding CLIENT' })).toBeInTheDocument();
    expect(document.querySelector('[inert]')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Completar onboarding' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Onboarding CLIENT' })).not.toBeInTheDocument();
      expect(document.querySelector('[inert]')).toBeNull();
    });

    const stored = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? '{}');
    expect(stored.profileCompleted).toBe(true);
  });

  it('no abre el onboarding en sesiones legadas sin profileCompleted', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Trabajos activos' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it('despliega el menú del avatar y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    renderDashboard();

    const avatar = await screen.findByRole('button', { name: 'Menú de Carlos Gómez' });
    await user.click(avatar);

    expect(screen.getByRole('menu', { name: 'Menú de usuario' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Mi perfil' })).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }));

    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('elimina los datos fijos de ejemplo (Laura M., Juan P., Diego P. y la nota de ejemplo)', async () => {
    renderDashboard();

    await screen.findByRole('heading', { name: 'Trabajos activos' });

    expect(screen.queryByText('Laura M.')).not.toBeInTheDocument();
    expect(screen.queryByText('Juan P.')).not.toBeInTheDocument();
    expect(screen.queryByText('Diego P.')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Pérdida de agua en la cocina · Publicada hoy, a 1,2 km'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Listas con datos de ejemplo/i),
    ).not.toBeInTheDocument();
  });

  it('renderiza cotizaciones recibidas reales con enlaces y formato ARS para cliente', async () => {
    const mockQuotations: RecentClientQuotation[] = [
      {
        id: 11,
        serviceRequestId: 101,
        serviceRequestTitle: 'Reparación de caño de agua',
        serviceRequestTradeName: 'Plomería',
        professionalId: 'prof-uuid-99',
        professionalName: 'Martín Pintos',
        professionalImageUrl: null,
        amount: 25000,
        status: 'SENT',
        createdAt: '2026-11-04T12:00:00Z',
        averageRating: 4.3333333,
        totalReviews: 14,
        conversationId: null,
      },
      {
        id: 12,
        serviceRequestId: 102,
        serviceRequestTitle: 'Revisión eléctrica',
        serviceRequestTradeName: 'Electricidad',
        professionalId: 'prof-uuid-88',
        professionalName: 'Lucas Electricista',
        professionalImageUrl: null,
        amount: 18000,
        status: 'SENT',
        createdAt: '2026-11-04T12:00:00Z',
        averageRating: null,
        totalReviews: 0,
        conversationId: null,
      },
    ];
    mockGetRecentClientQuotations.mockResolvedValueOnce(mockQuotations);

    renderDashboard();

    expect(await screen.findByText('Martín Pintos')).toBeInTheDocument();
    expect(
      screen.getByText('Plomería · Reparación de caño de agua'),
    ).toBeInTheDocument();
    expect(screen.getByText('$ 25.000')).toBeInTheDocument();

    // Promedio con muchos decimales (4.3333333) se formatea a 1 decimal con coma
    expect(screen.getByText('4,3')).toBeInTheDocument();
    const ratingElement = screen.getByRole('img', {
      name: 'Calificación 4,3 de 5',
    });
    expect(ratingElement).toBeInTheDocument();
    expect(ratingElement).toHaveClass('text-brand-green-dark');
    // Las 5 estrellas reflejan el redondeo (4 llenas en verde, 1 vacía)
    const stars = ratingElement.querySelectorAll('svg');
    expect(stars).toHaveLength(5);
    expect(stars[0]).toHaveClass('text-brand-green');
    expect(stars[3]).toHaveClass('text-brand-green');
    expect(stars[4]).toHaveClass('text-slate-300');

    // La cotización sin calificación no muestra ningún bloque de estrellas
    expect(screen.getByText('Lucas Electricista')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /Calificación .* Lucas Electricista/i }),
    ).not.toBeInTheDocument();

    const profileLink = screen.getByRole('link', {
      name: 'Ver perfil de Martín Pintos',
    });
    expect(profileLink).toHaveAttribute('href', '/profesionales/prof-uuid-99');
    expect(profileLink).toHaveClass('text-brand-green', 'border-brand-green');

    const misSolicitudesLink = screen.getByRole('link', {
      name: 'Ver mis solicitudes',
    });
    expect(misSolicitudesLink).toHaveAttribute('href', '/solicitudes');
    expect(misSolicitudesLink).toHaveClass('text-brand-green');
  });

  it('renderiza favoritos reales con estrellas y botón de perfil para cliente', async () => {
    const mockFavorites: PaginatedFavoritesResponse = {
      content: [
        {
          id: 'fav-prof-1',
          fullName: 'Valeria Gasista',
          profileImageUrl: null,
          trades: [{ id: 1, name: 'Gasista' }],
          ratingSummary: {
            averageRating: 4.3333333,
            totalReviews: 20,
            hasReviews: true,
          },
          zoneCoverage: 'Palermo',
        },
        {
          id: 'fav-prof-2',
          fullName: 'Esteban SinReviews',
          profileImageUrl: null,
          trades: [{ id: 2, name: 'Pintura' }],
          ratingSummary: {
            averageRating: null,
            totalReviews: 0,
            hasReviews: false,
          },
          zoneCoverage: 'Belgrano',
        },
      ],
      pageable: { pageNumber: 0, pageSize: 3 },
      totalElements: 2,
      totalPages: 1,
      last: true,
      first: true,
      empty: false,
    };
    mockGetFavorites.mockResolvedValueOnce(mockFavorites);

    renderDashboard();

    expect(await screen.findByText('Valeria Gasista')).toBeInTheDocument();
    expect(screen.getByText('Gasista · Palermo')).toBeInTheDocument();

    // 4.3333333 redondea a 4,3 y a 4 estrellas llenas
    expect(screen.getByText('4,3')).toBeInTheDocument();
    const favRating = screen.getByRole('img', {
      name: 'Calificación 4,3 de 5',
    });
    expect(favRating).toBeInTheDocument();
    expect(favRating).toHaveClass('text-brand-green-dark');
    const favStars = favRating.querySelectorAll('svg');
    expect(favStars).toHaveLength(5);
    expect(favStars[0]).toHaveClass('text-brand-green');
    expect(favStars[3]).toHaveClass('text-brand-green');
    expect(favStars[4]).toHaveClass('text-slate-300');

    // Favorito sin calificación no muestra calificación
    expect(screen.getByText('Esteban SinReviews')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /Calificación .* Esteban SinReviews/i }),
    ).not.toBeInTheDocument();

    const profileLink = screen.getByRole('link', {
      name: 'Ver perfil de Valeria Gasista',
    });
    expect(profileLink).toHaveAttribute('href', '/profesionales/fav-prof-1');
    expect(profileLink).toHaveClass('text-brand-green', 'border-brand-green');

    const allFavoritesLink = screen.getByRole('link', {
      name: 'Ver todos mis favoritos →',
    });
    expect(allFavoritesLink).toHaveAttribute('href', '/mis-favoritos');
    expect(allFavoritesLink).toHaveClass('text-brand-green');
  });

  it('muestra estados vacíos de cotizaciones y favoritos con enlaces de acción', async () => {
    renderDashboard();

    const quotesHeading = await screen.findByRole('heading', {
      name: 'Cotizaciones recibidas',
    });
    const quotesSection = quotesHeading.closest('section')!;
    expect(
      await within(quotesSection).findByText('Todavía no recibiste cotizaciones'),
    ).toBeInTheDocument();
    expect(
      within(quotesSection).queryByRole('link', { name: 'Nueva solicitud' }),
    ).not.toBeInTheDocument();

    const favsHeading = screen.getByRole('heading', { name: 'Favoritos' });
    const favsSection = favsHeading.closest('section')!;
    expect(
      await within(favsSection).findByText('Todavía no guardaste favoritos'),
    ).toBeInTheDocument();
    expect(
      within(favsSection).getByRole('link', { name: 'Buscar profesionales' }),
    ).toHaveAttribute('href', '/buscar');
  });

  it('renderiza cotizaciones enviadas para profesional con badges de estado y enlace', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Mariano Profesional',
        email: 'mariano@altoque.com',
        role: 'PROFESSIONAL',
        profileCompleted: true,
        token: 'jwt-token-professional',
        authenticatedAt: Date.now(),
      }),
    );

    const mockSummary: PagedProfessionalQuotationSummary = {
      content: [
        {
          id: 45,
          amount: 32000,
          estimatedMinutes: 90,
          status: 'SENT',
          createdAt: '2026-11-04T10:00:00Z',
          serviceRequest: {
            id: 88,
            title: 'Reparación de filtración de gas',
            status: 'IN_QUOTATION',
          },
          client: {
            id: 301,
            fullName: 'Ana Martínez',
          },
        },
      ],
      page: 0,
      size: 3,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    };
    mockListMyQuotations.mockResolvedValue(mockSummary);

    renderDashboard();

    expect(
      await screen.findByText('Reparación de filtración de gas'),
    ).toBeInTheDocument();
    expect(screen.getByText('Cliente: Ana Martínez')).toBeInTheDocument();
    expect(screen.getByText('Enviada')).toBeInTheDocument();
    expect(screen.getByText('$ 32.000')).toBeInTheDocument();

    const quoteLink = screen.getByRole('link', {
      name: 'Ver cotización de Reparación de filtración de gas',
    });
    expect(quoteLink).toHaveAttribute('href', '/solicitudes/88');
    expect(quoteLink).toHaveClass('text-brand-blue', 'border-brand-blue');

    const allQuotesLink = screen.getByRole('link', {
      name: 'Ver todas mis cotizaciones',
    });
    expect(allQuotesLink).toHaveAttribute('href', '/mis-cotizaciones');
    expect(allQuotesLink).toHaveClass('text-brand-blue');
  });

  it('abre directo el detalle de la cotización al ver una cotización aceptada', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Mariano Profesional',
        email: 'mariano@altoque.com',
        role: 'PROFESSIONAL',
        profileCompleted: true,
        token: 'jwt-token-professional',
        authenticatedAt: Date.now(),
      }),
    );

    mockListMyQuotations.mockResolvedValue({
      content: [
        {
          id: 45,
          amount: 32000,
          estimatedMinutes: 90,
          status: 'ACCEPTED',
          createdAt: '2026-11-04T10:00:00Z',
          serviceRequest: {
            id: 88,
            title: 'Reparación de filtración de gas',
            status: 'HIRED',
          },
          client: {
            id: 301,
            fullName: 'Ana Martínez',
          },
        },
      ],
      page: 0,
      size: 3,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    });

    mockGetMyQuotationDetail.mockResolvedValue({
      id: 45,
      amount: 32000,
      estimatedMinutes: 90,
      note: 'Llevo los repuestos.',
      distanceKm: 2,
      status: 'ACCEPTED',
      createdAt: '2026-11-04T10:00:00Z',
      updatedAt: '2026-11-04T10:00:00Z',
      serviceRequest: {
        id: 88,
        title: 'Reparación de filtración de gas',
        description: 'Pérdida en la cocina',
        status: 'HIRED',
        serviceLocation: 'Palermo, CABA',
        serviceAddressNormalized: null,
        createdAt: '2026-11-01T10:00:00Z',
      },
      client: {
        id: 301,
        fullName: 'Ana Martínez',
        email: 'ana@altoque.com',
        locationZone: 'Palermo',
      },
    });

    renderDashboard();

    const quoteButton = await screen.findByRole('button', {
      name: 'Ver cotización de Reparación de filtración de gas',
    });
    await user.click(quoteButton);

    // Un solo clic: el detalle de la cotización, sin cartel ni diálogo intermedios.
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Detalle de Cotización #45')).toBeInTheDocument();
    expect(within(dialog).getAllByText('Reparación de filtración de gas').length).toBeGreaterThan(0);
    expect(screen.queryByText('Este servicio ya está activo')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar detalle' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('permite reintentar si falla la carga de cotizaciones recientes sin romper favoritos', async () => {
    const user = userEvent.setup();
    mockGetRecentClientQuotations
      .mockRejectedValueOnce(new Error('Falla en el servidor'))
      .mockResolvedValueOnce([]);

    renderDashboard();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Falla en el servidor');

    // Favoritos sigue disponible y visible
    expect(screen.getByRole('heading', { name: 'Favoritos' })).toBeInTheDocument();

    const retryButton = screen.getByRole('button', { name: 'Reintentar' });
    await user.click(retryButton);

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(
      screen.getByText('Todavía no recibiste cotizaciones'),
    ).toBeInTheDocument();
  });
});

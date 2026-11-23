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
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type { PaginatedFavoritesResponse } from '../types/favorites';
import { resetDirectOffersForTests } from '../hooks/useDirectOffers';
import { resetUrgentSolicitudesForTests } from '../hooks/useUrgentSolicitudes';
import { resetProfessionalQuotationCountsForTests } from '../hooks/useProfessionalQuotationCounts';

vi.mock('../services/quotationService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/quotationService')>();
  return {
    ...actual,
    quotationService: {
      ...actual.quotationService,
      listForRequest: vi.fn(),
      countSentForRequests: vi.fn(),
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

vi.mock('../services/professionalSolicitudService', () => ({
  professionalSolicitudService: {
    list: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 6,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
    }),
    listDirectOffers: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 6,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
    }),
  },
  PROFESSIONAL_REQUESTS_PAGE_SIZE: 20,
}));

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

const mockListMyQuotations = vi.mocked(quotationService.listMyQuotations);
const mockGetFavorites = vi.mocked(favoritesService.getFavorites);
const mockListMySolicitudes = vi.mocked(solicitudService.listMy);

vi.mock('../components/onboarding/OnboardingFlow', () => ({
  OnboardingFlow: ({
    role,
    onFinished,
    onCancel,
  }: {
    role: 'CLIENT' | 'PROFESSIONAL';
    onFinished: () => void;
    onCancel?: () => void;
  }) => (
    <div role="dialog" aria-label={`Onboarding ${role}`}>
      <button type="button" onClick={onFinished}>
        Completar onboarding
      </button>
      <button type="button" onClick={onCancel}>
        Cancelar registro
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
    resetDirectOffersForTests();
    resetUrgentSolicitudesForTests();
    resetProfessionalQuotationCountsForTests();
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
      await screen.findByRole('heading', { name: 'Tu resumen' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tu resumen' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Favoritos' })).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar por oficio o nombre del profesional'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Buscar profesionales' })[0]).toHaveAttribute(
      'href',
      '/buscar',
    );
    expect(screen.getByRole('img', { name: 'AlToque' })).toHaveAttribute('data-role', 'client');
    expect(
      screen.getByRole('button', { name: 'Menú de Carlos Gómez' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mi perfil' })).not.toBeInTheDocument();
  });

  it('US resumen: el Cliente ve métricas y avisos armados con sus solicitudes', async () => {
    mockListMySolicitudes.mockResolvedValue([
      { id: 1, title: 'A', description: 'd', tradeCode: null, tradeName: null, serviceLocation: 'x', availability: null, status: 'IN_QUOTATION', photos: [], createdAt: '2026-11-01T10:00:00Z', cancelReason: null, cancelledAt: null },
      { id: 2, title: 'B', description: 'd', tradeCode: null, tradeName: null, serviceLocation: 'x', availability: null, status: 'HIRED', photos: [], createdAt: '2026-11-01T10:00:00Z', cancelReason: null, cancelledAt: null },
    ]);

    vi.mocked(quotationService.countSentForRequests).mockResolvedValue(2);

    renderDashboard();

    await waitFor(() =>
      expect(screen.getByTestId('dashboard-metric-open')).toHaveTextContent('1'),
    );
    // Solo se consultan las solicitudes abiertas (la 1 está en cotización; la 2 ya está contratada).
    await waitFor(() =>
      expect(screen.getByTestId('dashboard-metric-quotations')).toHaveTextContent('2'),
    );
    expect(screen.getByTestId('dashboard-metric-quotations')).toHaveTextContent('Cotizaciones recibidas');
    expect(quotationService.countSentForRequests).toHaveBeenCalledTimes(1);
    expect(quotationService.countSentForRequests).toHaveBeenCalledWith([1]);
    expect(quotationService.listForRequest).not.toHaveBeenCalled();
    expect(screen.getByTestId('dashboard-metric-hired')).toHaveTextContent('1');
    expect(screen.getByTestId('dashboard-metric-hired')).toHaveAttribute('href', '/trabajos-activos');
    expect(screen.getByTestId('dashboard-attention-hired')).toHaveAttribute('href', '/trabajos-activos');
    expect(screen.getByTestId('dashboard-attention-quotations')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-attention-hired')).toBeInTheDocument();
  });

  it('US resumen: el profesional ve métricas y avisos de sus demás zonas', async () => {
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
          serviceRequest: { id: 88, title: 'Trabajo en curso', status: 'HIRED' },
          client: { id: 301, fullName: 'Ana Martínez' },
        },
      ],
      page: 0,
      size: 50,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    });

    renderDashboard();

    await waitFor(() =>
      expect(screen.getByTestId('dashboard-metric-active-jobs')).toHaveTextContent('1'),
    );
    expect(screen.getByTestId('dashboard-metric-active-jobs')).toHaveAttribute('href', '/trabajos-activos');
    // Sin la métrica de urgentes: ese dato vive en "Requiere tu atención".
    expect(screen.queryByTestId('dashboard-metric-urgent')).not.toBeInTheDocument();
    expect(screen.getByTestId('dashboard-metric-quotations')).toHaveAttribute('href', '/mis-cotizaciones');
    expect(screen.getByTestId('dashboard-metric-accepted')).toHaveAttribute('href', '/mis-cotizaciones');
    expect(screen.getByTestId('dashboard-metric-accepted')).toHaveTextContent('Cotizaciones aceptadas');
    // Los accesos rápidos van arriba de todo, antes del resumen.
    const quick = screen.getByRole('heading', { name: 'Accesos rápidos' });
    const summary = screen.getByRole('heading', { name: 'Tu resumen' });
    expect(quick.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(await screen.findByTestId('dashboard-attention-active-jobs')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tu resumen', level: 2 })).toBeInTheDocument();
  });

  it('el Cliente ve actualizado el resumen al volver a la pestaña (una solicitud que pasó a trabajo activo)', async () => {
    const base = {
      description: 'd', tradeCode: null, tradeName: null, serviceLocation: 'x', availability: null,
      photos: [], createdAt: '2026-11-01T10:00:00Z', cancelReason: null, cancelledAt: null,
    };
    mockListMySolicitudes
      .mockResolvedValueOnce([{ ...base, id: 1, title: 'A', status: 'OPEN' }])
      .mockResolvedValue([{ ...base, id: 1, title: 'A', status: 'HIRED' }]);

    const realNow = Date.now;
    let offsetMs = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => realNow() + offsetMs);

    renderDashboard();

    await waitFor(() => expect(screen.getByTestId('dashboard-metric-open')).toHaveTextContent('1'));
    expect(screen.getByTestId('dashboard-metric-hired')).toHaveTextContent('0');

    // El guard de 30 s evita el refetch duplicado al volver enseguida.
    offsetMs = 31_000;
    window.dispatchEvent(new Event('focus'));

    await waitFor(() => expect(screen.getByTestId('dashboard-metric-open')).toHaveTextContent('0'));
    expect(screen.getByTestId('dashboard-metric-hired')).toHaveTextContent('1');
    vi.restoreAllMocks();
  });

  it('el dashboard del Cliente ya no incluye el contenedor "Cotizaciones recibidas"', async () => {
    renderDashboard();

    await screen.findByRole('heading', { name: 'Tu resumen' });
    expect(screen.queryByRole('heading', { name: 'Cotizaciones recibidas', level: 2 })).not.toBeInTheDocument();
  });

  it('el dashboard ya no incluye la sección "Trabajos activos" (ni cliente ni profesional)', async () => {
    renderDashboard();

    await screen.findByRole('heading', { name: 'Tu resumen' });
    expect(screen.queryByRole('heading', { name: 'Trabajos activos' })).not.toBeInTheDocument();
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
      await screen.findByRole('heading', { name: 'Solicitudes urgentes' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Solicitudes urgentes' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Cotizaciones enviadas' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Cotizaciones recibidas' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Favoritos' })).not.toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText('Buscar por oficio o nombre del profesional'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();

    const logo = screen.getByRole('img', { name: 'AlToque' });
    expect(logo).toHaveAttribute('data-role', 'professional');
    expect(logo).toHaveClass('alt-logo');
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
      await screen.findByRole('heading', { name: 'Tu resumen' }),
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
    // Al terminar el onboarding queda pendiente el recorrido guiado (se muestra una sola vez).
    expect(localStorage.getItem('al_toque_tour_pending_101_CLIENT')).toBe('1');
    // Y el recorrido arranca enseguida, sobre el mismo fondo atenuado del onboarding.
    expect(await screen.findByRole('dialog', { name: '¡Hola! Soy Zapi' })).toBeInTheDocument();
    expect(screen.getByTestId('guided-tour')).toBeInTheDocument();

    // Regresión: "Saltar" debía cerrar el recorrido pendiente (antes no hacía nada).
    await user.click(screen.getByRole('button', { name: 'Saltar' }));
    await waitFor(() => {
      expect(screen.queryByTestId('guided-tour')).not.toBeInTheDocument();
    });
    expect(localStorage.getItem('al_toque_tour_pending_101_CLIENT')).toBeNull();
  });

  it('el onboarding permite cancelar el registro cierra la sesión', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 102,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        profileCompleted: false,
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );

    renderDashboard();

    await user.click(screen.getByRole('button', { name: 'Cancelar registro' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Onboarding CLIENT' })).not.toBeInTheDocument();
    });
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('no abre el onboarding en sesiones legadas sin profileCompleted', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Tu resumen' }),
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

    await screen.findByRole('heading', { name: 'Tu resumen' });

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

  it('muestra el estado vacío de favoritos con enlace de acción', async () => {
    renderDashboard();

    const favsHeading = await screen.findByRole('heading', { name: 'Favoritos' });
    const favsSection = favsHeading.closest('section')!;
    expect(
      await within(favsSection).findByText('Todavía no guardaste favoritos'),
    ).toBeInTheDocument();
    expect(
      within(favsSection).getByRole('link', { name: 'Buscar profesionales' }),
    ).toHaveAttribute('href', '/buscar');
  });

  it('US 37: el dashboard del profesional lista solo solicitudes urgentes', async () => {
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
    vi.mocked(professionalSolicitudService.list).mockResolvedValue({
      content: [
        {
          id: 88,
          title: 'Pérdida de gas',
          description: 'Olor a gas',
          tradeCode: 'gas',
          tradeName: 'Gasista',
          serviceLocation: 'Caballito',
          distanceKm: 1.2,
          status: 'OPEN',
          isUrgent: true,
          createdAt: '2026-11-13T18:00:00Z',
        },
      ],
      page: 0,
      size: 6,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
    });

    renderDashboard();

    expect(await screen.findByText('Pérdida de gas')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-urgent-badge')).toBeInTheDocument();
    expect(professionalSolicitudService.list).toHaveBeenCalledWith(0, 20, { urgentOnly: true });
  });
});

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { useProfessionalSolicitudDetail } from '../hooks/useProfessionalSolicitudDetail';
import type { UseProfessionalSolicitudDetailResult } from '../hooks/useProfessionalSolicitudDetail';
import {
  SOLICITUD_NOT_AVAILABLE_MESSAGE,
} from '../hooks/useProfessionalSolicitudDetail';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { quotationService } from '../services/quotationService';
import { PROFESSIONAL_LOCATION_LAST_SYNC_KEY } from '../hooks/useProfessionalLocationSync';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalSolicitudErrorCode,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import type {
  ProfessionalQuotationDetail,
  QuotationResponse,
} from '../types/quotation';
import { QuotationApiError } from '../types/quotation';
import {
  clearProfessionalSolicitudMockScenario,
  getProfessionalSolicitudMockScenario,
} from '../utils/professionalSolicitudMockScenario';
import { ProfessionalSolicitudDetailPage } from './ProfessionalSolicitudDetailPage';

vi.mock('../hooks/useProfessionalSolicitudDetail', () => ({
  useProfessionalSolicitudDetail: vi.fn(),
  SOLICITUD_NOT_AVAILABLE_MESSAGE: 'La solicitud ya no está disponible',
}));

vi.mock('../services/quotationService', () => ({
  quotationService: {
    submit: vi.fn(),
    cancelMyQuotation: vi.fn(),
  },
}));

vi.mock('../hooks/useClientProfile', () => ({
  useClientProfile: vi.fn(() => ({
    isLoading: false,
    data: {
      clientId: 987654,
      fullName: 'Cliente Solicitante',
      avatarUrl: null,
      phone: null,
      approximateZone: 'Caballito',
      memberSince: '2026-01-01T00:00:00Z',
      averageRating: 5,
      totalReviewsCount: 1,
      totalRequestsCount: 2,
      completedHiringsCount: 1,
      reviews: [],
    },
    errorType: null,
    errorMessage: null,
    statusCode: 200,
    retry: vi.fn(),
  })),
}));

const mockedUseProfessionalSolicitudDetail = vi.mocked(
  useProfessionalSolicitudDetail,
);

const mockedQuotationSubmit = vi.mocked(quotationService.submit);
const mockedCancelQuotation = vi.mocked(quotationService.cancelMyQuotation);

const detail: ProfessionalServiceRequestDetail = {
  id: 7,
  title: 'Pérdida de agua en la cocina',
  description:
    'Se rompió una cañería debajo de la pileta y pierde agua constantemente.',
  tradeCode: 'PLOMERIA',
  tradeName: 'Plomería',
  serviceLocation: 'Caballito',
  distanceKm: 2.4,
  status: 'OPEN',
  createdAt: '2026-10-24T12:00:00Z',
  clientId: 987654,
  availability: 'Mañanas de 8 a 12',
  photos: [
    {
      id: 'foto-1',
      imageUrl: 'https://cdn.altoque.com/foto-1.jpg',
      displayOrder: 0,
    },
    {
      id: 'foto-2',
      imageUrl: 'https://cdn.altoque.com/foto-2.jpg',
      displayOrder: 1,
    },
  ],
};

function createHookResult(
  overrides: Partial<UseProfessionalSolicitudDetailResult> = {},
): UseProfessionalSolicitudDetailResult {
  return {
    status: 'idle',
    solicitud: null,
    error: null,
    retry: vi.fn(),
    refresh: vi.fn(),
    ...overrides,
  };
}

function createError(
  code: ProfessionalSolicitudErrorCode,
  statusCode?: number,
): ProfessionalSolicitudUiError {
  return { code, statusCode, message: `Mensaje de ${code}` };
}

function renderPage(id = '7') {
  return render(
    <MemoryRouter initialEntries={[`/solicitudes/${id}`]}>
      <AuthProvider>
        <Routes>
          <Route
            path="/solicitudes/:id"
            element={<ProfessionalSolicitudDetailPage />}
          />
          <Route path="/solicitudes" element={<p>Listado de solicitudes</p>} />
          <Route path="/trabajos-activos" element={<p>Panel de trabajos activos</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ProfessionalSolicitudDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedQuotationSubmit.mockReset();
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    clearProfessionalSolicitudMockScenario();
    sessionStorage.setItem(
      PROFESSIONAL_LOCATION_LAST_SYNC_KEY,
      String(Date.now()),
    );
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 202,
        fullName: 'Ana Profesional',
        email: 'ana@altoque.com',
        role: 'PROFESSIONAL',
        token: 'jwt-token-456',
        authenticatedAt: Date.now(),
      }),
    );
  });

  it.each(['abc', '1.5', '-2', '0'])(
    'con id inválido %s no pide datos y muestra Solicitud no encontrada',
    (invalidId) => {
      mockedUseProfessionalSolicitudDetail.mockReturnValue(createHookResult());

      renderPage(invalidId);

      expect(mockedUseProfessionalSolicitudDetail).toHaveBeenCalledWith(null);
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'Solicitud no encontrada',
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: '← Volver al listado' }),
      ).toHaveAttribute('href', '/mis-cotizaciones');
      expect(
        screen.queryByRole('button', { name: 'Reintentar' }),
      ).not.toBeInTheDocument();
    },
  );

  it('llama al hook con el id numérico de la ruta', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'loading' }),
    );

    renderPage('7');

    expect(mockedUseProfessionalSolicitudDetail).toHaveBeenCalledWith(7);
  });

  describe('navegación hacia atrás (contexto de origen)', () => {
    function renderFrom(entries: string[], index: number) {
      mockedUseProfessionalSolicitudDetail.mockReturnValue(
        createHookResult({ status: 'loading' }),
      );
      return render(
        <MemoryRouter initialEntries={entries} initialIndex={index}>
          <AuthProvider>
            <Routes>
              <Route path="/solicitudes/:id" element={<ProfessionalSolicitudDetailPage />} />
              <Route path="/mis-cotizaciones" element={<p>Pantalla Mis cotizaciones</p>} />
              <Route path="/dashboard" element={<p>Pantalla Dashboard</p>} />
              <Route path="/solicitudes" element={<p>Pantalla Solicitudes en tu zona</p>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      );
    }

    it('"Volver al listado" devuelve a la pantalla desde la que se entró, no a Solicitudes en tu zona', () => {
      renderFrom(['/dashboard', '/solicitudes/7'], 1);

      fireEvent.click(screen.getByRole('link', { name: '← Volver al listado' }));

      expect(screen.getByText('Pantalla Dashboard')).toBeInTheDocument();
      expect(screen.queryByText('Pantalla Solicitudes en tu zona')).not.toBeInTheDocument();
    });

    it('sin historial (acceso directo por URL) "Volver al listado" lleva a Mis cotizaciones', () => {
      renderFrom(['/solicitudes/7'], 0);

      fireEvent.click(screen.getByRole('link', { name: '← Volver al listado' }));

      expect(screen.getByText('Pantalla Mis cotizaciones')).toBeInTheDocument();
      expect(screen.queryByText('Pantalla Solicitudes en tu zona')).not.toBeInTheDocument();
    });

    it('la flecha del header vuelve al origen y, sin historial, cae en Mis cotizaciones', () => {
      const first = renderFrom(['/dashboard', '/solicitudes/7'], 1);
      fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
      expect(screen.getByText('Pantalla Dashboard')).toBeInTheDocument();
      first.unmount();

      renderFrom(['/solicitudes/7'], 0);
      fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
      expect(screen.getByText('Pantalla Mis cotizaciones')).toBeInTheDocument();
    });
  });

  it('muestra el esqueleto durante la carga y mantiene Volver al listado', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'loading' }),
    );

    renderPage();

    expect(
      screen.getByRole('status', { name: 'Cargando solicitud' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver al listado' }),
    ).toBeInTheDocument();
  });

  it('muestra el mensaje de 404 sin reintento', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({
        status: 'not-found',
        error: createError('NOT_FOUND', 404),
      }),
    );

    renderPage();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: SOLICITUD_NOT_AVAILABLE_MESSAGE,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver al listado' }),
    ).toBeInTheDocument();
  });

  it('redirige directo a Trabajos activos cuando el trabajo ya está activo, sin pantalla intermedia', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'active-work' }),
    );

    renderPage();

    expect(screen.getByText('Panel de trabajos activos')).toBeInTheDocument();
    expect(screen.queryByText('Este servicio ya está activo')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no renderiza nada en unauthorized', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'unauthorized' }),
    );

    const { container } = renderPage();

    expect(container).toBeEmptyDOMElement();
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['VALIDATION_ERROR', 400],
    ['SERVER_ERROR', 500],
    ['NETWORK_ERROR', undefined],
  ] as const)(
    'muestra el error %s con reintento',
    (code, statusCode) => {
      const retry = vi.fn();
      mockedUseProfessionalSolicitudDetail.mockReturnValue(
        createHookResult({
          status: 'error',
          error: createError(code, statusCode),
          retry,
        }),
      );

      renderPage();

      expect(screen.getByRole('alert')).toHaveTextContent(`Mensaje de ${code}`);
      expect(
        screen.getByRole('link', { name: '← Volver al listado' }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

      expect(retry).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['FORBIDDEN', 403],
    ['COVERAGE_NOT_CONFIGURED', 409],
  ] as const)(
    'muestra el error %s sin reintento',
    (code, statusCode) => {
      mockedUseProfessionalSolicitudDetail.mockReturnValue(
        createHookResult({
          status: 'error',
          error: createError(code, statusCode),
        }),
      );

      renderPage();

      expect(screen.getByRole('alert')).toHaveTextContent(`Mensaje de ${code}`);
      expect(
        screen.queryByRole('button', { name: 'Reintentar' }),
      ).not.toBeInTheDocument();
    },
  );

  it('renderiza el detalle completo con metadatos, secciones y galería', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Pérdida de agua en la cocina',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('Plomería')).toBeInTheDocument();
    expect(screen.getByText('Caballito')).toBeInTheDocument();
    expect(screen.getByText('Mañanas de 8 a 12')).toBeInTheDocument();
    expect(screen.getByText('2,4 km')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent(
      'Abierta',
    );
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Descripción del problema',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(detail.description)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Horarios y zona',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Caballito')).toHaveLength(1);
    expect(screen.getAllByText('Mañanas de 8 a 12')).toHaveLength(1);
    expect(
      screen.getByRole('img', {
        name: 'Foto 1 de la solicitud: Pérdida de agua en la cocina',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver al listado' }),
    ).toHaveAttribute('href', '/mis-cotizaciones');
  });

  it('no expone datos privados ni acciones prohibidas', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    const detailArticle = screen.getByRole('article');
    expect(within(detailArticle).queryByText('987654')).not.toBeInTheDocument();
    expect(within(detailArticle).queryByText(/clientId/i)).not.toBeInTheDocument();
    expect(within(detailArticle).queryByText(/contacto/i)).not.toBeInTheDocument();
    expect(within(detailArticle).queryByText(/precio/i)).not.toBeInTheDocument();
    expect(within(detailArticle).queryByText(/urgencia/i)).not.toBeInTheDocument();
    expect(
      within(detailArticle).queryByRole('button', { name: /cotizar/i }),
    ).not.toBeInTheDocument();
    expect(within(detailArticle).queryByText(/mapa/i)).not.toBeInTheDocument();
  });

  it('al cambiar el escenario del mock llama a retry', () => {
    const retry = vi.fn();
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail, retry }),
    );

    renderPage();

    fireEvent.change(screen.getByLabelText('Escenario de desarrollo'), {
      target: { value: 'detail-not-found' },
    });

    expect(retry).toHaveBeenCalledTimes(1);
    expect(getProfessionalSolicitudMockScenario()).toBe('detail-not-found');
  });

  it('no muestra el selector de escenarios con el mock apagado', () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'loading' }),
    );

    renderPage();

    expect(
      screen.queryByLabelText('Escenario de desarrollo'),
    ).not.toBeInTheDocument();
  });

  // ------------------------------------------------------------------
  // US 4B: envío de cotización
  // ------------------------------------------------------------------

  const createdQuotation: QuotationResponse = {
    id: 42,
    serviceRequestId: 7,
    amount: 15000,
    estimatedMinutes: 120,
    note: 'Materiales incluidos',
    distanceKm: 2.4,
    status: 'SENT',
    createdAt: '2026-10-26T18:00:00Z',
  };

  function openQuotationDialog(): void {
    fireEvent.click(
      screen.getByRole('button', { name: 'Enviar cotización' }),
    );
  }

  function submitValidQuotation(): void {
    fireEvent.change(screen.getByLabelText(/Costo estimado/), {
      target: { value: '15000' },
    });
    fireEvent.change(screen.getByLabelText(/Tiempo estimado/), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));
  }

  it('muestra Enviar cotización en una solicitud activa y abre el formulario', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    openQuotationDialog();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/Costo estimado/)).toHaveFocus();
  });

  it('muestra el indicador y oculta el botón cuando el detalle informa hasQuotation', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({
        status: 'success',
        solicitud: {
          ...detail,
          hasQuotation: true,
          myQuotation: {
            id: 42,
            amount: 15000,
            estimatedMinutes: 120,
            distanceKm: 2.4,
            status: 'SENT',
            createdAt: '2026-10-26T18:00:00Z',
          },
        },
      }),
    );

    renderPage();

    expect(screen.getByTestId('quotation-sent-indicator')).toBeInTheDocument();
    expect(screen.getByText(/15\.000/)).toBeInTheDocument();
    expect(screen.getByTestId('quotation-sent-distance')).toHaveTextContent(
      'A 2,4 km',
    );
    expect(
      screen.queryByRole('button', { name: 'Enviar cotización' }),
    ).not.toBeInTheDocument();
  });

  it('al cancelar la cotización refresca el detalle para actualizar el estado de la solicitud', async () => {
    const refresh = vi.fn();
    const cancelledQuotation: ProfessionalQuotationDetail = {
      id: 42,
      amount: 15000,
      estimatedMinutes: 120,
      note: null,
      distanceKm: 2.4,
      status: 'CANCELLED',
      createdAt: '2026-10-26T18:00:00Z',
      updatedAt: '2026-10-26T18:05:00Z',
      serviceRequest: {
        id: 7,
        title: detail.title,
        description: detail.description,
        status: 'OPEN',
        serviceLocation: detail.serviceLocation,
        serviceAddressNormalized: null,
        createdAt: detail.createdAt,
      },
      client: {
        id: 987654,
        fullName: 'Cliente Solicitante',
        email: 'cliente@altoque.com',
        locationZone: null,
      },
    };
    mockedCancelQuotation.mockResolvedValueOnce(cancelledQuotation);
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({
        status: 'success',
        refresh,
        solicitud: {
          ...detail,
          status: 'IN_QUOTATION',
          hasQuotation: true,
          myQuotation: {
            id: 42,
            amount: 15000,
            estimatedMinutes: 120,
            distanceKm: 2.4,
            status: 'SENT',
            createdAt: '2026-10-26T18:00:00Z',
          },
        },
      }),
    );

    renderPage();
    fireEvent.click(
      screen.getByRole('button', { name: 'Cancelar cotización' }),
    );
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Cancelar cotización',
      }),
    );

    await waitFor(() => {
      expect(mockedCancelQuotation).toHaveBeenCalledWith(42);
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('no muestra el botón con una sesión de cliente', () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 303,
        fullName: 'Cliente',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-789',
        authenticatedAt: Date.now(),
      }),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    expect(
      screen.queryByRole('button', { name: 'Enviar cotización' }),
    ).not.toBeInTheDocument();
  });

  it('envía la cotización, cierra el modal y muestra la confirmación', async () => {
    mockedQuotationSubmit.mockResolvedValueOnce(createdQuotation);
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(mockedQuotationSubmit).toHaveBeenCalledWith(7, {
      amount: 15000,
      estimatedMinutes: 120,
    });
    expect(
      screen.getByText('Cotización enviado correctamente'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('quotation-sent-indicator')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Enviar cotización' }),
    ).not.toBeInTheDocument();
  });

  it('no invoca la API de geolocalización al enviar la cotización', async () => {
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });
    mockedQuotationSubmit.mockResolvedValueOnce(createdQuotation);
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(mockedQuotationSubmit).toHaveBeenCalledTimes(1);
    });
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('ante un duplicado cierra el modal y muestra el indicador', async () => {
    mockedQuotationSubmit.mockRejectedValueOnce(
      new QuotationApiError(
        'Ya existe una cotización tuya para esta solicitud.',
        'DUPLICATE',
        409,
      ),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('quotation-sent-indicator')).toBeInTheDocument();
  });

  it('ante una solicitud no cotizable cierra el modal y oculta el botón', async () => {
    mockedQuotationSubmit.mockRejectedValueOnce(
      new QuotationApiError(
        'La solicitud ya no acepta nuevas cotizaciones.',
        'NOT_QUOTABLE',
        409,
      ),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      screen.getByText('Esta solicitud ya no acepta cotizaciones.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Enviar cotización' }),
    ).not.toBeInTheDocument();
  });

  it('ante un 404 cierra el modal y ofrece volver al listado', async () => {
    mockedQuotationSubmit.mockRejectedValueOnce(
      new QuotationApiError(
        'La solicitud no existe o no está disponible para tu perfil.',
        'NOT_FOUND',
        404,
      ),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      screen.getByText('La solicitud ya no está disponible'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /Volver al listado/ }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole('button', { name: 'Enviar cotización' }),
    ).not.toBeInTheDocument();
  });

  it('ante un 400 mantiene el modal abierto con el mensaje del backend', async () => {
    mockedQuotationSubmit.mockRejectedValueOnce(
      new QuotationApiError(
        'El costo debe ser mayor a cero',
        'VALIDATION_ERROR',
        400,
      ),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(
        screen.getByText('El costo debe ser mayor a cero'),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('ante un 500 ofrece reintentar el envío', async () => {
    mockedQuotationSubmit
      .mockRejectedValueOnce(
        new QuotationApiError(
          'Ocurrió un error en el servidor.',
          'SERVER_ERROR',
          500,
        ),
      )
      .mockResolvedValueOnce(createdQuotation);
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Reintentar' }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(mockedQuotationSubmit).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('quotation-sent-indicator')).toBeInTheDocument();
  });

  it('ante un 401 cierra la sesión local una sola vez', async () => {
    mockedQuotationSubmit.mockRejectedValueOnce(
      new QuotationApiError('Tu sesión expiró', 'UNAUTHORIZED', 401),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Enviar cotización' }),
    ).not.toBeInTheDocument();
  });

  it('deshabilita Confirmar mientras el envío está en curso', async () => {
    let resolveSubmit!: (value: QuotationResponse) => void;
    mockedQuotationSubmit.mockImplementationOnce(
      () =>
        new Promise<QuotationResponse>((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();
    openQuotationDialog();
    submitValidQuotation();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Enviando/ }),
      ).toBeDisabled();
    });
    expect(mockedQuotationSubmit).toHaveBeenCalledTimes(1);

    resolveSubmit(createdQuotation);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('permite cambiar el escenario del mock de cotización', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    fireEvent.change(screen.getByLabelText('Escenario de cotización'), {
      target: { value: 'duplicate' },
    });

    expect(screen.getByLabelText('Escenario de cotización')).toHaveValue(
      'duplicate',
    );
  });

  it('permite abrir y cerrar el modal con el perfil del solicitante', () => {
    mockedUseProfessionalSolicitudDetail.mockReturnValue(
      createHookResult({ status: 'success', solicitud: detail }),
    );

    renderPage();

    const viewProfileButton = screen.getByRole('button', {
      name: /Ver perfil del solicitante/i,
    });
    expect(viewProfileButton).toBeInTheDocument();

    fireEvent.click(viewProfileButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Perfil de Cliente Solicitante')).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: /Cerrar perfil/i });
    fireEvent.click(closeButton);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { useProfessionalSolicitudes } from '../hooks/useProfessionalSolicitudes';
import type { UseProfessionalSolicitudesResult } from '../hooks/useProfessionalSolicitudes';
import { quotationService } from '../services/quotationService';
import { QuotationApiError } from '../types/quotation';
import type {
  PagedProfessionalQuotationSummary,
  ProfessionalQuotationSummary,
} from '../types/quotation';
import type {
  ProfessionalServiceRequestSummary,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import {
  clearProfessionalSolicitudMockScenario,
  getProfessionalSolicitudMockScenario,
} from '../utils/professionalSolicitudMockScenario';
import { ProfessionalSolicitudesPage } from './ProfessionalSolicitudesPage';

vi.mock('../hooks/useProfessionalSolicitudes', () => ({
  useProfessionalSolicitudes: vi.fn(),
}));

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listMyQuotations: vi.fn(() =>
      Promise.resolve({
        content: [],
        page: 0,
        size: 100,
        totalElements: 0,
        totalPages: 0,
        isLast: true,
        hasNext: false,
      })
    ),
    submit: vi.fn(),
  },
}));

const mockedUseProfessionalSolicitudes = vi.mocked(useProfessionalSolicitudes);

const emptyQuotationPage: PagedProfessionalQuotationSummary = {
  content: [],
  page: 0,
  size: 100,
  totalElements: 0,
  totalPages: 0,
  isLast: true,
  hasNext: false,
};

function sentQuotationPage(
  serviceRequestId: number
): PagedProfessionalQuotationSummary {
  const summary: ProfessionalQuotationSummary = {
    id: 321,
    amount: 12000,
    estimatedMinutes: 90,
    status: 'SENT',
    createdAt: '2026-11-01T12:00:00Z',
    serviceRequest: {
      id: serviceRequestId,
      title: `Solicitud ${serviceRequestId}`,
      status: 'OPEN',
    },
    client: {
      id: 12,
      fullName: 'Cliente',
    },
  };
  return {
    ...emptyQuotationPage,
    content: [summary],
    totalElements: 1,
    totalPages: 1,
  };
}

const mockedListMyQuotations = vi.mocked(quotationService.listMyQuotations);
const mockedQuotationSubmit = vi.mocked(quotationService.submit);

function createRequest(
  id: number,
  overrides: Partial<ProfessionalServiceRequestSummary> = {}
): ProfessionalServiceRequestSummary {
  return {
    id,
    title: `Solicitud ${id}`,
    description: `Descripción ${id}`,
    tradeCode: 'PLOMERIA',
    tradeName: 'Plomería',
    serviceLocation: 'Caballito',
    distanceKm: 2.4,
    status: 'OPEN',
    createdAt: '2026-10-24T12:00:00Z',
    ...overrides,
  };
}

function createHookResult(
  overrides: Partial<UseProfessionalSolicitudesResult> = {}
): UseProfessionalSolicitudesResult {
  return {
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
    ...overrides,
  };
}

function renderPage(entry = '/solicitudes') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <ProfessionalSolicitudesPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('ProfessionalSolicitudesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'true');
    clearProfessionalSolicitudMockScenario();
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
      })
    );
  });

  it('muestra el título, el subtítulo y el esqueleto en loading', () => {
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({ status: 'loading', isLoading: true })
    );

    renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Solicitudes en tu zona' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Solicitudes activas que coinciden con tus oficios y tu radio de cobertura.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Cargando solicitudes' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('US 37: la pestaña Todas está activa por defecto y Urgentes aplica el filtro urgentOnly', () => {
    const applyFilters = vi.fn();
    mockedUseProfessionalSolicitudes.mockReturnValue(createHookResult({ applyFilters }));
    renderPage();

    expect(screen.getByRole('tab', { name: 'Todas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Urgentes' })).toHaveAttribute('aria-selected', 'false');
    expect(mockedUseProfessionalSolicitudes).toHaveBeenLastCalledWith({});

    fireEvent.click(screen.getByRole('tab', { name: 'Urgentes' }));

    expect(applyFilters).toHaveBeenCalledWith({ tradeCodes: [], urgentOnly: true });
    expect(screen.getByRole('tab', { name: 'Urgentes' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('tab', { name: 'Todas' }));
    expect(applyFilters).toHaveBeenLastCalledWith({ tradeCodes: [] });
  });

  it('US 37: abre con la pestaña Urgentes activa desde /solicitudes?filtro=urgentes', () => {
    mockedUseProfessionalSolicitudes.mockReturnValue(createHookResult());
    renderPage('/solicitudes?filtro=urgentes');

    expect(screen.getByRole('tab', { name: 'Urgentes' })).toHaveAttribute('aria-selected', 'true');
    expect(mockedUseProfessionalSolicitudes).toHaveBeenLastCalledWith({ urgentOnly: true });
  });

  it('US 37: limpiar filtros conserva la pestaña Urgentes', () => {
    const applyFilters = vi.fn();
    const clearFilters = vi.fn();
    mockedUseProfessionalSolicitudes.mockReturnValue(createHookResult({ applyFilters, clearFilters }));
    renderPage('/solicitudes?filtro=urgentes');

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    expect(applyFilters).toHaveBeenCalledWith({ urgentOnly: true });
    expect(clearFilters).not.toHaveBeenCalled();
  });

  it('aplica filtros de cercanía y calificación y permite limpiarlos', () => {
    const applyFilters = vi.fn();
    const clearFilters = vi.fn();
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({ applyFilters, clearFilters })
    );
    renderPage();
    fireEvent.change(screen.getByLabelText('Cercanía máxima (km)'), {
      target: { value: '20' },
    });
    fireEvent.change(screen.getByLabelText('Calificación mínima del cliente'), {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));
    expect(applyFilters).toHaveBeenCalledWith({
      tradeCodes: [],
      maxDistanceKm: 20,
      minClientRating: 4,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(clearFilters).toHaveBeenCalledTimes(1);
  });

  it('muestra el vacío de zona sin total cuando no hay elementos', () => {
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({ totalElements: 0, totalPages: 0 })
    );

    renderPage();

    expect(
      screen.getByText('Por ahora no hay solicitudes en tu zona')
    ).toBeInTheDocument();
    expect(screen.queryByText(/0 solicitudes/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Paginación de solicitudes' })
    ).not.toBeInTheDocument();
  });

  it('muestra el estado fuera de rango con total y sin paginación', () => {
    const goToFirstPage = vi.fn();
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({
        requests: [],
        totalElements: 25,
        totalPages: 2,
        hasNext: false,
        goToFirstPage,
      })
    );

    renderPage();

    expect(
      screen.getByText('No hay resultados en esta página')
    ).toBeInTheDocument();
    expect(screen.getByText('25 solicitudes')).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Paginación de solicitudes' })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Ir a la primera página' })
    );

    expect(goToFirstPage).toHaveBeenCalledTimes(1);
  });

  it('muestra el error y permite reintentar', () => {
    const retry = vi.fn();
    const error: ProfessionalSolicitudUiError = {
      code: 'SERVER_ERROR',
      message: 'Ocurrió un error en el servidor.',
      statusCode: 500,
    };
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({ status: 'error', error, retry })
    );

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ocurrió un error en el servidor.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('renderiza una tarjeta por solicitud sin datos privados', () => {
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({
        requests: [
          createRequest(1, { title: 'Pérdida de agua' }),
          createRequest(2, {
            title: 'Cambio de térmica',
            status: 'IN_QUOTATION',
          }),
        ],
        totalElements: 2,
        totalPages: 1,
        hasNext: false,
      })
    );

    renderPage();

    expect(
      screen.getByRole('heading', { name: 'Pérdida de agua' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Cambio de térmica' })
    ).toBeInTheDocument();
    expect(screen.getByText('En cotización')).toBeInTheDocument();
    expect(screen.queryByText(/clientId/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/contacto/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('muestra el total y la paginación con varias páginas', () => {
    const goToPage = vi.fn();
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({
        requests: [createRequest(1)],
        totalElements: 25,
        totalPages: 2,
        hasNext: true,
        goToPage,
      })
    );

    renderPage();

    expect(screen.getByText('25 solicitudes')).toBeInTheDocument();

    const pagination = screen.getByRole('navigation', {
      name: 'Paginación de solicitudes',
    });
    expect(pagination).toHaveTextContent('Página 1 de 2');

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));

    expect(goToPage).toHaveBeenCalledWith(1);
  });

  it('mantiene el total visible y oculta la paginación con una sola página', () => {
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({
        requests: [createRequest(1)],
        totalElements: 5,
        totalPages: 1,
        hasNext: false,
      })
    );

    renderPage();

    expect(screen.getByText('5 solicitudes')).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Paginación de solicitudes' })
    ).not.toBeInTheDocument();
  });

  it('al cambiar el escenario del mock llama a refetch', () => {
    const refetch = vi.fn();
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({
        requests: [createRequest(1)],
        totalElements: 1,
        refetch,
      })
    );

    renderPage();

    fireEvent.change(screen.getByLabelText('Escenario de desarrollo'), {
      target: { value: 'empty' },
    });

    expect(refetch).toHaveBeenCalledTimes(1);
    expect(getProfessionalSolicitudMockScenario()).toBe('empty');
  });

  it('no renderiza nada en unauthorized', () => {
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({ status: 'unauthorized' })
    );

    const { container } = renderPage();

    expect(container).toBeEmptyDOMElement();
    expect(
      screen.queryByRole('heading', { name: 'Solicitudes en tu zona' })
    ).not.toBeInTheDocument();
  });

  it('no muestra el selector de escenarios con el mock apagado', () => {
    vi.stubEnv('VITE_ENABLE_MOCK_API', 'false');
    mockedUseProfessionalSolicitudes.mockReturnValue(
      createHookResult({ requests: [createRequest(1)], totalElements: 1 })
    );

    renderPage();

    expect(
      screen.queryByLabelText('Escenario de desarrollo')
    ).not.toBeInTheDocument();
  });

  describe('cotización ya enviada (anti-duplicado US-4B)', () => {
    const requestsOf = (ids: number[]) =>
      ids.map((id) => createRequest(id, { title: `Solicitud ${id}` }));

    it('reemplaza el botón Cotizar por el badge estático en solicitudes ya cotizadas', async () => {
      mockedListMyQuotations.mockResolvedValue(sentQuotationPage(1));
      mockedUseProfessionalSolicitudes.mockReturnValue(
        createHookResult({
          requests: [...requestsOf([1, 2])],
          totalElements: 2,
          totalPages: 1,
        })
      );

      renderPage();

      await waitFor(() => {
        expect(screen.getAllByTestId('quotation-sent-badge')).toHaveLength(1);
      });
      expect(
        screen.queryByRole('button', {
          name: 'Enviar cotización para Solicitud 1',
        })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', {
          name: 'Enviar cotización para Solicitud 2',
        })
      ).toBeInTheDocument();
    });

    it('marca la solicitud como cotizada tras un 409 DUPLICATE y muestra el badge', async () => {
      mockedListMyQuotations.mockResolvedValue(emptyQuotationPage);
      mockedQuotationSubmit.mockRejectedValue(
        new QuotationApiError(
          'Ya existe una cotización tuya para esta solicitud.',
          'DUPLICATE',
          409
        )
      );
      const refetch = vi.fn();
      mockedUseProfessionalSolicitudes.mockReturnValue(
        createHookResult({
          requests: requestsOf([1]),
          totalElements: 1,
          refetch,
        })
      );

      renderPage();

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Enviar cotización para Solicitud 1',
        })
      );
      fireEvent.change(screen.getByLabelText(/Costo estimado/), {
        target: { value: '15000' },
      });
      fireEvent.change(screen.getByLabelText(/Tiempo estimado/), {
        target: { value: '120' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar envío' }));

      await waitFor(() => {
        expect(screen.getByTestId('quotation-sent-badge')).toBeInTheDocument();
      });
      expect(
        screen.queryByRole('button', {
          name: 'Enviar cotización para Solicitud 1',
        })
      ).not.toBeInTheDocument();
      expect(refetch).toHaveBeenCalled();
    });
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { useClientQuotations } from '../hooks/useClientQuotations';
import type { UseClientQuotationsResult } from '../hooks/useClientQuotations';
import type { QuotationSummary } from '../types/quotation';
import { ClientQuotationsPage } from './ClientQuotationsPage';

vi.mock('../hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(),
}));

const mockedUseClientQuotations = vi.mocked(useClientQuotations);

const quotation: QuotationSummary = {
  id: 101,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 45000,
  estimatedMinutes: 180,
  note: 'Incluye mano de obra y materiales básicos.',
  distanceKm: 3.2,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
  averageRating: 4.8,
  totalReviews: 25,
};

function createHookResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  const quotes = overrides.quotations ?? [];
  return {
    status: 'success',
    quotations: quotes,
    rawQuotations: overrides.rawQuotations ?? quotes,
    activeQuotationsCount:
      overrides.activeQuotationsCount ??
      (overrides.rawQuotations ?? quotes).filter((q) => q.status === 'SENT').length,
    serviceRequest: overrides.serviceRequest ?? null,
    error: null,
    reload: vi.fn(),
    sortBy: 'DATE_DESC',
    setSortBy: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
    ...overrides,
  };
}

function renderPage(path = '/solicitudes/2003/presupuestos') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route
            path="/solicitudes/:id/presupuestos"
            element={<ClientQuotationsPage />}
          />
          <Route path="/solicitudes/:id" element={<p>Detalle de la solicitud</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ClientQuotationsPage (US 19C, US 08)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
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
  });

  it('lista las cotizaciones recibidas con cabecera y badge de distancia (8.0)', async () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        quotations: [quotation],
        serviceRequest: {
          id: 2003,
          title: 'Instalación de aire split',
          description: 'Colocación en dormitorio',
          status: 'OPEN',
          serviceLocation: 'Palermo, CABA',
          tradeName: 'Aire acondicionado',
          createdAt: '2026-11-01T10:00:00Z',
        },
      }),
    );

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Cotizaciones recibidas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Juan García')).toBeInTheDocument();
    expect(screen.getByTestId('quotation-distance-badge')).toHaveTextContent(
      'A 3,2 km',
    );
    expect(screen.getByText('1 cotización')).toBeInTheDocument();
    expect(screen.getByText('Instalación de aire split')).toBeInTheDocument();
    expect(mockedUseClientQuotations).toHaveBeenCalledWith(2003);
  });

  it('US 16: muestra el panel de chat no disponible sin cotización aceptada', async () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({ quotations: [quotation] }),
    );

    renderPage();

    expect(
      await screen.findByTestId('chat-unavailable-panel'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('El chat todavía no está disponible'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('client-quotation-chat-locked'),
    ).toBeInTheDocument();
  });

  it('US 16: oculta el panel cuando hay una cotización aceptada con conversación', async () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        quotations: [
          { ...quotation, status: 'ACCEPTED', conversationId: 42 },
        ],
      }),
    );

    renderPage();

    expect(
      await screen.findByTestId('client-quotation-chat-button'),
    ).toHaveAttribute('href', '/chat?conversation=42');
    expect(
      screen.queryByTestId('chat-unavailable-panel'),
    ).not.toBeInTheDocument();
  });

  it('muestra el estado vacío con reloj de arena cuando no hay cotizaciones (8.3)', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult());

    renderPage();

    expect(
      screen.getByRole('heading', { name: 'Todavía no recibiste cotizaciones' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Te avisamos apenas un profesional cotice tu solicitud.'),
    ).toBeInTheDocument();
  });

  it('muestra el error y reintenta', async () => {
    const reload = vi.fn();
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        status: 'error',
        error: { code: 'NETWORK_ERROR', message: 'Sin conexión' },
        reload,
      }),
    );

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('informa cuando el id de la ruta es inválido', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult({ status: 'idle' }));

    renderPage('/solicitudes/abc/presupuestos');

    expect(screen.getByText('Solicitud no válida')).toBeInTheDocument();
    expect(mockedUseClientQuotations).toHaveBeenCalledWith(null);
  });

  it('redirige directo al detalle de la solicitud ante un 404 de un trabajo ya activo', () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        status: 'error',
        error: { code: 'NOT_FOUND', message: 'La solicitud ya no está disponible' },
        serviceRequest: {
          id: 2003,
          title: 'Instalación de aire split',
          description: 'Colocación en dormitorio',
          status: 'HIRED',
          serviceLocation: 'Palermo, CABA',
          createdAt: '2026-11-01T10:00:00Z',
        },
      }),
    );

    renderPage();

    // Sin pantalla ni modal intermedios: se llega al detalle de la solicitud.
    expect(screen.getByText('Detalle de la solicitud')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Este servicio ya está activo')).not.toBeInTheDocument();
  });

  it('US-39: fuerza el filtro ALL cuando el asistente enlaza una cotización', async () => {
    const setStatusFilter = vi.fn();
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        quotations: [quotation],
        statusFilter: 'SENT',
        setStatusFilter,
      }),
    );

    renderPage('/solicitudes/2003/presupuestos?cotizacion=101');

    await waitFor(() => {
      expect(setStatusFilter).toHaveBeenCalledWith('ALL');
    });
  });

  it('mantiene el error con reintento cuando el 404 no corresponde a un trabajo activo', () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        status: 'error',
        error: { code: 'NOT_FOUND', message: 'La solicitud ya no está disponible' },
        serviceRequest: {
          id: 2003,
          title: 'Instalación de aire split',
          description: 'Colocación en dormitorio',
          status: 'OPEN',
          serviceLocation: 'Palermo, CABA',
          createdAt: '2026-11-01T10:00:00Z',
        },
      }),
    );

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La solicitud ya no está disponible',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

/**
 * Tests del flujo de aceptación de cotización (US 9) en la página de
 * cotizaciones del cliente: botón, modal de confirmación final, resultado
 * (reload + banner de éxito con chat) y errores.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { useAcceptQuotation } from '../hooks/useAcceptQuotation';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { useSolicitudDetail } from '../hooks/useSolicitudDetail';
import type { UseAcceptQuotationResult } from '../hooks/useAcceptQuotation';
import type { UseClientQuotationsResult } from '../hooks/useClientQuotations';
import type { QuotationSummary } from '../types/quotation';
import { ClientQuotationsPage } from './ClientQuotationsPage';

vi.mock('../hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(),
}));
vi.mock('../hooks/useSolicitudDetail', () => ({
  useSolicitudDetail: vi.fn(),
}));
vi.mock('../hooks/useAcceptQuotation', () => ({
  useAcceptQuotation: vi.fn(),
}));

const mockedUseClientQuotations = vi.mocked(useClientQuotations);
const mockedUseSolicitudDetail = vi.mocked(useSolicitudDetail);
const mockedUseAcceptQuotation = vi.mocked(useAcceptQuotation);

const quotation: QuotationSummary = {
  id: 101,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 45000,
  estimatedMinutes: 180,
  note: null,
  distanceKm: 3.2,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

const rejectedQuotation: QuotationSummary = {
  ...quotation,
  id: 102,
  professionalName: 'Otro Profesional',
  status: 'REJECTED',
};

function createQuotationsResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  const items = overrides.quotations ?? [quotation, rejectedQuotation];
  return {
    status: 'success',
    quotations: items,
    rawQuotations: overrides.rawQuotations ?? items,
    serviceRequest: null,
    error: null,
    reload: vi.fn(),
    sortBy: 'DATE_DESC',
    setSortBy: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
    ...overrides,
  };
}

function createAcceptResult(
  overrides: Partial<UseAcceptQuotationResult> = {},
): UseAcceptQuotationResult {
  return {
    status: 'idle',
    accepted: null,
    error: null,
    accept: vi.fn(async () => ({
      quotationId: 101,
      serviceRequestId: 2003,
      serviceRequestStatus: 'HIRED',
      conversationId: 15,
      amount: 45000,
      acceptedAt: '2026-10-30T21:00:00Z',
    })),
    reset: vi.fn(),
    ...overrides,
  };
}

function createDetailResult(status: 'success' | 'error', responseStatus: string) {
  return {
    status,
    solicitud: {
      id: 2003,
      status: responseStatus,
    },
    error: null,
  } as unknown as ReturnType<typeof useSolicitudDetail>;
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
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ClientQuotationsPage — aceptación de cotización (US 9)', () => {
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
    mockedUseClientQuotations.mockReturnValue(createQuotationsResult());
    mockedUseSolicitudDetail.mockReturnValue(
      createDetailResult('success', 'IN_QUOTATION'),
    );
    mockedUseAcceptQuotation.mockReturnValue(createAcceptResult());
  });

  it('habilita "Aceptar cotización" para una cotización SENT con solicitud activa', () => {
    renderPage();
    expect(screen.getByTestId('accept-quotation-button')).toBeInTheDocument();
    expect(screen.queryByTestId('quotation-status-rejected')).toHaveTextContent(
      'Rechazado',
    );
  });

  it('no ofrece el botón si la solicitud ya está contratada', () => {
    mockedUseSolicitudDetail.mockReturnValue(createDetailResult('success', 'HIRED'));
    renderPage();
    expect(
      screen.queryByTestId('accept-quotation-button'),
    ).not.toBeInTheDocument();
  });

  it('criterio 1: el botón abre el modal de confirmación final con resumen y aviso', async () => {
    renderPage();
    await userEvent.click(screen.getByTestId('accept-quotation-button'));

    expect(screen.getByTestId('accept-quotation-dialog')).toBeInTheDocument();
    expect(screen.getByTestId('accept-quotation-professional')).toHaveTextContent(
      'Juan García',
    );
    expect(screen.getByTestId('accept-quotation-amount')).toHaveTextContent(
      '$ 45.000,00',
    );
    const dialog = screen.getByTestId('accept-quotation-dialog');
    expect(dialog).toHaveTextContent('Rechazadas');
    expect(dialog).toHaveTextContent('no es posible deshacer');
    expect(screen.getByRole('button', { name: 'Confirmar contratación' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  });

  it('criterio 2, 3 y 4: al confirmar llama al service, recarga y muestra el banner con chat', async () => {
    const accept = vi.fn(createAcceptResult().accept);
    const reload = vi.fn();
    const reset = vi.fn();
    mockedUseAcceptQuotation.mockReturnValue(
      createAcceptResult({ accept, reset }),
    );
    mockedUseClientQuotations.mockReturnValue(
      createQuotationsResult({ reload }),
    );

    renderPage();
    await userEvent.click(screen.getByTestId('accept-quotation-button'));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar contratación' }));

    expect(accept).toHaveBeenCalledWith(2003, 101);
    await waitFor(() => {
      expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument();
      expect(screen.getByTestId('hire-chat-link')).toHaveAttribute(
        'href',
        '/chat?conversation=15',
      );
      expect(reload).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('accept-quotation-dialog')).not.toBeInTheDocument();
    });
  });

  it('criterio 1: Cancelar cierra el modal sin llamar al service', async () => {
    const accept = vi.fn(createAcceptResult().accept);
    mockedUseAcceptQuotation.mockReturnValue(createAcceptResult({ accept }));

    renderPage();
    await userEvent.click(screen.getByTestId('accept-quotation-button'));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByTestId('accept-quotation-dialog')).not.toBeInTheDocument();
    expect(accept).not.toHaveBeenCalled();
  });

  it('muestra el error de la API dentro del modal si la aceptación falla', async () => {
    const accept = vi.fn(async () => null);
    mockedUseAcceptQuotation.mockReturnValue(
      createAcceptResult({
        status: 'error',
        accept,
        error: {
          code: 'REQUEST_NOT_ACTIVE',
          message: 'La solicitud ya está contratada, completada o cancelada.',
        },
      }),
    );

    renderPage();
    await userEvent.click(screen.getByTestId('accept-quotation-button'));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar contratación' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La solicitud ya está contratada, completada o cancelada.',
    );
  });
});

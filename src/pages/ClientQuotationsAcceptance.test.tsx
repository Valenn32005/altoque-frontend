/**
 * Tests del flujo de contratación y pago (US 13) en la página de cotizaciones del
 * cliente: "Contratar" navega a la página de pago (ya no abre un diálogo) y, al volver
 * con el pago aprobado, se muestra el banner con comprobante, chat y detalle del pago.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { useSolicitudDetail } from '../hooks/useSolicitudDetail';
import type { UseClientQuotationsResult } from '../hooks/useClientQuotations';
import type { AcceptAndPayResponse } from '../types/payment';
import type { QuotationSummary } from '../types/quotation';
import { ClientQuotationsPage } from './ClientQuotationsPage';

vi.mock('../hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(),
}));
vi.mock('../hooks/useSolicitudDetail', () => ({
  useSolicitudDetail: vi.fn(),
}));

const mockedUseClientQuotations = vi.mocked(useClientQuotations);
const mockedUseSolicitudDetail = vi.mocked(useSolicitudDetail);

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

const approved: AcceptAndPayResponse = {
  paymentId: 777,
  serviceRequestId: 2003,
  quotationId: 101,
  status: 'RETAINED',
  grossAmount: 45000,
  commissionAmount: 4500,
  netAmount: 40500,
  receiptNumber: 'AT-2026-000042',
  conversationId: 15,
  retainedAt: '2026-11-10T13:00:00Z',
};

function createQuotationsResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  const items = overrides.quotations ?? [quotation, rejectedQuotation];
  return {
    status: 'success',
    quotations: items,
    rawQuotations: overrides.rawQuotations ?? items,
    activeQuotationsCount: items.filter((q) => q.status === 'SENT').length,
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

function createDetailResult(status: 'success' | 'error', responseStatus: string) {
  return {
    status,
    solicitud: {
      id: 2003,
      title: 'Instalación de aire acondicionado',
      status: responseStatus,
    },
    error: null,
  } as unknown as ReturnType<typeof useSolicitudDetail>;
}

function CheckoutStub() {
  const location = useLocation();
  return <div data-testid="checkout-stub">{location.pathname}</div>;
}

function renderPage(
  entry: string | { pathname: string; state: unknown } = '/solicitudes/2003/presupuestos',
) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <Routes>
          <Route path="/solicitudes/:id/presupuestos" element={<ClientQuotationsPage />} />
          <Route
            path="/solicitudes/:id/presupuestos/:quotationId/pago"
            element={<CheckoutStub />}
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ClientQuotationsPage — contratar y pagar (US 13)', () => {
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
    mockedUseSolicitudDetail.mockReturnValue(createDetailResult('success', 'IN_QUOTATION'));
  });

  it('ofrece "Contratar" para una cotización SENT con solicitud activa', () => {
    renderPage();

    expect(screen.getByTestId('accept-quotation-button')).toHaveTextContent('Contratar');
    expect(screen.queryByTestId('quotation-status-rejected')).toHaveTextContent('Rechazado');
  });

  it('no ofrece el botón si la solicitud ya está contratada', () => {
    mockedUseSolicitudDetail.mockReturnValue(createDetailResult('success', 'HIRED'));
    renderPage();

    expect(screen.queryByTestId('accept-quotation-button')).not.toBeInTheDocument();
  });

  it('"Contratar" navega a la página de pago de esa cotización y no abre ningún diálogo', async () => {
    renderPage();

    await userEvent.click(screen.getByTestId('accept-quotation-button'));

    expect(await screen.findByTestId('checkout-stub')).toHaveTextContent(
      '/solicitudes/2003/presupuestos/101/pago',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByTestId('accept-and-pay-dialog')).not.toBeInTheDocument();
  });

  it('al volver con el pago aprobado muestra el banner con comprobante, chat y detalle', () => {
    renderPage({ pathname: '/solicitudes/2003/presupuestos', state: { hiredPayment: approved } });

    expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument();
    expect(screen.getByTestId('hire-receipt-number')).toHaveTextContent('AT-2026-000042');
    expect(screen.getByTestId('hire-chat-link')).toHaveAttribute('href', '/chat?conversation=15');
    expect(screen.getByTestId('hire-receipt-link')).toHaveAttribute('href', '/mis-pagos/777');
  });

  it('la flecha "Mis solicitudes" va primero, a todo el ancho y en verde; el cartel de contratación queda debajo', () => {
    renderPage({ pathname: '/solicitudes/2003/presupuestos', state: { hiredPayment: approved } });

    const back = screen.getByRole('link', { name: 'Mis solicitudes' });
    const banner = screen.getByTestId('hire-success-banner');

    // El cartel viene después de la flecha en el documento.
    expect(back.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // La flecha queda fuera del contenedor de lectura (pegada al costado izquierdo); el cartel dentro.
    expect(back.closest('.max-w-4xl')).toBeNull();
    expect(banner.closest('.max-w-4xl')).not.toBeNull();
    // Pantalla de cliente: verde de marca, sin azul.
    expect(back.className).toContain('text-brand-green-dark');
    expect(back.className).not.toMatch(/blue/);
  });

  it('sin pago en el estado de navegación no muestra el banner', () => {
    renderPage();
    expect(screen.queryByTestId('hire-success-banner')).not.toBeInTheDocument();
  });

  it('ignora un estado de navegación que no es un pago aprobado válido', () => {
    renderPage({
      pathname: '/solicitudes/2003/presupuestos',
      state: { hiredPayment: { receiptNumber: 'AT-FALSO' } },
    });

    expect(screen.queryByTestId('hire-success-banner')).not.toBeInTheDocument();
  });
});

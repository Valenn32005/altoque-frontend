import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from '../../services/paymentService';
import { PaymentApiError, type ClientPaymentDetail } from '../../types/payment';
import { SolicitudPaymentCard } from './SolicitudPaymentCard';

vi.mock('../../services/paymentService', () => ({
  paymentService: { getClientPaymentDetail: vi.fn() },
}));

const mockedDetail = vi.mocked(paymentService.getClientPaymentDetail);

function detail(overrides: Partial<ClientPaymentDetail> = {}): ClientPaymentDetail {
  return {
    id: 101,
    serviceRequestId: 45,
    serviceRequestTitle: 'Arreglo eléctrico',
    quotationId: 12,
    professionalId: 3,
    professionalName: 'Carlos',
    grossAmount: 15000,
    commissionAmount: 1500,
    netAmount: 13500,
    status: 'PENDING_RELEASE',
    paymentMethodCode: 'APRO',
    receiptNumber: 'AT-2026-000001',
    hasOpenDispute: false,
    retainedAt: '2026-11-08T13:00:00Z',
    serviceCompletedAt: '2026-11-09T13:00:00Z',
    releaseDueAt: '2026-11-11T13:00:00Z',
    creditedAt: null,
    ...overrides,
  };
}

function renderCard(paymentId: number | null | undefined) {
  return render(
    <MemoryRouter>
      <SolicitudPaymentCard paymentId={paymentId} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-10T01:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SolicitudPaymentCard (US 13)', () => {
  it.each([null, undefined])('sin pago (%s) no renderiza nada ni consulta la API', (paymentId) => {
    const { container } = renderCard(paymentId);

    expect(container).toBeEmptyDOMElement();
    expect(mockedDetail).not.toHaveBeenCalled();
  });

  it('consulta el pago por su id y muestra comprobante, estado y enlace al detalle', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    renderCard(101);

    expect(screen.getByRole('status', { name: 'Cargando el estado del pago' })).toBeInTheDocument();
    expect(await screen.findByTestId('solicitud-payment-receipt')).toHaveTextContent('AT-2026-000001');
    expect(screen.getByTestId('payment-status-badge')).toHaveTextContent('Pagado');
    expect(screen.getByTestId('solicitud-payment-link')).toHaveAttribute('href', '/mis-pagos/101');
    expect(mockedDetail).toHaveBeenCalledWith(101);
  });

  it('PENDING_RELEASE no muestra la cuenta regresiva ni el plazo de liberación', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    renderCard(101);

    expect(await screen.findByTestId('solicitud-payment-receipt')).toBeInTheDocument();
    expect(screen.queryByTestId('release-window-remaining')).not.toBeInTheDocument();
    expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
  });

  it('un pago CREDITED se muestra como pagado, sin hablar de acreditación', async () => {
    mockedDetail.mockResolvedValueOnce(detail({ status: 'CREDITED', creditedAt: '2026-11-11T13:15:00Z' }));
    renderCard(101);

    expect(await screen.findByTestId('payment-status-badge')).toHaveTextContent('Pagado');
    expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
  });

  it('con hasOpenDispute muestra "En reclamo"', async () => {
    mockedDetail.mockResolvedValueOnce(detail({ hasOpenDispute: true }));
    renderCard(101);

    expect(await screen.findByTestId('dispute-banner')).toHaveTextContent('En reclamo');
  });

  it('no muestra comisión ni neto al cliente', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    renderCard(101);
    await screen.findByTestId('solicitud-payment-receipt');

    expect(document.body.textContent).not.toMatch(/comisi[oó]n/i);
    expect(document.body.textContent).not.toContain('13.500,00');
  });

  it('un error no rompe la pantalla: avisa y permite reintentar', async () => {
    mockedDetail
      .mockRejectedValueOnce(new PaymentApiError('sin red', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(detail());
    renderCard(101);

    expect(await screen.findByTestId('solicitud-payment-error')).toHaveTextContent('No pudimos cargar el estado del pago');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByTestId('solicitud-payment-receipt')).toBeInTheDocument();
  });

  it('un 404 avisa sin ofrecer reintento', async () => {
    mockedDetail.mockRejectedValueOnce(new PaymentApiError('no existe', 'RESOURCE_NOT_FOUND', 404));
    renderCard(999);

    expect(await screen.findByTestId('solicitud-payment-error')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });

  it('no usa azul de marca (pantalla de cliente)', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    renderCard(101);

    expect((await screen.findByTestId('solicitud-payment-card')).outerHTML).not.toMatch(/brand-blue/);
  });
});

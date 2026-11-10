/**
 * Tests del flujo de contratación y pago (US 13) en la página de cotizaciones del
 * cliente: botón "Contratar", diálogo de pago con la pasarela simulada, resultado
 * (recarga + banner con comprobante, chat y detalle del pago) y errores.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { paymentService } from '../services/paymentService';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { useSolicitudDetail } from '../hooks/useSolicitudDetail';
import type { UseClientQuotationsResult } from '../hooks/useClientQuotations';
import {
  PAYMENT_ERROR_MESSAGES,
  PaymentApiError,
  type AcceptAndPayResponse,
  type PaymentErrorCode,
} from '../types/payment';
import type { QuotationSummary } from '../types/quotation';
import { ClientQuotationsPage } from './ClientQuotationsPage';

vi.mock('../hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(),
}));
vi.mock('../hooks/useSolicitudDetail', () => ({
  useSolicitudDetail: vi.fn(),
}));
vi.mock('../services/paymentService', () => ({
  paymentService: { acceptAndPay: vi.fn() },
}));

const mockedUseClientQuotations = vi.mocked(useClientQuotations);
const mockedUseSolicitudDetail = vi.mocked(useSolicitudDetail);
const mockedAcceptAndPay = vi.mocked(paymentService.acceptAndPay);

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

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

function apiError(code: PaymentErrorCode, statusCode?: number, isNetworkError = false) {
  return new PaymentApiError(PAYMENT_ERROR_MESSAGES[code], code, statusCode, isNetworkError);
}

function renderPage(path = '/solicitudes/2003/presupuestos') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/solicitudes/:id/presupuestos" element={<ClientQuotationsPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function openPaymentDialog() {
  await userEvent.click(screen.getByTestId('accept-quotation-button'));
  return screen.getByTestId('accept-and-pay-dialog');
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

  it('abre el paso de pago con resumen, aviso de entorno de pruebas y medios simulados', async () => {
    renderPage();
    const dialog = await openPaymentDialog();

    expect(screen.getByTestId('accept-and-pay-professional')).toHaveTextContent('Juan García');
    expect(screen.getByTestId('accept-and-pay-service')).toHaveTextContent('Instalación de aire acondicionado');
    expect(screen.getByTestId('accept-and-pay-amount')).toHaveTextContent('$ 45.000,00');
    expect(screen.getByTestId('test-environment-notice')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(dialog).toHaveTextContent('no es posible deshacer');
    expect(screen.getByRole('button', { name: 'Aceptar y pagar' })).toBeInTheDocument();
    expect(mockedAcceptAndPay).not.toHaveBeenCalled();
  });

  it('al pagar envía medio e idempotencyKey UUID v4 (sin monto), recarga y muestra el banner con comprobante, chat y detalle', async () => {
    const reload = vi.fn();
    mockedUseClientQuotations.mockReturnValue(createQuotationsResult({ reload }));
    mockedAcceptAndPay.mockResolvedValueOnce(approved);

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

    await waitFor(() => {
      expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument();
    });
    expect(mockedAcceptAndPay).toHaveBeenCalledWith(2003, 101, {
      idempotencyKey: expect.stringMatching(UUID_V4),
      paymentMethodCode: 'WALLET',
    });
    expect(Object.keys(mockedAcceptAndPay.mock.calls[0][2]).sort()).toEqual(['idempotencyKey', 'paymentMethodCode']);
    expect(screen.getByTestId('hire-receipt-number')).toHaveTextContent('AT-2026-000042');
    expect(screen.getByTestId('hire-chat-link')).toHaveAttribute('href', '/chat?conversation=15');
    expect(screen.getByTestId('hire-receipt-link')).toHaveAttribute('href', '/mis-pagos/777');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('accept-and-pay-dialog')).not.toBeInTheDocument();
  });

  it('Cancelar cierra el diálogo sin llamar al servicio', async () => {
    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByTestId('accept-and-pay-dialog')).not.toBeInTheDocument();
    expect(mockedAcceptAndPay).not.toHaveBeenCalled();
  });

  it('bloquea el doble clic mientras el pago está en curso', async () => {
    let resolvePayment: (value: AcceptAndPayResponse) => void = () => undefined;
    mockedAcceptAndPay.mockReturnValueOnce(
      new Promise<AcceptAndPayResponse>((resolve) => {
        resolvePayment = resolve;
      }),
    );

    renderPage();
    await openPaymentDialog();
    const payButton = screen.getByRole('button', { name: 'Aceptar y pagar' });
    await userEvent.dblClick(payButton);

    expect(await screen.findByRole('button', { name: 'Procesando pago...' })).toBeDisabled();
    expect(mockedAcceptAndPay).toHaveBeenCalledTimes(1);

    resolvePayment(approved);
    await waitFor(() => expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument());
  });

  it.each<[PaymentErrorCode, number]>([
    ['PAYMENT_INSUFFICIENT_FUNDS', 402],
    ['PAYMENT_DECLINED_BY_ISSUER', 402],
    ['PAYMENT_ALREADY_IN_PROGRESS', 409],
    ['PAYMENT_ATTEMPT_EXPIRED', 409],
    ['PAYMENT_ATTEMPT_COMPENSATED', 409],
    ['PAYMENT_PERSISTENCE_ERROR', 500],
  ])('ante %s muestra el mensaje en el diálogo, que sigue abierto y no contrata', async (code, status) => {
    mockedAcceptAndPay.mockRejectedValueOnce(apiError(code, status));

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(PAYMENT_ERROR_MESSAGES[code]);
    expect(screen.getByTestId('accept-and-pay-dialog')).toBeInTheDocument();
    expect(screen.queryByTestId('hire-success-banner')).not.toBeInTheDocument();
  });

  it('tras un rechazo 402 permite pagar con otro medio usando una clave nueva', async () => {
    mockedAcceptAndPay
      .mockRejectedValueOnce(apiError('PAYMENT_INSUFFICIENT_FUNDS', 402))
      .mockResolvedValueOnce(approved);

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('radio', { name: /Tarjeta sin fondos/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));
    await screen.findByRole('alert');

    await userEvent.click(screen.getByRole('radio', { name: /Tarjeta aprobada/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

    await waitFor(() => expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument());
    const firstKey = mockedAcceptAndPay.mock.calls[0][2].idempotencyKey;
    const secondKey = mockedAcceptAndPay.mock.calls[1][2].idempotencyKey;
    expect(secondKey).not.toBe(firstKey);
    expect(mockedAcceptAndPay.mock.calls[1][2].paymentMethodCode).toBe('APRO');
  });

  it('tras un error de red el botón "Reintentar" reenvía con la MISMA clave de idempotencia', async () => {
    mockedAcceptAndPay
      .mockRejectedValueOnce(apiError('NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(approved);

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(PAYMENT_ERROR_MESSAGES.NETWORK_ERROR);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument());
    expect(mockedAcceptAndPay.mock.calls[1][2].idempotencyKey).toBe(mockedAcceptAndPay.mock.calls[0][2].idempotencyKey);
  });

  it('ante un 409 PAYMENT_IN_PROGRESS informa y permite reintentar con la misma clave', async () => {
    mockedAcceptAndPay
      .mockRejectedValueOnce(apiError('PAYMENT_IN_PROGRESS', 409))
      .mockResolvedValueOnce(approved);

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(PAYMENT_ERROR_MESSAGES.PAYMENT_IN_PROGRESS);

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(screen.getByTestId('hire-success-banner')).toBeInTheDocument());

    expect(mockedAcceptAndPay.mock.calls[1][2].idempotencyKey).toBe(mockedAcceptAndPay.mock.calls[0][2].idempotencyKey);
  });

  it('ante QUOTATION_CONFLICT ofrece actualizar la pantalla, que cierra el diálogo y recarga', async () => {
    const reload = vi.fn();
    mockedUseClientQuotations.mockReturnValue(createQuotationsResult({ reload }));
    mockedAcceptAndPay.mockRejectedValueOnce(apiError('QUOTATION_CONFLICT', 409));

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));
    await screen.findByRole('alert');

    await userEvent.click(screen.getByRole('button', { name: 'Actualizar pantalla' }));

    expect(screen.queryByTestId('accept-and-pay-dialog')).not.toBeInTheDocument();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('el botón "Contratar" deja de ofrecerse mientras hay un pago en curso', async () => {
    mockedAcceptAndPay.mockReturnValueOnce(new Promise<AcceptAndPayResponse>(() => undefined));

    renderPage();
    await openPaymentDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Aceptar y pagar' }));

    await waitFor(() => {
      expect(screen.queryByTestId('accept-quotation-button')).not.toBeInTheDocument();
    });
  });
});

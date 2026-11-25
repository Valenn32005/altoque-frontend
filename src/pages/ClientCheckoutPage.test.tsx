/**
 * Tests de la página de pago de la contratación (US 13): resumen con el monto del
 * servidor, tarjeta visual con resultado según el número (1111/2222/3333), saldo y recarga de billetera,
 * errores, idempotencia y seguridad de datos de tarjeta (solo valores falsos).
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { paymentService } from '../services/paymentService';
import { walletService } from '../services/walletService';
import { chatService } from '../services/chatService';
import { solicitudService } from '../services/solicitudService';
import { useClientQuotations } from '../hooks/useClientQuotations';
import type { UseClientQuotationsResult } from '../hooks/useClientQuotations';
import {
  PAYMENT_ERROR_MESSAGES,
  PaymentApiError,
  type AcceptAndPayResponse,
  type PaymentErrorCode,
} from '../types/payment';
import type { QuotationSummary } from '../types/quotation';
import { ClientCheckoutPage } from './ClientCheckoutPage';

vi.mock('../hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(),
}));
vi.mock('../services/paymentService', () => ({
  paymentService: { acceptAndPay: vi.fn() },
}));
vi.mock('../services/walletService', () => ({
  walletService: { getWallet: vi.fn(), topUp: vi.fn() },
}));

vi.mock('../services/chatService', () => ({
  chatService: { sendMessage: vi.fn() },
}));
vi.mock('../services/solicitudService', () => ({
  solicitudService: { getMy: vi.fn() },
}));

const mockedSendMessage = vi.mocked(chatService.sendMessage);
const mockedGetMy = vi.mocked(solicitudService.getMy);
const mockedUseClientQuotations = vi.mocked(useClientQuotations);
const mockedAcceptAndPay = vi.mocked(paymentService.acceptAndPay);
const mockedGetWallet = vi.mocked(walletService.getWallet);
const mockedTopUp = vi.mocked(walletService.topUp);

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const FAKE_NUMBER = '1111222233334444';
const DECLINED_NUMBER = '1111111111111111';
const NO_FUNDS_NUMBER = '2222222222222222';
const APPROVED_NUMBER = '3333333333333333';
const FAKE_NAME = 'ANA PRUEBA';
const FAKE_CVV = '123';

const CHECKOUT_PATH = '/solicitudes/2003/presupuestos/101/pago';
const LIST_PATH = '/solicitudes/2003/presupuestos';

const quotation: QuotationSummary = {
  id: 101,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 45000,
  visitCost: 15000,
  estimatedMinutes: 180,
  note: null,
  distanceKm: 3.2,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};
const otherQuotation: QuotationSummary = { ...quotation, id: 102, professionalName: 'Otro Profesional' };
const thirdQuotation: QuotationSummary = { ...quotation, id: 103, professionalName: 'Tercer Profesional' };

const approved: AcceptAndPayResponse = {
  paymentId: 777,
  serviceRequestId: 2003,
  quotationId: 101,
  status: 'RETAINED',
  grossAmount: 15000,
  commissionAmount: 1500,
  netAmount: 13500,
  receiptNumber: 'AT-2026-000042',
  conversationId: 15,
  retainedAt: '2026-11-10T13:00:00Z',
};

function quotationsResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  const items = overrides.rawQuotations ?? [quotation, otherQuotation, thirdQuotation];
  return {
    status: 'success',
    quotations: items,
    rawQuotations: items,
    activeQuotationsCount: items.filter((q) => q.status === 'SENT').length,
    serviceRequest: {
      id: 2003,
      title: 'Instalación de aire acondicionado',
      description: 'Split 3000 frigorías',
      status: 'IN_QUOTATION',
      serviceLocation: 'CABA',
      createdAt: '2026-10-20T10:00:00Z',
    },
    error: null,
    reload: vi.fn(),
    sortBy: 'DATE_DESC',
    setSortBy: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
    ...overrides,
  };
}

function apiError(code: PaymentErrorCode, statusCode?: number, isNetworkError = false) {
  return new PaymentApiError(PAYMENT_ERROR_MESSAGES[code], code, statusCode, isNetworkError);
}

function ListStub() {
  const location = useLocation();
  const state = location.state as { hiredPayment?: AcceptAndPayResponse } | null;
  return (
    <div data-testid="list-stub">
      <span data-testid="list-location">{location.pathname + location.search}</span>
      <span data-testid="list-receipt">{state?.hiredPayment?.receiptNumber ?? ''}</span>
      <span data-testid="list-state">{JSON.stringify(state)}</span>
    </div>
  );
}

function renderPage(path = CHECKOUT_PATH) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/solicitudes/:id/presupuestos/:quotationId/pago" element={<ClientCheckoutPage />} />
          <Route path="/solicitudes/:id/presupuestos" element={<ListStub />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function setCardNumber(user: ReturnType<typeof userEvent.setup>, number: string) {
  const field = screen.getByLabelText('Número de tarjeta');
  await user.clear(field);
  await user.type(field, number);
}

async function fillValidCard(
  user: ReturnType<typeof userEvent.setup>,
  number: string = FAKE_NUMBER,
) {
  await user.type(screen.getByLabelText('Número de tarjeta'), number);
  await user.type(screen.getByLabelText('Vencimiento'), '1235');
  await user.type(screen.getByLabelText('Titular'), FAKE_NAME);
  await user.type(screen.getByLabelText('CVV'), FAKE_CVV);
}

const CARD_PAY = 'Pagar con tarjeta →';

describe('ClientCheckoutPage — página de pago (US 13)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 303,
        fullName: 'Cliente Prueba',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-789',
        authenticatedAt: Date.now(),
      }),
    );
    mockedUseClientQuotations.mockReturnValue(quotationsResult());
    mockedGetMy.mockResolvedValue({
      serviceAddressNormalized: 'Av. Siempre Viva 742, CABA',
      serviceLocationNotes: 'Timbre 3B',
      serviceLatitude: -34.6,
      serviceLongitude: -58.4,
    } as Awaited<ReturnType<typeof solicitudService.getMy>>);
    mockedSendMessage.mockResolvedValue({} as Awaited<ReturnType<typeof chatService.sendMessage>>);
    mockedGetWallet.mockResolvedValue({ balance: 100000, currency: 'ARS' });
    mockedTopUp.mockResolvedValue({ balance: 110000, currency: 'ARS' });
  });

  describe('estructura y resumen', () => {
    it('muestra el encabezado, el resumen con el monto del servidor', () => {
      renderPage();

      expect(screen.getByRole('heading', { level: 1, name: 'Contratar y pagar' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '← Volver' })).not.toBeInTheDocument();
      expect(screen.getByTestId('checkout-breadcrumb')).toHaveTextContent('Juan García › Pago');
      expect(screen.queryByText(/entorno de pruebas/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/de prueba|simulaci/i)).not.toBeInTheDocument();
      expect(screen.getByTestId('checkout-service')).toHaveTextContent('Instalación de aire acondicionado');
      expect(screen.getByTestId('checkout-professional')).toHaveTextContent('Juan García');
      expect(screen.getByTestId('checkout-amount')).toHaveTextContent('15.000,00');
      expect(screen.getByTestId('checkout-quotation-amount')).toHaveTextContent('45.000,00');
      expect(screen.getByTestId('checkout-total')).toHaveTextContent('15.000,00');
      expect(screen.getByText('Total a pagar ahora')).toBeInTheDocument();
    });

    it('muestra las cotizaciones restantes que pasarán a Rechazadas y el chat, sin hablar de retención de fondos', () => {
      renderPage();

      expect(screen.queryByTestId('checkout-retention-notice')).not.toBeInTheDocument();
      expect(screen.getByTestId('client-checkout-page')).not.toHaveTextContent(/retenid/i);
      const rejected = screen.getByTestId('checkout-rejected-notice');
      expect(rejected).toHaveTextContent('(2)');
      expect(rejected).toHaveTextContent('Rechazadas');
      expect(rejected).toHaveTextContent(/no es posible deshacer/i);
      expect(screen.getByTestId('checkout-chat-notice')).toHaveTextContent(/chat/i);
    });

    it('ofrece los dos medios como tarjetas seleccionables, con tarjeta elegida por defecto', () => {
      renderPage();

      const group = screen.getByRole('radiogroup', { name: 'Medio de pago' });
      const card = within(group).getByRole('radio', { name: /Tarjeta de crédito\/débito/ });
      const wallet = within(group).getByRole('radio', { name: /Billetera virtual/ });
      expect(card).toBeChecked();
      expect(wallet).not.toBeChecked();
    });

    it('con la tarjeta elegida muestra la tarjeta visual, el formulario sin chips de simulación', () => {
      renderPage();

      expect(screen.getByTestId('card-visual-number')).toBeInTheDocument();
      expect(screen.getByLabelText('Número de tarjeta')).toBeInTheDocument();
      expect(screen.queryByRole('radio', { name: /APRO|OTHE|FUND/ })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: CARD_PAY })).toBeInTheDocument();
    });

    it('no usa clases azules ni teal en la página', () => {
      renderPage();

      const page = screen.getByTestId('client-checkout-page');
      expect(page.innerHTML).not.toMatch(
        /(?:bg|text|border|ring|from|to|accent|outline|fill|stroke)-(?:blue|brand-blue|brand-cyan|cyan|teal|sky|indigo|navy)/,
      );
    });
  });

  describe('estados de la cotización', () => {
    it('mientras carga muestra un estado de carga y no el formulario', () => {
      mockedUseClientQuotations.mockReturnValue(
        quotationsResult({ status: 'loading', rawQuotations: [], quotations: [], serviceRequest: null }),
      );
      renderPage();

      expect(screen.getByRole('status', { name: 'Cargando cotización' })).toBeInTheDocument();
      expect(screen.queryByLabelText('Número de tarjeta')).not.toBeInTheDocument();
    });

    it('si falla la carga muestra el error con "Reintentar"', async () => {
      const reload = vi.fn();
      mockedUseClientQuotations.mockReturnValue(
        quotationsResult({
          status: 'error',
          rawQuotations: [],
          quotations: [],
          serviceRequest: null,
          error: { code: 'UNKNOWN', message: 'No pudimos cargar la cotización.' },
          reload,
        }),
      );
      renderPage();

      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar la cotización.');
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(reload).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['la cotización no existe', quotationsResult({ rawQuotations: [otherQuotation] })],
      [
        'la cotización ya no está enviada',
        quotationsResult({ rawQuotations: [{ ...quotation, status: 'REJECTED' }, otherQuotation] }),
      ],
      [
        'la solicitud ya está contratada',
        quotationsResult({
          serviceRequest: {
            id: 2003,
            title: 'Instalación',
            description: 'x',
            status: 'HIRED',
            serviceLocation: 'CABA',
            createdAt: '2026-10-20T10:00:00Z',
          },
        }),
      ],
    ])('si %s muestra el mensaje con "Volver y actualizar" y no el formulario', async (_caso, result) => {
      mockedUseClientQuotations.mockReturnValue(result);
      renderPage();

      expect(screen.getByTestId('checkout-unavailable')).toHaveTextContent(
        PAYMENT_ERROR_MESSAGES.QUOTATION_CONFLICT,
      );
      expect(screen.queryByLabelText('Número de tarjeta')).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Volver y actualizar' }));
      expect(screen.getByTestId('list-location')).toHaveTextContent(LIST_PATH);
    });

    it('con una ruta inválida no consulta cotizaciones y muestra el mensaje de no disponible', () => {
      renderPage('/solicitudes/abc/presupuestos/xyz/pago');

      expect(mockedUseClientQuotations).toHaveBeenCalledWith(null);
      expect(screen.getByTestId('checkout-unavailable')).toBeInTheDocument();
    });
  });

  describe('método tarjeta', () => {
    it('con una tarjeta aprobada envía solo medio e idempotencyKey UUID v4 y vuelve a la lista con el pago', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(1));
      const [requestId, quotationId, body] = mockedAcceptAndPay.mock.calls[0];
      expect(requestId).toBe(2003);
      expect(quotationId).toBe(101);
      expect(Object.keys(body).sort()).toEqual(['idempotencyKey', 'paymentMethodCode']);
      expect(body.paymentMethodCode).toBe('APRO');
      expect(body.idempotencyKey).toMatch(UUID_V4);

      expect(await screen.findByTestId('list-stub')).toBeInTheDocument();
      expect(screen.getByTestId('list-location')).toHaveTextContent(LIST_PATH);
      expect(screen.getByTestId('list-receipt')).toHaveTextContent('AT-2026-000042');
    });

    it.each([
      ['OTHE', DECLINED_NUMBER, 'PAYMENT_DECLINED_BY_ISSUER', 'Pago rechazado'],
      ['FUND', NO_FUNDS_NUMBER, 'PAYMENT_INSUFFICIENT_FUNDS', 'Fondos insuficientes'],
    ] as const)(
      'la tarjeta de prueba %s envía su código y ante el 402 muestra el error correcto',
      async (code, cardNumber, errorCode, title) => {
        const user = userEvent.setup();
        mockedAcceptAndPay.mockRejectedValueOnce(apiError(errorCode, 402));
        renderPage();

        await fillValidCard(user, cardNumber);
        await user.click(screen.getByRole('button', { name: CARD_PAY }));

        const dialog = await screen.findByRole('alertdialog', { name: title });
        expect(dialog).toHaveTextContent(PAYMENT_ERROR_MESSAGES[errorCode]);
        expect(mockedAcceptAndPay.mock.calls[0][2].paymentMethodCode).toBe(code);
        // La página queda abierta y la cotización disponible.
        expect(screen.queryByTestId('list-stub')).not.toBeInTheDocument();
      },
    );

    it('con errores de validación no llama al servicio y marca los campos', async () => {
      renderPage();

      await userEvent.click(screen.getByRole('button', { name: CARD_PAY }));

      expect(mockedAcceptAndPay).not.toHaveBeenCalled();
      expect(screen.getAllByText('Requerido')).toHaveLength(4);
    });

    it('bloquea el doble clic: un solo envío mientras el pago está en curso', async () => {
      const user = userEvent.setup();
      let resolvePayment: (value: AcceptAndPayResponse) => void = () => undefined;
      mockedAcceptAndPay.mockReturnValueOnce(
        new Promise<AcceptAndPayResponse>((resolve) => {
          resolvePayment = resolve;
        }),
      );
      renderPage();
      await fillValidCard(user);

      const button = screen.getByRole('button', { name: CARD_PAY });
      await user.dblClick(button);

      expect(await screen.findByRole('button', { name: /Procesando pago/ })).toBeDisabled();
      expect(mockedAcceptAndPay).toHaveBeenCalledTimes(1);
      resolvePayment(approved);
      await screen.findByTestId('list-stub');
    });

    it('al aprobarse el pago envía al profesional la dirección y el enlace de Google Maps por el chat abierto', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));

      await waitFor(() => expect(mockedSendMessage).toHaveBeenCalledTimes(1));
      const [conversationId, text] = mockedSendMessage.mock.calls[0];
      expect(conversationId).toBe(approved.conversationId);
      expect(text).toContain('Av. Siempre Viva 742, CABA');
      expect(text).toContain('Aclaraciones: Timbre 3B');
      expect(text).toContain('https://www.google.com/maps/search/?api=1&query=-34.6,-58.4');
    });

    it('si falla el envío del mensaje igual completa la contratación', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      mockedSendMessage.mockRejectedValueOnce(new Error('chat caído'));
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));

      await screen.findByTestId('list-stub');
    });

    it('tras un 402 permite pagar con otra tarjeta usando una clave nueva', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_INSUFFICIENT_FUNDS', 402));
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user, NO_FUNDS_NUMBER);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      await user.click(await screen.findByRole('button', { name: 'Cerrar' }));
      await setCardNumber(user, APPROVED_NUMBER);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(2));
      const first = mockedAcceptAndPay.mock.calls[0][2];
      const second = mockedAcceptAndPay.mock.calls[1][2];
      expect(second.paymentMethodCode).toBe('APRO');
      expect(second.idempotencyKey).toMatch(UUID_V4);
      expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
    });

    it('tras un 402 con la MISMA tarjeta también renueva la clave', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_DECLINED_BY_ISSUER', 402));
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user, DECLINED_NUMBER);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      await user.click(await screen.findByRole('button', { name: 'Cerrar' }));
      await user.click(screen.getByRole('button', { name: CARD_PAY }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(2));
      expect(mockedAcceptAndPay.mock.calls[1][2].idempotencyKey).not.toBe(
        mockedAcceptAndPay.mock.calls[0][2].idempotencyKey,
      );
    });

    it('tras un error de red el botón "Reintentar" reenvía con la MISMA clave de idempotencia', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('NETWORK_ERROR', undefined, true));
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      expect(await screen.findByRole('alertdialog', { name: 'Sin conexión' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Cerrar' }));
      await user.click(screen.getByRole('button', { name: 'Reintentar' }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(2));
      expect(mockedAcceptAndPay.mock.calls[1][2].idempotencyKey).toBe(
        mockedAcceptAndPay.mock.calls[0][2].idempotencyKey,
      );
      await screen.findByTestId('list-stub');
    });

    it('ante un 409 PAYMENT_IN_PROGRESS informa y permite reintentar con la misma clave', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_IN_PROGRESS', 409));
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      expect(await screen.findByRole('alertdialog', { name: 'Pago en curso' })).toHaveTextContent(
        PAYMENT_ERROR_MESSAGES.PAYMENT_IN_PROGRESS,
      );
      await user.click(screen.getByRole('button', { name: 'Cerrar' }));
      await user.click(screen.getByRole('button', { name: 'Reintentar' }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(2));
      expect(mockedAcceptAndPay.mock.calls[1][2].idempotencyKey).toBe(
        mockedAcceptAndPay.mock.calls[0][2].idempotencyKey,
      );
    });

    it('ante QUOTATION_CONFLICT muestra el modal y el aviso con "Volver y actualizar", y bloquea el pago', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('QUOTATION_CONFLICT', 409));
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));

      const dialog = await screen.findByRole('alertdialog');
      await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));

      const notice = screen.getByTestId('checkout-conflict');
      expect(notice).toHaveTextContent(PAYMENT_ERROR_MESSAGES.QUOTATION_CONFLICT);
      expect(screen.getByRole('button', { name: CARD_PAY })).toBeDisabled();

      await user.click(within(notice).getByRole('button', { name: 'Volver y actualizar' }));
      expect(screen.getByTestId('list-location')).toHaveTextContent(LIST_PATH);
    });

    it('el modal de error se cierra con Escape', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_DECLINED_BY_ISSUER', 402));
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      await screen.findByRole('alertdialog');
      await user.keyboard('{Escape}');

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
  });

  describe('billetera virtual', () => {
    it('elegir la billetera muestra el saldo recibido del backend y las opciones de recarga', async () => {
      renderPage();

      await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));

      expect(screen.getByRole('heading', { name: 'Checkout de billetera virtual' })).toBeInTheDocument();
      expect(screen.getByTestId('wallet-customer-name')).toHaveTextContent('Cliente Prueba');
      expect(screen.getByText('cliente@altoque.com')).toBeInTheDocument();
      expect(screen.getByTestId('wallet-balance')).toHaveTextContent('100.000,00');
      expect(screen.getByTestId('wallet-pay-now')).toHaveTextContent('15.000,00');
      expect(screen.queryByLabelText('Número de tarjeta')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: '+ $5.000' })).toBeInTheDocument();
      // El detalle del pago sigue visible, con el modo activo y la ubicación de la billetera.
      expect(screen.getByTestId('checkout-amount')).toBeInTheDocument();
      expect(screen.getByTestId('checkout-wallet-mode')).toHaveTextContent('Modo activo: Saldo de billetera');
      expect(screen.getByTestId('checkout-breadcrumb')).toHaveTextContent('Juan García › Billetera virtual');
    });

    it('deshabilita pagar sin saldo suficiente y habilita tras usar el balance de la recarga', async () => {
      mockedGetWallet.mockResolvedValueOnce({ balance: 1000, currency: 'ARS' });
      mockedTopUp.mockResolvedValueOnce({ balance: 50000, currency: 'ARS' });
      renderPage();

      await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      expect(screen.getByRole('button', { name: 'Pagar con billetera virtual' })).toBeDisabled();
      expect(screen.getByRole('alert')).toHaveTextContent(/No te alcanza el saldo/);

      await userEvent.click(screen.getByRole('button', { name: '+ $5.000' }));
      await waitFor(() => expect(screen.getByTestId('wallet-balance')).toHaveTextContent('50.000,00'));
      expect(screen.getByRole('button', { name: 'Pagar con billetera virtual' })).toBeEnabled();
      expect(mockedTopUp).toHaveBeenCalledWith(5000);
    });

    it('reintenta la carga de saldo y mantiene pagar deshabilitado hasta que responde', async () => {
      mockedGetWallet
        .mockRejectedValueOnce(new PaymentApiError('Falló la carga', 'SERVER_ERROR', 500))
        .mockResolvedValueOnce({ balance: 100000, currency: 'ARS' });
      renderPage();
      await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Falló la carga');
      expect(screen.getByRole('button', { name: 'Pagar con billetera virtual' })).toBeDisabled();
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
      await waitFor(() => expect(screen.getByTestId('wallet-balance')).toHaveTextContent('100.000,00'));
    });

    it('"Pagar con billetera virtual" envía WALLET con idempotencyKey y vuelve a la lista', async () => {
      mockedAcceptAndPay.mockResolvedValueOnce({ ...approved });
      renderPage();

      await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Pagar con billetera virtual' }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(1));
      const [, , body] = mockedAcceptAndPay.mock.calls[0];
      expect(Object.keys(body).sort()).toEqual(['idempotencyKey', 'paymentMethodCode']);
      expect(body.paymentMethodCode).toBe('WALLET');
      expect(body.idempotencyKey).toMatch(UUID_V4);
      expect(await screen.findByTestId('list-receipt')).toHaveTextContent('AT-2026-000042');
    });

    it('con la billetera elegida el selector sigue visible y permite volver a la tarjeta', async () => {
      renderPage();

      await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      expect(screen.getByRole('radiogroup', { name: 'Medio de pago' })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: /Billetera virtual/ })).toBeChecked();
      expect(
        screen.queryByRole('button', { name: /Volver a los medios de pago/ }),
      ).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('radio', { name: /Tarjeta de crédito\/débito/ }));

      expect(screen.getByLabelText('Número de tarjeta')).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: /Tarjeta de crédito\/débito/ })).toBeChecked();
      expect(mockedAcceptAndPay).not.toHaveBeenCalled();
    });

    it('tras un error de red con la billetera, "Reintentar" reutiliza la misma clave', async () => {
      const user = userEvent.setup();
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('NETWORK_ERROR', undefined, true));
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await user.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      await user.click(screen.getByRole('button', { name: 'Pagar con billetera virtual' }));
      await user.click(await screen.findByRole('button', { name: 'Cerrar' }));
      await user.click(screen.getByRole('button', { name: 'Reintentar' }));

      await waitFor(() => expect(mockedAcceptAndPay).toHaveBeenCalledTimes(2));
      expect(mockedAcceptAndPay.mock.calls[1][2].idempotencyKey).toBe(
        mockedAcceptAndPay.mock.calls[0][2].idempotencyKey,
      );
    });

    it('muestra el 402 si el saldo dejó de alcanzar en el servidor y actualiza el saldo', async () => {
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_INSUFFICIENT_FUNDS', 402));
      mockedGetWallet.mockResolvedValueOnce({ balance: 100000, currency: 'ARS' })
        .mockResolvedValueOnce({ balance: 50000, currency: 'ARS' });
      renderPage();

      await userEvent.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Pagar con billetera virtual' }));
      expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
      expect(mockedAcceptAndPay.mock.calls[0][2].paymentMethodCode).toBe('WALLET');
      expect(await screen.findByTestId('wallet-balance')).toHaveTextContent('50.000,00');
    });
  });

  describe('seguridad de los datos de tarjeta', () => {
    it('la llamada al backend no contiene ningún dato de tarjeta y nada se guarda ni viaja en la URL', async () => {
      const user = userEvent.setup();
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      mockedAcceptAndPay.mockResolvedValueOnce(approved);
      renderPage();

      await fillValidCard(user);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      await screen.findByTestId('list-stub');

      const serializedCalls = JSON.stringify(mockedAcceptAndPay.mock.calls);
      for (const secret of [FAKE_NUMBER, FAKE_NAME, '12/35', '1235', `"${FAKE_CVV}"`]) {
        expect(serializedCalls).not.toContain(secret);
      }

      // Ni en el estado de navegación ni en la URL.
      const navigationSnapshot =
        screen.getByTestId('list-location').textContent + screen.getByTestId('list-state').textContent;
      for (const secret of [FAKE_NUMBER, FAKE_NAME, FAKE_CVV]) {
        expect(navigationSnapshot).not.toContain(secret);
      }

      // Ni localStorage ni sessionStorage.
      for (const call of setItem.mock.calls) {
        for (const secret of [FAKE_NUMBER, FAKE_NAME, FAKE_CVV]) {
          expect(String(call[1])).not.toContain(secret);
        }
      }
      expect(sessionStorage.length).toBe(0);
      expect(JSON.stringify({ ...localStorage })).not.toContain(FAKE_NUMBER);
      setItem.mockRestore();
    });

    it('no registra datos de tarjeta en la consola', async () => {
      const user = userEvent.setup();
      const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
        vi.spyOn(console, method).mockImplementation(() => undefined),
      );
      mockedAcceptAndPay.mockRejectedValueOnce(apiError('PAYMENT_INSUFFICIENT_FUNDS', 402));
      renderPage();

      await fillValidCard(user, NO_FUNDS_NUMBER);
      await user.click(screen.getByRole('button', { name: CARD_PAY }));
      await screen.findByRole('alertdialog');

      for (const spy of spies) {
        for (const call of spy.mock.calls) {
          const text = JSON.stringify(call);
          for (const secret of [NO_FUNDS_NUMBER, FAKE_NAME, FAKE_CVV]) {
            expect(text).not.toContain(secret);
          }
        }
      }
      spies.forEach((spy) => spy.mockRestore());
    });

    it('al pasar a la billetera y volver, lo escrito se descarta', async () => {
      const user = userEvent.setup();
      renderPage();

      await user.type(screen.getByLabelText('Número de tarjeta'), FAKE_NUMBER);
      await user.click(screen.getByRole('radio', { name: /Billetera virtual/ }));
      await user.click(screen.getByRole('radio', { name: /Tarjeta de crédito\/débito/ }));

      expect(screen.getByLabelText('Número de tarjeta')).toHaveValue('');
    });
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { paymentService } from '../services/paymentService';
import {
  PaymentApiError,
  type ClientPaymentSummary,
  type PagedClientPaymentsResponse,
} from '../types/payment';
import { triggerBrowserDownload } from '../utils/downloadBlob';
import { ClientPaymentsPage } from './ClientPaymentsPage';

vi.mock('../services/paymentService', () => ({
  paymentService: { listClientPayments: vi.fn(), downloadReceiptPdf: vi.fn() },
}));
vi.mock('../utils/downloadBlob', () => ({
  triggerBrowserDownload: vi.fn(),
}));

const mockedList = vi.mocked(paymentService.listClientPayments);
const mockedDownload = vi.mocked(paymentService.downloadReceiptPdf);
const mockedTrigger = vi.mocked(triggerBrowserDownload);

function payment(overrides: Partial<ClientPaymentSummary> = {}): ClientPaymentSummary {
  return {
    id: 101,
    serviceRequestId: 45,
    serviceRequestTitle: 'Instalación de luminarias LED',
    professionalId: 3,
    professionalName: 'Carlos Electricista',
    grossAmount: 15000,
    status: 'RETAINED',
    receiptNumber: 'AT-2026-000001',
    retainedAt: '2026-11-08T13:00:00Z',
    ...overrides,
  };
}

function pageOf(content: readonly ClientPaymentSummary[], page = 0, totalPages = 1): PagedClientPaymentsResponse {
  return { content, page, size: 10, totalElements: content.length, totalPages };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/mis-pagos']}>
      <AuthProvider>
        <ClientPaymentsPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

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

describe('ClientPaymentsPage (US 13)', () => {
  it('el título ocupa todo el ancho y los pagos van en el ancho de listado (1200px), centrados', async () => {
    mockedList.mockResolvedValueOnce(pageOf([payment()]));
    renderPage();

    const title = await screen.findByRole('heading', { name: 'Mis pagos' });
    const list = await screen.findByRole('list');

    expect(title.closest('.max-w-\\[1200px\\]')).toBeNull();
    expect(list.closest('.max-w-\\[1200px\\]')).not.toBeNull();
    expect(list.closest('.max-w-\\[1200px\\]')).toHaveClass('mx-auto');
  });

  it('muestra el estado de carga con esqueleto accesible', () => {
    mockedList.mockReturnValue(new Promise(() => undefined));
    renderPage();

    expect(screen.getByRole('heading', { name: 'Mis pagos' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando tus pagos' })).toBeInTheDocument();
  });

  it('lista los pagos con comprobante, servicio, profesional, monto es-AR, estado y fecha en Buenos Aires', async () => {
    mockedList.mockResolvedValueOnce(
      pageOf([
        payment(),
        payment({
          id: 102,
          receiptNumber: 'AT-2026-000002',
          serviceRequestTitle: 'Pintura',
          grossAmount: 12500.5,
          status: 'PENDING_RELEASE',
          retainedAt: '2026-11-09T02:30:00Z',
        }),
      ]),
    );
    renderPage();

    const first = await screen.findByTestId('payment-item-101');
    expect(within(first).getByTestId('payment-receipt-number')).toHaveTextContent('AT-2026-000001');
    expect(within(first).getByText('Instalación de luminarias LED')).toBeInTheDocument();
    expect(first).toHaveTextContent('Carlos Electricista');
    expect(within(first).getByTestId('payment-amount')).toHaveTextContent('$ 15.000,00');
    expect(within(first).getByTestId('payment-status-badge')).toHaveTextContent('Pagado');
    expect(first).toHaveTextContent('08/11/2026 10:00');

    const second = screen.getByTestId('payment-item-102');
    expect(within(second).getByTestId('payment-amount')).toHaveTextContent('$ 12.500,50');
    expect(within(second).getByTestId('payment-status-badge')).toHaveTextContent('Pagado');
    expect(second).toHaveTextContent('08/11/2026 23:30');
    expect(mockedList).toHaveBeenCalledWith({ page: 0, size: 10 });
  });

  it('enlaza a la solicitud y al detalle del pago', async () => {
    mockedList.mockResolvedValueOnce(pageOf([payment()]));
    renderPage();

    const item = await screen.findByTestId('payment-item-101');

    expect(within(item).getByRole('link', { name: 'Instalación de luminarias LED' })).toHaveAttribute('href', '/solicitudes/45');
    expect(within(item).getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/mis-pagos/101');
  });

  it('muestra el estado vacío con enlaces para seguir', async () => {
    mockedList.mockResolvedValueOnce(pageOf([]));
    renderPage();

    const empty = await screen.findByTestId('payments-empty');

    expect(empty).toHaveTextContent('Todavía no realizaste pagos');
    expect(within(empty).getByRole('link', { name: 'Ver mis solicitudes' })).toHaveAttribute('href', '/solicitudes');
    expect(within(empty).getByRole('link', { name: 'Buscar profesionales' })).toHaveAttribute('href', '/buscar');
    expect(screen.queryByRole('navigation', { name: 'Paginación de pagos' })).not.toBeInTheDocument();
  });

  it('muestra el error con "Reintentar", que vuelve a cargar', async () => {
    mockedList
      .mockRejectedValueOnce(new PaymentApiError('No pudimos conectar con el servidor.', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(pageOf([payment()]));
    renderPage();

    expect(await screen.findByTestId('payments-error')).toHaveTextContent('No pudimos conectar con el servidor.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByTestId('payment-item-101')).toBeInTheDocument();
    expect(screen.queryByTestId('payments-error')).not.toBeInTheDocument();
  });

  it('pagina con anterior y siguiente', async () => {
    mockedList
      .mockResolvedValueOnce(pageOf([payment()], 0, 2))
      .mockResolvedValueOnce(pageOf([payment({ id: 201, receiptNumber: 'AT-2026-000011' })], 1, 2));
    renderPage();
    await screen.findByTestId('payment-item-101');

    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));

    expect(await screen.findByTestId('payment-item-201')).toBeInTheDocument();
    expect(mockedList).toHaveBeenLastCalledWith({ page: 1, size: 10 });
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  });

  it('descarga el comprobante PDF autenticado con su nombre y muestra el progreso', async () => {
    let resolveDownload: (value: { blob: Blob; filename: string }) => void = () => undefined;
    mockedList.mockResolvedValueOnce(pageOf([payment()]));
    mockedDownload.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDownload = resolve;
      }),
    );
    renderPage();
    await screen.findByTestId('payment-item-101');

    await userEvent.click(screen.getByRole('button', { name: 'Descargar comprobante AT-2026-000001' }));
    expect(await screen.findByText('Descargando comprobante...')).toBeInTheDocument();
    expect(mockedDownload).toHaveBeenCalledWith(101, 'comprobante-AT-2026-000001.pdf');

    const file = { blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }), filename: 'comprobante-AT-2026-000001.pdf' };
    resolveDownload(file);

    await waitFor(() => expect(mockedTrigger).toHaveBeenCalledWith(file.blob, file.filename));
    expect(screen.queryByText('Descargando comprobante...')).not.toBeInTheDocument();
  });

  it('muestra un error accesible si falla la descarga y reestablece el botón', async () => {
    mockedList.mockResolvedValueOnce(pageOf([payment()]));
    mockedDownload.mockRejectedValueOnce(new PaymentApiError('No pudimos conectar con el servidor.', 'NETWORK_ERROR', undefined, true));
    renderPage();
    await screen.findByTestId('payment-item-101');

    await userEvent.click(screen.getByRole('button', { name: 'Descargar comprobante AT-2026-000001' }));

    expect(await screen.findByTestId('receipt-download-error')).toHaveTextContent('No pudimos descargar el comprobante');
    expect(mockedTrigger).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Descargar comprobante AT-2026-000001' })).toBeEnabled();
  });

  it('no usa azul de marca en la pantalla del cliente', async () => {
    mockedList.mockResolvedValueOnce(pageOf([payment()]));
    renderPage();

    const item = await screen.findByTestId('payment-item-101');

    expect(item.outerHTML).not.toMatch(/brand-blue/);
  });
});

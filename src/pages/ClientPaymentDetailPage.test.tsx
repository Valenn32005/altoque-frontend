import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { paymentService } from '../services/paymentService';
import { PaymentApiError, type ClientPaymentDetail } from '../types/payment';
import { triggerBrowserDownload } from '../utils/downloadBlob';
import { ClientPaymentDetailPage } from './ClientPaymentDetailPage';

vi.mock('../services/paymentService', () => ({
  paymentService: { getClientPaymentDetail: vi.fn(), downloadReceiptPdf: vi.fn() },
}));
vi.mock('../utils/downloadBlob', () => ({
  triggerBrowserDownload: vi.fn(),
}));

const mockedDetail = vi.mocked(paymentService.getClientPaymentDetail);
const mockedDownload = vi.mocked(paymentService.downloadReceiptPdf);
const mockedTrigger = vi.mocked(triggerBrowserDownload);

function detail(overrides: Partial<ClientPaymentDetail> = {}): ClientPaymentDetail {
  return {
    id: 101,
    serviceRequestId: 45,
    serviceRequestTitle: 'Instalación de luminarias LED',
    quotationId: 12,
    professionalId: 3,
    professionalName: 'Carlos Electricista',
    grossAmount: 15000,
    commissionAmount: 1500,
    netAmount: 13500,
    status: 'RETAINED',
    paymentMethodCode: 'APRO',
    receiptNumber: 'AT-2026-000001',
    hasOpenDispute: false,
    retainedAt: '2026-11-08T13:00:00Z',
    serviceCompletedAt: null,
    releaseDueAt: null,
    creditedAt: null,
    ...overrides,
  };
}

function renderPage(path = '/mis-pagos/101') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/mis-pagos/:id" element={<ClientPaymentDetailPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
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

describe('ClientPaymentDetailPage (US 13)', () => {
  it('muestra el estado de carga', () => {
    mockedDetail.mockReturnValue(new Promise(() => undefined));
    renderPage();

    expect(screen.getByRole('status', { name: 'Cargando el pago' })).toBeInTheDocument();
  });

  it('muestra el resumen tipo recibo con SOLO el monto pagado (sin comisión ni neto)', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    renderPage();

    expect(await screen.findByTestId('payment-receipt-number')).toHaveTextContent('AT-2026-000001');
    expect(screen.getByTestId('payment-gross-amount')).toHaveTextContent('$ 15.000,00');
    expect(screen.getByTestId('payment-method')).toHaveTextContent('Tarjeta aprobada');
    expect(screen.getByText('Carlos Electricista')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Instalación de luminarias LED' })).toHaveAttribute('href', '/solicitudes/45');
    expect(screen.getByTestId('payment-status-badge')).toHaveTextContent('Pagado');
    expect(mockedDetail).toHaveBeenCalledWith(101);

    expect(document.body.textContent).not.toMatch(/comisi[oó]n/i);
    expect(document.body.textContent).not.toContain('1.500,00');
    expect(document.body.textContent).not.toContain('13.500,00');
  });

  it('el contenido del pago va en el ancho de lectura, centrado, y la flecha de volver queda a todo el ancho', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    renderPage();

    const receipt = await screen.findByTestId('payment-receipt-number');
    // Enlace de la página (no el de la barra lateral): el único con el texto exacto "Mis pagos" dentro de <main>.
    const back = within(screen.getByTestId('dashboard-scroll-area')).getByRole('link', { name: 'Mis pagos' });

    expect(receipt.closest('.max-w-4xl')).not.toBeNull();
    expect(receipt.closest('.max-w-4xl')).toHaveClass('mx-auto');
    expect(back.closest('.max-w-4xl')).toBeNull();
  });

  it('no muestra el ciclo del pago al cliente', async () => {
    mockedDetail.mockResolvedValueOnce(
      detail({
        status: 'CREDITED',
        serviceCompletedAt: '2026-11-09T13:00:00Z',
        releaseDueAt: '2026-11-11T13:00:00Z',
        creditedAt: '2026-11-11T13:15:00Z',
      }),
    );
    renderPage();

    expect(await screen.findByTestId('payment-receipt-number')).toBeInTheDocument();
    expect(screen.queryByTestId('payment-timeline')).not.toBeInTheDocument();
    expect(screen.queryByText('Ciclo del pago')).not.toBeInTheDocument();
    expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
  });

  it('en PENDING_RELEASE no muestra la ventana de revisión ni ningún plazo de liberación', async () => {
    const dueAt = new Date(Date.now() + 36 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString();
    mockedDetail.mockResolvedValueOnce(
      detail({ status: 'PENDING_RELEASE', serviceCompletedAt: '2026-11-09T13:00:00Z', releaseDueAt: dueAt }),
    );
    renderPage();

    expect(await screen.findByTestId('payment-receipt-number')).toBeInTheDocument();
    expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/retenid|liberaci|ventana de revisi/i);
  });

  it('con hasOpenDispute muestra "En reclamo" y no cambia el estado del pago', async () => {
    mockedDetail.mockResolvedValueOnce(
      detail({
        status: 'PENDING_RELEASE',
        hasOpenDispute: true,
        serviceCompletedAt: '2026-11-09T13:00:00Z',
        releaseDueAt: '2026-11-11T13:00:00Z',
      }),
    );
    renderPage();

    expect(await screen.findByTestId('dispute-banner')).toHaveTextContent('En reclamo');
    expect(screen.getByTestId('payment-status-badge')).toHaveTextContent('Pagado');
  });

  it('un pago ajeno o inexistente muestra "Pago no encontrado" sin revelar nada más', async () => {
    mockedDetail.mockRejectedValueOnce(new PaymentApiError('No encontramos el recurso solicitado.', 'RESOURCE_NOT_FOUND', 404));
    renderPage('/mis-pagos/999');

    const notFound = await screen.findByTestId('payment-not-found');

    expect(notFound).toHaveTextContent('Pago no encontrado');
    expect(screen.getByRole('link', { name: 'Volver a mis pagos' })).toHaveAttribute('href', '/mis-pagos');
    expect(screen.queryByTestId('payment-receipt-number')).not.toBeInTheDocument();
  });

  it('un id inválido en la URL muestra "no encontrado" sin llamar a la API', async () => {
    renderPage('/mis-pagos/abc');

    expect(await screen.findByTestId('payment-not-found')).toBeInTheDocument();
    expect(mockedDetail).not.toHaveBeenCalled();
  });

  it('un error de red muestra el mensaje con "Reintentar"', async () => {
    mockedDetail
      .mockRejectedValueOnce(new PaymentApiError('No pudimos conectar con el servidor.', 'NETWORK_ERROR', undefined, true))
      .mockResolvedValueOnce(detail());
    renderPage();

    expect(await screen.findByTestId('payment-error')).toHaveTextContent('No pudimos conectar con el servidor.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByTestId('payment-receipt-number')).toBeInTheDocument();
  });

  it('descarga el comprobante PDF autenticado y muestra el progreso', async () => {
    let resolveDownload: (value: { blob: Blob; filename: string }) => void = () => undefined;
    mockedDetail.mockResolvedValueOnce(detail());
    mockedDownload.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDownload = resolve;
      }),
    );
    renderPage();
    await screen.findByTestId('payment-receipt-number');

    await userEvent.click(screen.getByRole('button', { name: 'Descargar comprobante PDF' }));
    expect(await screen.findByText('Descargando comprobante...')).toBeInTheDocument();
    expect(mockedDownload).toHaveBeenCalledWith(101, 'comprobante-AT-2026-000001.pdf');

    const file = { blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }), filename: 'comprobante-AT-2026-000001.pdf' };
    resolveDownload(file);

    await waitFor(() => expect(mockedTrigger).toHaveBeenCalledWith(file.blob, file.filename));
  });

  it('si falla la descarga muestra un error accesible y reestablece el botón', async () => {
    mockedDetail.mockResolvedValueOnce(detail());
    mockedDownload.mockRejectedValueOnce(new PaymentApiError('Ocurrió un error en el servidor.', 'SERVER_ERROR', 500));
    renderPage();
    await screen.findByTestId('payment-receipt-number');

    await userEvent.click(screen.getByRole('button', { name: 'Descargar comprobante PDF' }));

    expect(await screen.findByTestId('receipt-download-error')).toHaveTextContent('Ocurrió un error en el servidor.');
    expect(screen.getByRole('button', { name: 'Descargar comprobante PDF' })).toBeEnabled();
    expect(mockedTrigger).not.toHaveBeenCalled();
  });

  it('no usa azul de marca en la pantalla del cliente', async () => {
    mockedDetail.mockResolvedValueOnce(detail({ status: 'PENDING_RELEASE', releaseDueAt: '2026-11-30T13:00:00Z' }));
    renderPage();
    await screen.findByTestId('payment-receipt-number');

    expect(document.querySelector('[aria-label="Resumen del pago"]')?.outerHTML).not.toMatch(/brand-blue/);
    expect(document.querySelector('[aria-label="Línea de tiempo del pago"]')).toBeNull();
  });
});

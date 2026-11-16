import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientSolicitudDetailPage } from './ClientSolicitudDetailPage';
import { solicitudService } from '../services/solicitudService';
import { quotationService } from '../services/quotationService';
import { paymentService } from '../services/paymentService';
import type { ClientPaymentDetail } from '../types/payment';
import type { ServiceRequest } from '../types/solicitud';
import type { QuotationSummary } from '../types/quotation';

vi.mock('../services/solicitudService');
vi.mock('../services/quotationService');
vi.mock('../services/paymentService');
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 501,
      fullName: 'Lucía Fernández',
      email: 'lucia@ejemplo.com',
      role: 'CLIENT',
      profilePhotoUrl: 'https://cdn.altoque.com/lucia.jpg',
    },
    isAuthenticated: true,
  }),
}));

const mockHiredRequest: ServiceRequest = {
  id: 12,
  title: 'Instalación de aire acondicionado split',
  description:
    'Instalación de un equipo split de 3.000 frigorías en el living. Incluye montaje de las unidades, conexión y prueba de funcionamiento.',
  tradeCode: 'REF',
  tradeName: 'Refrigeración',
  serviceLocation: 'Palermo, CABA',
  availability: null,
  status: 'HIRED',
  photos: [],
  createdAt: '2026-11-09T10:00:00Z',
  cancelReason: null,
  cancelledAt: null,
  confirmationCode: '739124',
  confirmedAt: null,
  claimInitiated: false,
  claimInitiatedAt: null,
};

const mockAcceptedQuotation: QuotationSummary = {
  id: 101,
  professionalId: 'prof-1',
  professionalName: 'Martín Sosa',
  professionalImageUrl: null,
  amount: 185000,
  estimatedMinutes: 2880,
  note: null,
  distanceKm: null,
  status: 'ACCEPTED',
  createdAt: '2026-11-09T10:00:00Z',
  conversationId: 42,
};

function renderComponent(initialRoute = '/solicitudes/12') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <Routes>
        <Route path="/solicitudes/:id" element={<ClientSolicitudDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ClientSolicitudDetailPage (US 12 Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('US1: renderiza la vista en dos columnas con el código de 6 dígitos, cotización y estado Pendiente', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockHiredRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);

    renderComponent();

    expect(screen.getByText(/cargando detalle/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Detalle de la solicitud' })).toBeInTheDocument();
    });

    // Columna izquierda
    expect(screen.getByText('Refrigeración')).toBeInTheDocument();
    expect(screen.getByText('Instalación de aire acondicionado split')).toBeInTheDocument();
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
    expect(screen.getByText(/Instalación de un equipo split de 3\.000 frigorías/)).toBeInTheDocument();
    expect(screen.getByText(/Lucía Fernández \(vos\)/)).toBeInTheDocument();
    expect(
      document.querySelector('img[src="https://cdn.altoque.com/lucia.jpg"]'),
    ).not.toBeNull();

    // Cotización aceptada
    expect(screen.getByText('Cotización aceptada')).toBeInTheDocument();
    expect(screen.getByText(/\$185\.000/)).toBeInTheDocument();
    expect(screen.getByText('2 días')).toBeInTheDocument();
    expect(screen.getByText('Martín Sosa')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /abrir chat/i })).toBeInTheDocument();

    // Columna derecha: Código de confirmación
    expect(screen.getByText('Estado del trabajo')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Código de confirmación')).toBeInTheDocument();
    expect(screen.getByText('Solo vos podés verlo')).toBeInTheDocument();
    expect(screen.getByTestId('confirmation-code-display')).toHaveTextContent('739124');
    expect(screen.getByText('¿No estás conforme?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /iniciar reclamo/i })).toBeInTheDocument();
  });

  it('US 37: muestra la insignia Urgente y la disponibilidad inmediata en el detalle', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce({
      ...mockHiredRequest,
      isUrgent: true,
    });
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);

    renderComponent();

    expect(await screen.findByTestId('solicitud-urgent-badge')).toHaveTextContent('Urgente');
    expect(screen.getByTestId('urgent-availability')).toHaveTextContent('Lo antes posible');
  });

  it('US 37: no muestra la insignia en una solicitud convencional', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockHiredRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);

    renderComponent();

    await screen.findByRole('heading', { name: 'Detalle de la solicitud' });
    await screen.findByText('Instalación de aire acondicionado split');
    expect(screen.queryByTestId('solicitud-urgent-badge')).not.toBeInTheDocument();
  });

  it('oculta el panel de confirmación cuando la solicitud no está contratada ni realizada', async () => {
    const openRequest: ServiceRequest = {
      ...mockHiredRequest,
      status: 'OPEN',
      confirmationCode: null,
    };

    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(openRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Detalle de la solicitud' })).toBeInTheDocument();
    });

    expect(screen.queryByText('Estado del trabajo')).not.toBeInTheDocument();
    expect(screen.queryByText('Código de confirmación')).not.toBeInTheDocument();
    expect(screen.queryByTestId('confirmation-code-display')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /iniciar reclamo/i })).not.toBeInTheDocument();
  });

  it('US2: abre el diálogo modal de reclamo, permite enviar la disconformidad y ejecuta la mutación', async () => {
    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockHiredRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);
    vi.mocked(solicitudService.initiateClaim).mockResolvedValueOnce({
      requestId: 12,
      claimInitiated: true,
      message: 'Tu reclamo fue enviado.',
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Detalle de la solicitud' })).toBeInTheDocument();
    });

    // Clic en "Iniciar reclamo"
    const openClaimBtn = await screen.findByRole('button', { name: /iniciar reclamo/i });
    await userEvent.click(openClaimBtn);

    // Modal abierto
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Iniciar reclamo' })).toBeInTheDocument();
    expect(screen.getByText(/Contanos qué pasó con el trabajo de/)).toBeInTheDocument();

    // Escribir motivo
    const textarea = screen.getByLabelText(/descripción del problema/i);
    await userEvent.type(textarea, 'El equipo pierde agua en el living.');

    // Enviar reclamo
    const submitBtn = screen.getByRole('button', { name: /enviar reclamo/i });
    await userEvent.click(submitBtn);

    expect(solicitudService.initiateClaim).toHaveBeenCalledWith(12, 'El equipo pierde agua en el living.');

    // El modal se cierra y la solicitud pasa a estado en disputa
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(screen.getByText('Tu reclamo fue enviado')).toBeInTheDocument();
    expect(screen.getByText('En disputa')).toBeInTheDocument();
    expect(screen.getByText('Confirmación no disponible')).toBeInTheDocument();
  });

  it('US3: muestra el estado en disputa, oculta el código numérico y exhibe la tarjeta de reclamo', async () => {
    const disputeRequest: ServiceRequest = {
      ...mockHiredRequest,
      claimInitiated: true,
      claimInitiatedAt: '2026-11-09T10:30:00Z',
      claimReason: 'Falla técnica',
    };

    vi.mocked(solicitudService.getMy).mockResolvedValueOnce(disputeRequest);
    vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);

    renderComponent();

    // El encabezado se ve mientras carga: se espera al contenido con datos.
    expect(await screen.findByText('Tu reclamo fue enviado')).toBeInTheDocument();
    expect(screen.getByText(/La solicitud está En disputa/)).toBeInTheDocument();

    // Estado del trabajo
    expect(screen.getByText('En disputa')).toBeInTheDocument();
    expect(screen.getByText('Confirmación no disponible')).toBeInTheDocument();
    expect(screen.getByText('Código de confirmación no disponible')).toBeInTheDocument();
    expect(screen.queryByTestId('confirmation-code-display')).not.toBeInTheDocument();

    // Tarjeta "Tu reclamo"
    expect(screen.getByText('Tu reclamo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ver reclamo/i })).toBeInTheDocument();
  });

  describe('US 13: pago y reclamo', () => {
    const paymentDetail: ClientPaymentDetail = {
      id: 101,
      serviceRequestId: 12,
      serviceRequestTitle: 'Instalación de aire acondicionado split',
      quotationId: 101,
      professionalId: 3,
      professionalName: 'Martín Sosa',
      grossAmount: 185000,
      commissionAmount: 18500,
      netAmount: 166500,
      status: 'PENDING_RELEASE',
      paymentMethodCode: 'APRO',
      receiptNumber: 'AT-2026-000001',
      hasOpenDispute: false,
      retainedAt: '2026-11-08T13:00:00Z',
      serviceCompletedAt: '2026-11-09T13:00:00Z',
      releaseDueAt: new Date(Date.now() + 30 * 60 * 60 * 1000).toISOString(),
      creditedAt: null,
    };

    it('COMPLETED con paymentId pasa el id al panel, pide el pago y muestra el reclamo "Próximamente"', async () => {
      vi.mocked(solicitudService.getMy).mockResolvedValueOnce({
        ...mockHiredRequest,
        status: 'COMPLETED',
        paymentId: 101,
      });
      vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);
      vi.mocked(paymentService.getClientPaymentDetail).mockResolvedValueOnce(paymentDetail);

      renderComponent();

      expect(await screen.findByTestId('payment-status-badge')).toHaveTextContent('Pagado');
      expect(screen.queryByTestId('release-window-remaining')).not.toBeInTheDocument();
      expect(paymentService.getClientPaymentDetail).toHaveBeenCalledWith(101);
      expect(screen.getByRole('button', { name: /iniciar reclamo/i })).toBeDisabled();
      expect(screen.getByTestId('claim-coming-soon')).toBeInTheDocument();
    });

    it('sin paymentId (solicitud anterior a la US 13) opera como siempre y no consulta pagos', async () => {
      vi.mocked(solicitudService.getMy).mockResolvedValueOnce({ ...mockHiredRequest, paymentId: null });
      vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);

      renderComponent();

      expect(await screen.findByTestId('confirmation-code-display')).toHaveTextContent('739124');
      expect(screen.queryByTestId('solicitud-payment-card')).not.toBeInTheDocument();
      expect(paymentService.getClientPaymentDetail).not.toHaveBeenCalled();
    });

    it('una solicitud CLOSED no muestra el panel de confirmación pero sí el pago acreditado y su cotización aceptada', async () => {
      vi.mocked(solicitudService.getMy).mockResolvedValueOnce({
        ...mockHiredRequest,
        status: 'CLOSED',
        paymentId: 101,
      });
      vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);
      vi.mocked(paymentService.getClientPaymentDetail).mockResolvedValueOnce({
        ...paymentDetail,
        status: 'CREDITED',
        creditedAt: '2026-11-11T13:15:00Z',
      });

      renderComponent();

      expect(await screen.findByTestId('payment-status-badge')).toHaveTextContent('Pagado');
      expect(screen.queryByTestId('confirmation-code-display')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /iniciar reclamo/i })).not.toBeInTheDocument();
      expect(screen.queryByTestId('release-window-notice')).not.toBeInTheDocument();
      expect(quotationService.listForRequest).toHaveBeenCalledWith(12);
    });
    it('muestra el trigger del asistente cuando la solicitud está abierta y tiene cotizaciones vigentes', async () => {
      vi.mocked(solicitudService.getMy).mockResolvedValueOnce({
        ...mockHiredRequest,
        status: 'OPEN',
      });
      vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([
        { ...mockAcceptedQuotation, status: 'SENT', conversationId: null },
      ]);

      renderComponent();

      const triggerBtn = await screen.findByRole('button', {
        name: /Abrir asistente de cotizaciones/i,
      });
      expect(triggerBtn).toBeInTheDocument();

      await userEvent.click(triggerBtn);

      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Asistente de cotizaciones')).toBeInTheDocument();
    });

    it('oculta el trigger del asistente cuando la solicitud ya está contratada o no tiene cotizaciones vigentes', async () => {
      vi.mocked(solicitudService.getMy).mockResolvedValueOnce(mockHiredRequest);
      vi.mocked(quotationService.listForRequest).mockResolvedValueOnce([mockAcceptedQuotation]);

      renderComponent();

      expect(await screen.findByTestId('confirmation-code-display')).toHaveTextContent('739124');
      expect(
        screen.queryByRole('button', { name: /Abrir asistente de cotizaciones/i }),
      ).not.toBeInTheDocument();
    });
  });
});


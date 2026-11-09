import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientSolicitudDetailPage } from './ClientSolicitudDetailPage';
import { solicitudService } from '../services/solicitudService';
import { quotationService } from '../services/quotationService';
import type { ServiceRequest } from '../types/solicitud';
import type { QuotationSummary } from '../types/quotation';

vi.mock('../services/solicitudService');
vi.mock('../services/quotationService');
vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 501,
      fullName: 'Lucía Fernández',
      email: 'lucia@ejemplo.com',
      role: 'CLIENT',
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
    const openClaimBtn = screen.getByRole('button', { name: /iniciar reclamo/i });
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

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Detalle de la solicitud' })).toBeInTheDocument();
    });

    // Banner
    expect(screen.getByText('Tu reclamo fue enviado')).toBeInTheDocument();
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
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ClientInitiateClaimPage } from './ClientInitiateClaimPage';
import { disputeService } from '../services/disputeService';
import { solicitudService } from '../services/solicitudService';
import { quotationService } from '../services/quotationService';

vi.mock('../services/disputeService', () => ({
  disputeService: {
    checkEligibility: vi.fn(),
    createDispute: vi.fn(),
    getDisputeDetail: vi.fn(),
  },
}));

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    getMy: vi.fn(),
  },
}));

vi.mock('../services/quotationService', () => ({
  quotationService: {
    listForRequest: vi.fn(),
  },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 501, fullName: 'Lucía Fernández', email: 'lucia@ejemplo.com', role: 'CLIENT', profilePhotoUrl: null },
    isAuthenticated: true,
  }),
}));

describe('ClientInitiateClaimPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(solicitudService.getMy).mockResolvedValue({
      id: 2048,
      title: 'Reparación de pérdida en cocina',
      description: 'Reemplazo de flexible',
      categoryName: 'Plomería',
      status: 'COMPLETED',
      address: 'Av. Cabildo 2450, Belgrano',
      createdAt: '2026-11-12T10:30:00Z',
    } as never);

    vi.mocked(quotationService.listForRequest).mockResolvedValue([
      {
        id: 1,
        professionalName: 'Nicolás Herrera',
        amount: 45000,
        status: 'ACCEPTED',
      } as never,
    ]);
  });

  it('renders claim page with reason options and photo uploader', async () => {
    render(
      <MemoryRouter initialEntries={['/solicitudes/2048/reclamo']}>
        <Routes>
          <Route path="/solicitudes/:id/reclamo" element={<ClientInitiateClaimPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Iniciar un reclamo')).toBeInTheDocument();
    expect(screen.getByText(/1\. Motivo del reclamo/)).toBeInTheDocument();
    expect(screen.getByText(/2\. Fotos del problema/)).toBeInTheDocument();
    expect(screen.getByText('Tu pago está protegido')).toBeInTheDocument();
  });

  it('shows error banners when trying to submit without reason or photos', async () => {
    render(
      <MemoryRouter initialEntries={['/solicitudes/2048/reclamo']}>
        <Routes>
          <Route path="/solicitudes/:id/reclamo" element={<ClientInitiateClaimPage />} />
        </Routes>
      </MemoryRouter>
    );

    const submitBtn = await screen.findByTestId('submit-dispute-btn');
    fireEvent.click(submitBtn);

    expect(await screen.findByTestId('dispute-general-error')).toHaveTextContent(
      'No pudimos iniciar el reclamo'
    );
    expect(screen.getByText('Seleccioná un motivo.')).toBeInTheDocument();
    expect(
      screen.getByText('0 fotos válidas. Se requiere al menos 1.')
    ).toBeInTheDocument();
  });

  it('allows selecting a reason and submitting valid photos', async () => {
    vi.mocked(disputeService.createDispute).mockResolvedValue({
      id: 87,
      serviceRequestId: 2048,
      status: 'OPEN',
    } as never);

    render(
      <MemoryRouter initialEntries={['/solicitudes/2048/reclamo']}>
        <Routes>
          <Route path="/solicitudes/:id/reclamo" element={<ClientInitiateClaimPage />} />
          <Route path="/solicitudes/:id/reclamos/:disputeId" element={<div>Tu reclamo está en marcha</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Seleccionar motivo
    const reasonOption = await screen.findByTestId('dispute-reason-option-POOR_QUALITY');
    fireEvent.click(reasonOption);

    // Cargar foto válida
    const file = new File(['valid-image-content'], 'perdida.jpg', { type: 'image/jpeg' });
    const input = document.getElementById('dispute-file-input') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText('1 de 10 fotos adjuntas')).toBeInTheDocument();

    // Enviar reclamo
    const submitBtn = screen.getByTestId('submit-dispute-btn');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(disputeService.createDispute).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: 2048,
          reason: 'POOR_QUALITY',
        })
      );
    });

    expect(await screen.findByText('Tu reclamo está en marcha')).toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ClientDisputeDetailPage } from './ClientDisputeDetailPage';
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

describe('ClientDisputeDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(solicitudService.getMy).mockResolvedValue({
      id: 2048,
      title: 'Reparación de pérdida en cocina',
      description: 'Reemplazo de flexible',
      categoryName: 'Plomería',
      status: 'IN_DISPUTE',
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

    vi.mocked(disputeService.getDisputeDetail).mockResolvedValue({
      id: 87,
      serviceRequestId: 2048,
      clientUserId: 1,
      clientName: 'Valentina Acosta',
      professionalId: 2,
      professionalName: 'Nicolás Herrera',
      reason: 'POOR_QUALITY',
      description: 'El problema continúa',
      status: 'OPEN',
      serviceStatus: 'IN_DISPUTE',
      paymentStatus: 'PENDING_RELEASE',
      photos: [
        { id: 1, fileName: 'perdida.jpg', fileUrl: '', contentType: 'image/jpeg', fileSizeBytes: 1000, createdAt: '' },
        { id: 2, fileName: 'conexion.png', fileUrl: '', contentType: 'image/png', fileSizeBytes: 1000, createdAt: '' },
      ],
      createdAt: '2026-11-13T09:41:00Z',
      updatedAt: '2026-11-13T09:41:00Z',
    });
  });

  it('renders confirmation page with dispute details and next steps', async () => {
    render(
      <MemoryRouter initialEntries={['/solicitudes/2048/reclamos/87']}>
        <Routes>
          <Route path="/solicitudes/:id/reclamos/:disputeId" element={<ClientDisputeDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Tu reclamo está en marcha')).toBeInTheDocument();
    expect(screen.getByText('En disputa')).toBeInTheDocument();
    expect(screen.getByText('Reclamo #REC-0087 · Servicio #SRV-2048')).toBeInTheDocument();
    expect(screen.getByText('Motivo: El problema continúa')).toBeInTheDocument();
    expect(screen.getByText('Se adjuntaron 2 fotos como evidencia.')).toBeInTheDocument();
    expect(screen.getAllByText('Pendiente de Liberación').length).toBeGreaterThan(0);
    expect(screen.getByText('Qué sigue')).toBeInTheDocument();
    expect(screen.getByText('El profesional tiene hasta 72 h para responder.')).toBeInTheDocument();
    expect(screen.getByText('Volver al servicio')).toBeInTheDocument();
  });
});

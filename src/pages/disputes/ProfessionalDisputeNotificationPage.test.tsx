import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProfessionalDisputeNotificationPage } from './ProfessionalDisputeNotificationPage';
import { disputeService } from '../../services/disputeService';
import type { ProfessionalDisputeDetail } from '../../types/dispute';

vi.mock('../../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../services/disputeService', () => ({
  disputeService: {
    getProfessionalDispute: vi.fn(),
  },
}));

describe('ProfessionalDisputeNotificationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockDispute: ProfessionalDisputeDetail = {
    id: 87,
    serviceRequestId: 2048,
    serviceTitle: 'Reparación de pérdida en cocina',
    clientName: 'Valentina Acosta',
    clientReasonLabel: 'El problema continúa',
    clientDescription: 'El problema continúa. La conexión vuelve a perder agua debajo de la pileta.',
    clientPhotos: [
      {
        id: 1,
        fileUrl: 'http://test.com/photo1.jpg',
        fileName: 'perdida.jpg',
        contentType: 'image/jpeg',
        fileSizeBytes: 1500000,
        createdAt: '2026-11-13T09:41:00Z',
      },
    ],
    retainedAmount: 45000,
    status: 'OPEN',
    createdAt: '2026-11-13T09:41:00Z',
    deadlineAt: '2026-11-16T09:41:00Z',
    isExpired: false,
    professionalResponse: null,
  };

  it('renders loading state initially', () => {
    vi.mocked(disputeService.getProfessionalDispute).mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId" element={<ProfessionalDisputeNotificationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Cargando detalles de la disputa/i)).toBeInTheDocument();
  });

  it('renders dispute notification and detail correctly when loaded', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId" element={<ProfessionalDisputeNotificationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Tenés una nueva disputa')).toBeInTheDocument();
    expect(screen.getByText('Valentina Acosta inició un reclamo')).toBeInTheDocument();
    expect(
      screen.getByText('“El problema continúa. La conexión vuelve a perder agua debajo de la pileta.”')
    ).toBeInTheDocument();
    expect(screen.getByText('Reparación de pérdida en cocina')).toBeInTheDocument();
    expect(screen.getByText('1 foto adjunta al reclamo')).toBeInTheDocument();
    expect(screen.getByText('Responder disputa')).toBeInTheDocument();
  });

  it('redirige a la confirmación cuando la disputa ya fue respondida', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce({
      ...mockDispute,
      status: 'UNDER_MEDIATION',
      professionalResponse: {
        descargo: 'Reemplacé el flexible.',
        photos: [],
        chatLog: null,
        submittedAt: '2026-11-13T09:42:00Z',
        submittedOnTime: true,
      },
    });

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId" element={<ProfessionalDisputeNotificationPage />} />
          <Route
            path="/profesional/disputas/:disputeId/confirmacion"
            element={<p>Confirmación de descargo</p>}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Confirmación de descargo')).toBeInTheDocument();
  });
});

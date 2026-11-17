import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProfessionalDisputeSubmittedPage } from './ProfessionalDisputeSubmittedPage';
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

describe('ProfessionalDisputeSubmittedPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockDisputeSubmitted: ProfessionalDisputeDetail = {
    id: 87,
    serviceRequestId: 2048,
    serviceTitle: 'Reparación de pérdida en cocina',
    clientName: 'Valentina Acosta',
    clientReasonLabel: 'El problema continúa',
    clientDescription: 'El problema continúa.',
    clientPhotos: [],
    retainedAmount: 45000,
    status: 'UNDER_MEDIATION',
    createdAt: '2026-11-13T09:41:00Z',
    deadlineAt: '2026-11-16T09:41:00Z',
    isExpired: false,
    professionalResponse: {
      descargo: 'Reemplacé el flexible y sellé la conexión. No había pérdidas.',
      photos: [
        {
          id: 1,
          fileUrl: 'http://test.com/antes.jpg',
          fileName: 'antes_conexion.jpg',
          contentType: 'image/jpeg',
          fileSizeBytes: 1600000,
          label: 'Foto previa',
          createdAt: '2026-11-13T09:42:00Z',
        },
      ],
      chatLog: '12/11 · 11:15 · Nicolás: Probamos la conexión.',
      submittedAt: '2026-11-13T09:42:00Z',
      submittedOnTime: true,
    },
  };

  it('renders confirmation view with submitted summary and on-time status', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDisputeSubmitted);

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87/confirmacion']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId/confirmacion" element={<ProfessionalDisputeSubmittedPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Descargo enviado')).toBeInTheDocument();
    expect(screen.getByText('Recibimos tus evidencias')).toBeInTheDocument();
    expect(screen.getByText(/Reemplacé el flexible y sellé la conexión/i)).toBeInTheDocument();
    expect(screen.getByText('antes_conexion.jpg')).toBeInTheDocument();
    expect(screen.getByText(/12\/11 · 11:15 · Nicolás: Probamos la conexión/i)).toBeInTheDocument();
    expect(screen.getByText('Enviado a tiempo')).toBeInTheDocument();
    expect(screen.getByText('En revisión por el mediador')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ir a mis trabajos/i })).toBeInTheDocument();
  });
});

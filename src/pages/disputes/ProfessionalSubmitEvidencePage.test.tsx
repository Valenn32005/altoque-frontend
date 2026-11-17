import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProfessionalSubmitEvidencePage } from './ProfessionalSubmitEvidencePage';
import { disputeService } from '../../services/disputeService';
import type { ProfessionalDisputeDetail } from '../../types/dispute';

vi.mock('../../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../services/disputeService', () => ({
  disputeService: {
    getProfessionalDispute: vi.fn(),
    submitDisputeEvidence: vi.fn(),
  },
}));

describe('ProfessionalSubmitEvidencePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockDispute: ProfessionalDisputeDetail = {
    id: 87,
    serviceRequestId: 2048,
    serviceTitle: 'Reparación de pérdida en cocina',
    clientName: 'Valentina Acosta',
    clientReasonLabel: 'El problema continúa',
    clientDescription: 'El problema continúa.',
    clientPhotos: [],
    retainedAmount: 45000,
    status: 'OPEN',
    createdAt: '2026-11-13T09:41:00Z',
    deadlineAt: '2099-01-01T00:00:00Z',
    isExpired: false,
    professionalResponse: null,
  };

  it('renders form fields when dispute is active', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87/responder']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId/responder" element={<ProfessionalSubmitEvidencePage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { level: 1, name: /Presentar evidencias/ })).toBeInTheDocument();
    expect(screen.getByText('1. Tu descargo *')).toBeInTheDocument();
    expect(screen.getByText('2. Fotos previas y posteriores *')).toBeInTheDocument();
    expect(screen.getByText('3. Registros de chat')).toBeInTheDocument();
  });

  it('shows error banner when submitting with no photos', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87/responder']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId/responder" element={<ProfessionalSubmitEvidencePage />} />
        </Routes>
      </MemoryRouter>
    );

    const submitBtn = await screen.findByRole('button', { name: /Enviar evidencias/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Revisá tus evidencias/i)).toBeInTheDocument();
    expect(screen.getByText(/0 fotos válidas. Adjuntá al menos una foto./i)).toBeInTheDocument();
    expect(disputeService.submitDisputeEvidence).not.toHaveBeenCalled();
  });

  it('renders expired view when dispute has expired (US 4)', async () => {
    const expiredDispute = { ...mockDispute, isExpired: true, status: 'ADMIN_REVIEW' as const };
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(expiredDispute);

    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87/responder']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId/responder" element={<ProfessionalSubmitEvidencePage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('El plazo de respuesta terminó')).toBeInTheDocument();
    expect(screen.getByText('El envío está inhabilitado')).toBeInTheDocument();
    expect(screen.getByText('En revisión automática / administrador')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enviar evidencias/i })).toBeDisabled();
  });

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={['/profesional/disputas/87/responder']}>
        <Routes>
          <Route path="/profesional/disputas/:disputeId/responder" element={<ProfessionalSubmitEvidencePage />} />
        </Routes>
      </MemoryRouter>
    );

  const photoInput = (): HTMLInputElement =>
    document.querySelector('input[type="file"][accept=".jpg,.jpeg,.png"]') as HTMLInputElement;

  it('un descargo vacío o de solo espacios no se envía y muestra el motivo', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);
    renderPage();

    fireEvent.change(await screen.findByPlaceholderText(/Escribí tu versión/i), { target: { value: '    ' } });
    fireEvent.change(photoInput(), {
      target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar evidencias/i }));

    expect(await screen.findByText(/El descargo es obligatorio/i)).toBeInTheDocument();
    expect(disputeService.submitDisputeEvidence).not.toHaveBeenCalled();
  });

  it('si el envío falla conserva el formulario con lo escrito y muestra el error', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);
    vi.mocked(disputeService.submitDisputeEvidence).mockRejectedValueOnce(new Error('Error de red'));
    renderPage();

    fireEvent.change(await screen.findByPlaceholderText(/Escribí tu versión/i), {
      target: { value: 'Mi versión' },
    });
    fireEvent.change(photoInput(), {
      target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar evidencias/i }));

    expect(await screen.findByText('Error de red')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Escribí tu versión/i)).toHaveValue('Mi versión');
    expect(screen.queryByText(/No se pudo cargar la disputa/i)).not.toBeInTheDocument();
  });

  it('rechaza fotos vacías o repetidas y avisa cuando se pasa del máximo', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);
    renderPage();
    await screen.findByPlaceholderText(/Escribí tu versión/i);

    const photo = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
    fireEvent.change(photoInput(), {
      target: { files: [photo, new File([''], 'vacia.jpg', { type: 'image/jpeg' })] },
    });
    expect(await screen.findByText(/El archivo está vacío/i)).toBeInTheDocument();

    fireEvent.change(photoInput(), { target: { files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] } });
    expect(await screen.findByText(/Esta foto ya está adjunta/i)).toBeInTheDocument();

    const many = Array.from({ length: 12 }, (_, i) => new File([`${i}`], `f${i}.jpg`, { type: 'image/jpeg' }));
    fireEvent.change(photoInput(), { target: { files: many } });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/el máximo es 10/i));
  });

  it('rechaza un archivo de chat que no es .txt', async () => {
    vi.mocked(disputeService.getProfessionalDispute).mockResolvedValueOnce(mockDispute);
    renderPage();
    await screen.findByPlaceholderText(/Escribí tu versión/i);

    const chatInput = document.querySelector('input[type="file"][accept=".txt"]') as HTMLInputElement;
    fireEvent.change(chatInput, { target: { files: [new File(['hola'], 'chat.pdf', { type: 'application/pdf' })] } });

    expect(await screen.findByText(/formato \.txt/i)).toBeInTheDocument();
    expect(screen.queryByTestId('chat-file-attached')).not.toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminReportDetailPage } from './AdminReportDetailPage';
import { adminService, AdminApiError } from '../../services/adminService';
import { useAuth } from '../../hooks/useAuth';
import type { AdminReportDetail } from '../../types/admin';

vi.mock('../../services/adminService', () => ({
  adminService: {
    getReport: vi.fn(),
    getEvidenceBlob: vi.fn(),
    updateReportStatus: vi.fn(),
    applySanction: vi.fn(),
    revokeSanction: vi.fn(),
  },
  AdminApiError: class extends Error {
    readonly code: string;
    readonly status?: number;
    constructor(message: string, code: string, status?: number) {
      super(message);
      this.name = 'AdminApiError';
      this.code = code;
      this.status = status;
    }
  },
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('AdminReportDetailPage', () => {
  const mockReport: AdminReportDetail = {
    id: 105,
    createdAt: '2026-11-03T15:00:00Z',
    status: 'PENDIENTE',
    reasons: ['FRAUDE', 'COMPORTAMIENTO_INADECUADO'],
    description: 'El usuario solicitó pagos por fuera\nde la plataforma.',
    reporter: {
      id: 11,
      fullName: 'Denunciante Uno',
      email: 'denunciante@test.com',
    },
    reportedUser: {
      id: 22,
      fullName: 'Profesional Dos',
      email: 'profdos@test.com',
      role: 'PROFESSIONAL',
      professionalPublicId: 'uuid-prof-dos',
    },
    activeSanction: null,
    evidences: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 99,
        fullName: 'Admin Moderador',
        email: 'moderador@altoque.com',
        role: 'ADMIN',
        profilePhotoUrl: null,
        token: 'token-admin',
        authenticatedAt: Date.now(),
      },
      isAuthenticated: true,
      isInitializing: false,
      isAuthenticating: false,
      pendingRoleSelection: null,
      login: vi.fn(),
      loginWithGoogle: vi.fn(),
      selectRole: vi.fn(),
      switchRole: vi.fn(),
      establishSession: vi.fn(),
      updateSessionUser: vi.fn(),
      logout: vi.fn(),
    });

    vi.mocked(adminService.getReport).mockResolvedValue(mockReport);
  });

  const renderPage = (reportId = '105') => {
    return render(
      <MemoryRouter initialEntries={[`/admin/reportes/${reportId}`]}>
        <Routes>
          <Route path="/admin/reportes/:id" element={<AdminReportDetailPage />} />
          <Route path="/admin" element={<div>Panel Principal</div>} />
        </Routes>
      </MemoryRouter>,
    );
  };

  it('renderiza la vista completa del reporte con datos, enlaces y estado', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Reporte #105' })).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Denunciante Uno')).toBeInTheDocument();
    expect(screen.getByText('Profesional Dos')).toBeInTheDocument();
    expect(screen.getByText('Fraude')).toBeInTheDocument();
    expect(screen.getByText('Comportamiento inadecuado')).toBeInTheDocument();
    expect(
      screen.getByText((content) =>
        content.includes('El usuario solicitó pagos por fuera'),
      ),
    ).toBeInTheDocument();

    // Enlace público con target="_blank"
    const publicLink = screen.getByRole('link', { name: /Ver ficha profesional/i });
    expect(publicLink).toHaveAttribute('href', '/profesionales/uuid-prof-dos');
    expect(publicLink).toHaveAttribute('target', '_blank');
    expect(publicLink).toHaveAttribute('rel', 'noopener noreferrer');

    // Botón de aplicar sanción
    expect(screen.getByRole('button', { name: 'Aplicar sanción' })).toBeInTheDocument();
  });

  it('actualiza el estado a revisado tras presionar el botón correspondiente', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.updateReportStatus).mockResolvedValueOnce({
      id: 105,
      status: 'REVISADO',
      updatedAt: '2026-11-03T16:00:00Z',
    });

    renderPage();

    await screen.findByRole('heading', { name: 'Reporte #105' });

    const markBtn = screen.getByRole('button', { name: /Marcar como revisado/i });
    await user.click(markBtn);

    expect(adminService.updateReportStatus).toHaveBeenCalledWith(105, 'REVISADO');
    expect(
      await screen.findByText('El reporte fue marcado como revisado exitosamente.'),
    ).toBeInTheDocument();
  });

  it('abre el modal de sanción y muestra feedback de éxito al completarlo', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.applySanction).mockResolvedValueOnce({
      id: 50,
      userId: 22,
      adminId: 99,
      originReportId: 105,
      sanctionType: 'RESTRICCION',
      reason: 'Violación de políticas de pago',
      endsAt: '2026-12-03T00:00:00Z',
      createdAt: '2026-11-03T15:30:00Z',
      revokedAt: null,
    });

    renderPage();

    await screen.findByRole('heading', { name: 'Reporte #105' });

    const sanctionBtn = screen.getByRole('button', { name: 'Aplicar sanción' });
    await user.click(sanctionBtn);

    // Modal abierto
    expect(
      screen.getByRole('heading', { name: 'Aplicar sanción a Profesional Dos' }),
    ).toBeInTheDocument();

    const reasonInput = screen.getByLabelText(/Motivo de la sanción/i);
    await user.type(reasonInput, 'Violación de políticas de pago');

    await user.click(screen.getByRole('button', { name: 'Aplicar restricción' }));

    expect(adminService.applySanction).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText('La sanción fue aplicada exitosamente al usuario.'),
    ).toBeInTheDocument();
  });

  it('muestra la sanción activa y cambia el botón a "Aplicar otra sanción"', async () => {
    const reportWithSanction: AdminReportDetail = {
      ...mockReport,
      activeSanction: {
        id: 77,
        sanctionType: 'BAN',
        endsAt: null,
      },
    };
    vi.mocked(adminService.getReport).mockResolvedValueOnce(reportWithSanction);

    renderPage();

    await screen.findByRole('heading', { name: 'Reporte #105' });

    expect(screen.getByText('Baneo permanente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aplicar otra sanción' })).toBeInTheDocument();
  });

  it('muestra vista de error accesible ante un 404', async () => {
    const error404 = new AdminApiError('No encontrado', 'NOT_FOUND', 404);
    vi.mocked(adminService.getReport).mockRejectedValueOnce(error404);

    renderPage('999');

    expect(await screen.findByText('Reporte no encontrado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApplySanctionModal } from './ApplySanctionModal';
import { adminService, AdminApiError } from '../../services/adminService';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../services/adminService', () => ({
  adminService: {
    applySanction: vi.fn(),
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

describe('ApplySanctionModal', () => {
  const mockLogout = vi.fn();
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 99,
        fullName: 'Super Admin',
        email: 'admin@altoque.com',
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
      logout: mockLogout,
    });
  });

  it('no se renderiza cuando isOpen es false', () => {
    const { container } = render(
      <ApplySanctionModal
        isOpen={false}
        onClose={mockOnClose}
        userId={45}
        userName="Carlos López"
        onSuccess={mockOnSuccess}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('valida campos de RESTRICCION, muestra vista previa aproximada y despacha payload con duraciones', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.applySanction).mockResolvedValueOnce({
      id: 1,
      userId: 45,
      adminId: 99,
      originReportId: 10,
      sanctionType: 'RESTRICCION',
      reason: 'Incumplimiento reiterado de presupuestos',
      endsAt: '2026-12-03T12:00:00Z',
      createdAt: '2026-11-03T12:00:00Z',
      revokedAt: null,
    });

    render(
      <ApplySanctionModal
        isOpen={true}
        onClose={mockOnClose}
        userId={45}
        userName="Carlos López"
        originReportId={10}
        onSuccess={mockOnSuccess}
      />,
    );

    expect(screen.getByText(/Aplicar sanción a Carlos López/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /Aplicar restricción/i });
    expect(submitBtn).toBeDisabled();

    // Vista previa aproximada visible con los valores por defecto (1 mes)
    expect(screen.getByText(/Restringida hasta aproximadamente/i)).toBeInTheDocument();

    // Completar motivo
    const reasonInput = screen.getByLabelText(/Motivo de la sanción/i);
    await user.type(reasonInput, 'Incumplimiento reiterado de presupuestos');

    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);

    expect(adminService.applySanction).toHaveBeenCalledWith(45, {
      sanctionType: 'RESTRICCION',
      reason: 'Incumplimiento reiterado de presupuestos',
      originReportId: 10,
      durationYears: 0,
      durationMonths: 1,
      durationDays: 0,
    });

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalledTimes(1);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('valida BAN permanente requiriendo confirmación explícita y despacha payload sin campos de duración', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.applySanction).mockResolvedValueOnce({
      id: 2,
      userId: 45,
      adminId: 99,
      originReportId: 10,
      sanctionType: 'BAN',
      reason: 'Fraude comprobado con transferencias externas',
      endsAt: null,
      createdAt: '2026-11-03T12:00:00Z',
      revokedAt: null,
    });

    render(
      <ApplySanctionModal
        isOpen={true}
        onClose={mockOnClose}
        userId={45}
        userName="Carlos López"
        originReportId={10}
        onSuccess={mockOnSuccess}
      />,
    );

    // Seleccionar BAN
    await user.click(screen.getByRole('button', { name: /Baneo permanente/i }));

    const submitBtn = screen.getByRole('button', { name: /Aplicar baneo permanente/i });
    expect(submitBtn).toBeDisabled();

    // Completar motivo
    const reasonInput = screen.getByLabelText(/Motivo de la sanción/i);
    await user.type(reasonInput, 'Fraude comprobado con transferencias externas');

    // Todavía deshabilitado por falta del checkbox
    expect(submitBtn).toBeDisabled();

    const confirmCheckbox = screen.getByRole('checkbox', {
      name: /Confirmo que quiero suspender esta cuenta de forma permanente/i,
    });
    await user.click(confirmCheckbox);

    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);

    expect(adminService.applySanction).toHaveBeenCalledWith(45, {
      sanctionType: 'BAN',
      reason: 'Fraude comprobado con transferencias externas',
      originReportId: 10,
    });

    await waitFor(() => {
      expect(mockOnSuccess).toHaveBeenCalledTimes(1);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('muestra error del backend en español y cierra sesión ante un 401', async () => {
    const user = userEvent.setup();
    const error401 = new AdminApiError('Sesión expirada', 'UNAUTHORIZED', 401);
    vi.mocked(adminService.applySanction).mockRejectedValueOnce(error401);

    render(
      <ApplySanctionModal
        isOpen={true}
        onClose={mockOnClose}
        userId={45}
        userName="Carlos López"
        onSuccess={mockOnSuccess}
      />,
    );

    await user.type(screen.getByLabelText(/Motivo de la sanción/i), 'Motivo de prueba');
    await user.click(screen.getByRole('button', { name: /Aplicar restricción/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.'),
      ).toBeInTheDocument();
    });

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});

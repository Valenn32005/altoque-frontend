import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveSanctionCard } from './ActiveSanctionCard';
import { adminService } from '../../services/adminService';
import type { ActiveSanction } from '../../types/admin';

vi.mock('../../services/adminService', () => ({
  adminService: {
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

describe('ActiveSanctionCard', () => {
  const mockOnRevokeSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no se renderiza si no hay sanción activa', () => {
    const { container } = render(
      <ActiveSanctionCard sanction={null} onRevokeSuccess={mockOnRevokeSuccess} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('muestra datos de un baneo permanente', () => {
    const sanction: ActiveSanction = {
      id: 5,
      sanctionType: 'BAN',
      endsAt: null,
    };

    render(
      <ActiveSanctionCard sanction={sanction} onRevokeSuccess={mockOnRevokeSuccess} />,
    );

    expect(screen.getByText('Baneo permanente')).toBeInTheDocument();
    expect(
      screen.getByText(/La cuenta se encuentra inhabilitada de forma definitiva/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Levantar sanción/i })).toBeInTheDocument();
  });

  it('muestra datos de una restricción temporal con fecha formateada', () => {
    const sanction: ActiveSanction = {
      id: 7,
      sanctionType: 'RESTRICCION',
      endsAt: '2026-12-15T18:00:00Z',
    };

    render(
      <ActiveSanctionCard sanction={sanction} onRevokeSuccess={mockOnRevokeSuccess} />,
    );

    expect(screen.getByText('Restricción temporal')).toBeInTheDocument();
    expect(screen.getByText(/Restricción vigente hasta el/i)).toBeInTheDocument();
    expect(screen.getByText(/15/)).toBeInTheDocument();
    expect(screen.getByText(/12/)).toBeInTheDocument();
  });

  it('solicita confirmación y ejecuta adminService.revokeSanction al confirmar', async () => {
    const user = userEvent.setup();
    const sanction: ActiveSanction = {
      id: 9,
      sanctionType: 'BAN',
      endsAt: null,
    };

    vi.mocked(adminService.revokeSanction).mockResolvedValueOnce({
      id: 9,
      userId: 55,
      sanctionType: 'BAN',
      revokedAt: '2026-11-03T18:00:00Z',
      revokedBy: 99,
    });

    render(
      <ActiveSanctionCard
        sanction={sanction}
        onRevokeSuccess={mockOnRevokeSuccess}
        userName="Roberto Gómez"
      />,
    );

    await user.click(screen.getByRole('button', { name: /Levantar sanción/i }));

    expect(
      screen.getByText('¿Confirmás que querés levantar la sanción a Roberto Gómez?'),
    ).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: /Confirmar/i });
    await user.click(confirmBtn);

    expect(adminService.revokeSanction).toHaveBeenCalledWith(9);

    await waitFor(() => {
      expect(mockOnRevokeSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('muestra mensaje de error si falla la revocación', async () => {
    const user = userEvent.setup();
    const sanction: ActiveSanction = {
      id: 11,
      sanctionType: 'BAN',
      endsAt: null,
    };

    vi.mocked(adminService.revokeSanction).mockRejectedValueOnce(
      new Error('No fue posible levantar la sanción'),
    );

    render(
      <ActiveSanctionCard sanction={sanction} onRevokeSuccess={mockOnRevokeSuccess} />,
    );

    await user.click(screen.getByRole('button', { name: /Levantar sanción/i }));
    await user.click(screen.getByRole('button', { name: /Confirmar/i }));

    await waitFor(() => {
      expect(
        screen.getByText('No fue posible levantar la sanción'),
      ).toBeInTheDocument();
    });

    expect(mockOnRevokeSuccess).not.toHaveBeenCalled();
  });
});

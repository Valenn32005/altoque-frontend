import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDisputesPage } from './AdminDisputesPage';
import { adminService } from '../../services/adminService';

vi.mock('../../services/adminService', () => ({
  adminService: { getDisputes: vi.fn() },
}));
vi.mock('../../components/admin/AdminLayout', () => ({
  AdminLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const dispute = {
  id: 3,
  serviceRequestId: 2020,
  serviceTitle: 'Cambio de cerradura',
  clientName: 'Ana Cliente',
  professionalName: 'Pedro Pro',
  reason: 'POOR_QUALITY',
  status: 'RESPONDED' as const,
  professionalResponded: true,
  retainedAmount: 45000,
  resolution: null,
  createdAt: '2026-11-17T12:00:00Z',
  resolvedAt: null,
};

describe('AdminDisputesPage', () => {
  beforeEach(() => {
    vi.mocked(adminService.getDisputes).mockResolvedValue({
      content: [dispute],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });
  });

  it('lista los reclamos con sus partes y un enlace a la revisión', async () => {
    render(
      <MemoryRouter>
        <AdminDisputesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Cambio de cerradura')).toBeInTheDocument();
    expect(screen.getByText('Cliente: Ana Cliente')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Revisar' })).toHaveAttribute('href', '/admin/disputas/3');
  });

  it('distingue al profesional con plan Max', async () => {
    vi.mocked(adminService.getDisputes).mockResolvedValue({
      content: [{ ...dispute, professionalPlanBadge: 'MAX' as const }],
      page: 0, size: 10, totalElements: 1, totalPages: 1,
    });
    render(
      <MemoryRouter>
        <AdminDisputesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('pro-badge')).toHaveAttribute('aria-label', 'Profesional MAX');
  });

  it('filtra por estado consultando al backend', async () => {
    render(
      <MemoryRouter>
        <AdminDisputesPage />
      </MemoryRouter>,
    );
    await screen.findByText('Cambio de cerradura');

    await userEvent.click(screen.getByRole('button', { name: 'En mediación' }));

    expect(adminService.getDisputes).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'IN_MEDIATION' }),
    );
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from './AdminDashboardPage';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../services/adminService', () => ({
  adminService: {
    getSummary: vi.fn(),
    getReports: vi.fn(),
    getTransactedVolume: vi.fn(),
  },
  AdminApiError: class extends Error {},
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { id: 99, fullName: 'Super Admin', email: 'admin@altoque.com', role: 'ADMIN' },
      logout: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);
    vi.mocked(adminService.getSummary).mockResolvedValue({
      totalClients: 120,
      totalProfessionals: 45,
      pendingReports: 2,
      publishedRequests: 300,
      completedJobs: 80,
      transactedVolume: 1500000,
    });
    vi.mocked(adminService.getTransactedVolume).mockResolvedValue({
      from: '2026-11-01',
      to: '2026-11-30',
      granularity: 'DAY',
      total: 1500000,
      points: [
        { period: '2026-11-01', amount: 500000 },
        { period: '2026-11-02', amount: 1000000 },
      ],
    });
  });

  it('muestra solo las métricas, sin el listado de reportes', async () => {
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Panel de administración' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('120')).toBeInTheDocument();
      expect(screen.getByText('45')).toBeInTheDocument();
      expect(screen.getByText('300')).toBeInTheDocument();
      expect(screen.getByText('80')).toBeInTheDocument();
      expect(screen.getByTestId('volume-total')).toHaveTextContent(/1\.500\.000/);
    });

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(adminService.getReports).not.toHaveBeenCalled();
  });

  it('el menú enlaza a reportes y bugs', () => {
    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Reportes' })).toHaveAttribute('href', '/admin/reportes');
    expect(screen.getByRole('link', { name: 'Problemas' })).toHaveAttribute('href', '/admin/bugs');
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminBugReportsPage } from './AdminBugReportsPage';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../services/adminService', () => ({
  adminService: {
    getBugReports: vi.fn(),
    updateBugReportStatus: vi.fn(),
    getBugScreenshotBlob: vi.fn(),
  },
}));
vi.mock('../../hooks/useAuth', () => ({ useAuth: vi.fn() }));

const bug = {
  id: 7,
  description: 'El botón de pagar no responde',
  status: 'PENDIENTE' as const,
  createdAt: '2026-11-10T12:00:00Z',
  hasScreenshot: true,
  reporterId: 3,
  reporterName: 'Ana Pérez',
  reporterEmail: 'ana@test.com',
};

describe('AdminBugReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { fullName: 'Admin', email: 'a@a.com' },
      logout: vi.fn(),
    } as unknown as ReturnType<typeof useAuth>);
    vi.mocked(adminService.getBugReports).mockResolvedValue({
      content: [bug],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });
  });

  it('lista descripción, captura, fecha y estado', async () => {
    render(
      <MemoryRouter>
        <AdminBugReportsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText('El botón de pagar no responde')).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ver captura/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Estado del bug 7')).toHaveValue('PENDIENTE');
  });

  it('inicializa el filtro desde ?estado=PENDIENTE al montar', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/bugs?estado=PENDIENTE']}>
        <AdminBugReportsPage />
      </MemoryRouter>,
    );
    await screen.findByText('El botón de pagar no responde');
    expect(vi.mocked(adminService.getBugReports).mock.calls[0][0]).toMatchObject({
      status: 'PENDIENTE',
    });
  });

  it('un ?estado= desconocido cae en "Todos"', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/bugs?estado=XYZ']}>
        <AdminBugReportsPage />
      </MemoryRouter>,
    );
    await screen.findByText('El botón de pagar no responde');
    expect(vi.mocked(adminService.getBugReports).mock.calls[0][0]?.status).toBeUndefined();
  });

  it('cambia el estado a En revisión', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.updateBugReportStatus).mockResolvedValue({ ...bug, status: 'EN_REVISION' });
    render(
      <MemoryRouter>
        <AdminBugReportsPage />
      </MemoryRouter>,
    );
    await user.selectOptions(await screen.findByLabelText('Estado del bug 7'), 'EN_REVISION');
    await waitFor(() => expect(adminService.updateBugReportStatus).toHaveBeenCalledWith(7, 'EN_REVISION'));
    expect(screen.getByLabelText('Estado del bug 7')).toHaveValue('EN_REVISION');
  });

  it('filtra por estado', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AdminBugReportsPage />
      </MemoryRouter>,
    );
    await screen.findByText('El botón de pagar no responde');
    await user.click(screen.getByRole('button', { name: 'Resuelto' }));
    await waitFor(() =>
      expect(adminService.getBugReports).toHaveBeenLastCalledWith({ status: 'RESUELTO', page: 0, size: 10 }),
    );
  });
});

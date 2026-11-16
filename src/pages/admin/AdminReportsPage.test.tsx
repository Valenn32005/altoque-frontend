import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminReportsPage } from './AdminReportsPage';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../services/adminService', () => ({
  adminService: {
    getSummary: vi.fn(),
    getReports: vi.fn(),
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

describe('AdminReportsPage', () => {
  const mockSummary = {
    totalClients: 120,
    totalProfessionals: 45,
    pendingReports: 2,
    publishedRequests: 30,
    completedJobs: 12,
    transactedVolume: 150000,
  };

  const mockReportsPage = {
    content: [
      {
        id: 701,
        createdAt: '2026-11-03T12:00:00Z',
        status: 'PENDIENTE' as const,
        reasons: ['FRAUDE' as const],
        reporter: { id: 1, fullName: 'Reportante Uno', email: 'rep1@test.com' },
        reportedUser: {
          id: 2,
          fullName: 'Reportado Dos',
          email: 'rep2@test.com',
          role: 'PROFESSIONAL' as const,
          professionalPublicId: 'prof-dos',
        },
      },
    ],
    page: 0,
    size: 10,
    totalElements: 15,
    totalPages: 2,
  };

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
      logout: vi.fn(),
    });

    vi.mocked(adminService.getSummary).mockResolvedValue(mockSummary);
    vi.mocked(adminService.getReports).mockResolvedValue(mockReportsPage);
  });

  it('renderiza la página integrando layout, filtros y tabla de reportes', async () => {
    render(
      <MemoryRouter>
        <AdminReportsPage />
      </MemoryRouter>,
    );

    // Layout
    expect(screen.getByText('AlToque · Administración')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Reportes de usuarios' }),
    ).toBeInTheDocument();

    // Reportes
    await waitFor(() => {
      expect(screen.getByText('#701')).toBeInTheDocument();
      expect(screen.getByText('Reportante Uno')).toBeInTheDocument();
      expect(screen.getByText('Reportado Dos')).toBeInTheDocument();
      expect(screen.getByText('Fraude')).toBeInTheDocument();
      const table = screen.getByRole('table');
      expect(within(table).getByText('Pendiente')).toBeInTheDocument();
    });

    // Paginación
    expect(screen.getByRole('button', { name: 'Página 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Página 2' })).toBeInTheDocument();
  });

  it('inicializa el filtro desde ?estado=PENDIENTE al montar', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/reportes?estado=PENDIENTE']}>
        <AdminReportsPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(adminService.getReports).toHaveBeenCalled());
    expect(vi.mocked(adminService.getReports).mock.calls[0][0]).toMatchObject({
      status: 'PENDIENTE',
    });
  });

  it('un ?estado= desconocido cae en "Todos"', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/reportes?estado=XYZ']}>
        <AdminReportsPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(adminService.getReports).toHaveBeenCalled());
    expect(vi.mocked(adminService.getReports).mock.calls[0][0]?.status).toBeUndefined();
  });

  it('actualiza el listado al cambiar el filtro y vuelve a la página 0', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AdminReportsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('#701')).toBeInTheDocument();
    });

    const revisadoBtn = screen.getByRole('button', { name: 'Revisado' });
    await user.click(revisadoBtn);

    await waitFor(() => {
      expect(adminService.getReports).toHaveBeenCalledWith({
        status: 'REVISADO',
        page: 0,
        size: 10,
      });
    });
  });

  it('actualiza el listado al navegar la paginación y desplaza foco al encabezado', async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <MemoryRouter>
        <AdminReportsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Página 2' })).toBeInTheDocument();
    });

    const page2Btn = screen.getByRole('button', { name: 'Página 2' });
    await user.click(page2Btn);

    await waitFor(() => {
      expect(adminService.getReports).toHaveBeenCalledWith({
        status: undefined,
        page: 1,
        size: 10,
      });
    });

    expect(scrollIntoViewMock).toHaveBeenCalled();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminReportsTable } from './AdminReportsTable';
import type { AdminReportListItem } from '../../types/admin';

const mockReports: AdminReportListItem[] = [
  {
    id: 101,
    createdAt: '2026-11-03T14:20:00Z',
    status: 'PENDIENTE',
    reasons: ['COMPORTAMIENTO_INADECUADO', 'FRAUDE'],
    reporter: {
      id: 201,
      fullName: 'Ana Martínez',
      email: 'ana@example.com',
    },
    reportedUser: {
      id: 301,
      fullName: 'Juan Pérez',
      email: 'juan@example.com',
      role: 'PROFESSIONAL',
      professionalPublicId: 'juan-perez-123',
    },
  },
  {
    id: 102,
    createdAt: '2026-11-02T09:10:00Z',
    status: 'REVISADO',
    reasons: ['INCUMPLIMIENTO'],
    reporter: {
      id: 202,
      fullName: 'Carlos Gómez',
      email: 'carlos@example.com',
    },
    reportedUser: {
      id: 302,
      fullName: 'María López',
      email: 'maria@example.com',
      role: 'CLIENT',
    },
  },
  {
    id: 103,
    createdAt: '2026-11-01T08:00:00Z',
    status: 'DESESTIMADO',
    reasons: ['OTRO'],
    reporter: {
      id: 203,
      fullName: 'Pedro Tester',
      email: 'pedro@example.com',
    },
    reportedUser: {
      id: 303,
      fullName: 'Admin Sin Ficha',
      email: 'adminsinficha@example.com',
      role: 'ADMIN',
    },
  },
];

describe('AdminReportsTable', () => {
  it('renderiza correctamente las filas con sus datos, badges, links y target="_blank"', () => {
    render(
      <MemoryRouter>
        <AdminReportsTable reports={mockReports} isLoading={false} error={null} />
      </MemoryRouter>,
    );

    // ID
    expect(screen.getByText('#101')).toBeInTheDocument();
    expect(screen.getByText('#102')).toBeInTheDocument();
    expect(screen.getByText('#103')).toBeInTheDocument();

    // Reportados
    const juanLink = screen.getByRole('link', { name: /Juan Pérez/i });
    expect(juanLink).toHaveAttribute('href', '/admin/reportes/usuario/301');
    const profileLink = screen.getByTitle('Ver ficha profesional (abre en nueva pestaña)');
    expect(profileLink).toHaveAttribute('href', '/profesionales/juan-perez-123');
    expect(profileLink).toHaveAttribute('target', '_blank');
    expect(profileLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Profesional')).toBeInTheDocument();

    const mariaLink = screen.getByRole('link', { name: /María López/i });
    expect(mariaLink).toHaveAttribute('href', '/admin/reportes/usuario/302');
    const clientProfileLink = screen.getByTitle('Ver ficha de cliente (abre en nueva pestaña)');
    expect(clientProfileLink).toHaveAttribute('href', '/clientes/302');
    expect(clientProfileLink).toHaveAttribute('target', '_blank');
    expect(clientProfileLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('Cliente')).toBeInTheDocument();

    // Usuario sin enlace (ADMIN) se muestra en texto plano
    expect(screen.getByRole('link', { name: /Admin Sin Ficha/i })).toHaveAttribute('href', '/admin/reportes/usuario/303');
    expect(screen.getByText('Administrador')).toBeInTheDocument();

    // Reportantes
    expect(screen.getByText('Ana Martínez')).toBeInTheDocument();
    expect(screen.getByText('Carlos Gómez')).toBeInTheDocument();

    // Motivos en español
    expect(screen.getByText('Comportamiento inadecuado')).toBeInTheDocument();
    expect(screen.getByText('Fraude')).toBeInTheDocument();
    expect(screen.getByText('Incumplimiento')).toBeInTheDocument();
    expect(screen.getByText('Otro')).toBeInTheDocument();

    // Estados en español
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
    expect(screen.getByText('Revisado')).toBeInTheDocument();
    expect(screen.getByText('Desestimado')).toBeInTheDocument();

    // Enlaces a detalle
    const detailLinks = screen.getAllByRole('link', { name: /Ver detalle/i });
    expect(detailLinks[0]).toHaveAttribute('href', '/admin/reportes/101');
    expect(detailLinks[1]).toHaveAttribute('href', '/admin/reportes/102');
    expect(detailLinks[2]).toHaveAttribute('href', '/admin/reportes/103');
  });

  it('muestra estado vacío cuando no hay reportes', () => {
    render(
      <MemoryRouter>
        <AdminReportsTable reports={[]} isLoading={false} error={null} />
      </MemoryRouter>,
    );

    expect(screen.getByText('No hay reportes para este filtro.')).toBeInTheDocument();
  });

  it('muestra estado de carga tipo skeleton con role status y aria-busy', () => {
    render(
      <MemoryRouter>
        <AdminReportsTable reports={[]} isLoading={true} error={null} />
      </MemoryRouter>,
    );

    const statusEl = screen.getByRole('status', { name: /Cargando reportes/i });
    expect(statusEl).toBeInTheDocument();
    expect(statusEl).toHaveAttribute('aria-busy', 'true');
  });

  it('muestra estado de error con role alert y botón de reintento', async () => {
    const user = userEvent.setup();
    const mockRetry = vi.fn();

    render(
      <MemoryRouter>
        <AdminReportsTable
          reports={[]}
          isLoading={false}
          error="Error al conectar con la base de datos"
          onRetry={mockRetry}
        />
      </MemoryRouter>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText('Error al cargar los reportes')).toBeInTheDocument();
    expect(screen.getByText('Error al conectar con la base de datos')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryBtn);

    expect(mockRetry).toHaveBeenCalledTimes(1);
  });
});

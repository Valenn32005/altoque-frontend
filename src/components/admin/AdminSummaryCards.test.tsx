import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminSummaryCards } from './AdminSummaryCards';

// Mock hook para tests que no pasen props explícitas
vi.mock('../../hooks/useAdminSummary', () => ({
  useAdminSummary: vi.fn().mockReturnValue({
    summary: null,
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
}));

describe('AdminSummaryCards', () => {
  it('renderiza las tres tarjetas con valores numéricos formateados', () => {
    const summary = {
      totalClients: 1250,
      totalProfessionals: 340,
      pendingReports: 0,
      publishedRequests: 30,
      completedJobs: 12,
      transactedVolume: 150000,
    };

    render(<AdminSummaryCards summary={summary} isLoading={false} error={null} />);

    expect(screen.getByText('Clientes')).toBeInTheDocument();
    expect(screen.getByText('1.250')).toBeInTheDocument();

    expect(screen.getByText('Profesionales')).toBeInTheDocument();
    expect(screen.getByText('340')).toBeInTheDocument();

    expect(screen.getByText('Reportes pendientes')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.queryByText('Requieren atención')).not.toBeInTheDocument();
  });

  it('destaca la tarjeta de reportes pendientes cuando es mayor a 0', () => {
    const summary = {
      totalClients: 100,
      totalProfessionals: 50,
      pendingReports: 7,
      publishedRequests: 30,
      completedJobs: 12,
      transactedVolume: 150000,
    };

    render(<AdminSummaryCards summary={summary} isLoading={false} error={null} />);

    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('Requieren atención')).toBeInTheDocument();
  });

  it('muestra estado de carga tipo skeleton con role status y aria-busy', () => {
    render(<AdminSummaryCards summary={null} isLoading={true} error={null} />);

    const skeletonContainer = screen.getByRole('status', { name: /Cargando métricas/i });
    expect(skeletonContainer).toBeInTheDocument();
    expect(skeletonContainer).toHaveAttribute('aria-busy', 'true');
  });

  it('muestra mensaje de error accesible con botón de reintento', async () => {
    const user = userEvent.setup();
    const mockRetry = vi.fn();

    render(
      <AdminSummaryCards
        summary={null}
        isLoading={false}
        error="Error de conexión al servidor"
        onRetry={mockRetry}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText('Error al cargar las métricas')).toBeInTheDocument();
    expect(screen.getByText('Error de conexión al servidor')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryBtn);

    expect(mockRetry).toHaveBeenCalledTimes(1);
  });
});

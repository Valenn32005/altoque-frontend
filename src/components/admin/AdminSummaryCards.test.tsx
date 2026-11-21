import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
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

function renderCards(props: Parameters<typeof AdminSummaryCards>[0]) {
  return render(
    <MemoryRouter>
      <AdminSummaryCards {...props} />
    </MemoryRouter>,
  );
}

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

    renderCards({ summary: summary, isLoading: false, error: null });

    expect(screen.getByText('Clientes')).toBeInTheDocument();
    expect(screen.getByText('1.250')).toBeInTheDocument();

    expect(screen.getByText('Profesionales')).toBeInTheDocument();
    expect(screen.getByText('340')).toBeInTheDocument();

    expect(screen.getByText('Reportes pendientes')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Reportes pendientes/i })).toHaveTextContent('0');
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

    renderCards({ summary: summary, isLoading: false, error: null });

    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('Requieren atención')).toBeInTheDocument();
  });

  it('muestra estado de carga tipo skeleton con role status y aria-busy', () => {
    renderCards({ summary: null, isLoading: true, error: null });

    const skeletonContainer = screen.getByRole('status', { name: /Cargando métricas/i });
    expect(skeletonContainer).toBeInTheDocument();
    expect(skeletonContainer).toHaveAttribute('aria-busy', 'true');
  });

  it('muestra mensaje de error accesible con botón de reintento', async () => {
    const user = userEvent.setup();
    const mockRetry = vi.fn();

    renderCards({
      summary: null,
      isLoading: false,
      error: 'Error de conexión al servidor',
      onRetry: mockRetry,
    });

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText('Error al cargar las métricas')).toBeInTheDocument();
    expect(screen.getByText('Error de conexión al servidor')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryBtn);

    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  describe('tarjetas clicables', () => {
    const summary = {
      totalClients: 100,
      totalProfessionals: 50,
      pendingReports: 7,
      publishedRequests: 30,
      completedJobs: 12,
      transactedVolume: 150000,
    };

    it('la tarjeta de reportes pendientes es un enlace a la bandeja filtrada por PENDIENTE', () => {
      renderCards({ summary, isLoading: false, error: null });

      const link = screen.getByRole('link', { name: /Reportes pendientes/i });
      expect(link).toHaveAttribute('href', '/admin/reportes?estado=PENDIENTE');
      expect(link).toHaveTextContent('7');
      expect(link).toHaveTextContent('Requieren atención');
    });

    it('sigue siendo enlace aunque no haya reportes pendientes', () => {
      renderCards({
        summary: { ...summary, pendingReports: 0 },
        isLoading: false,
        error: null,
      });

      expect(screen.getByRole('link', { name: /Reportes pendientes/i })).toHaveAttribute(
        'href',
        '/admin/reportes?estado=PENDIENTE',
      );
    });

    it('la tarjeta de problemas pendientes es un enlace a la bandeja de problemas filtrada por PENDIENTE', () => {
      renderCards({ summary: { ...summary, pendingBugReports: 4 }, isLoading: false, error: null });

      const link = screen.getByRole('link', { name: /Problemas pendientes/i });
      expect(link).toHaveAttribute('href', '/admin/bugs?estado=PENDIENTE');
      expect(link).toHaveTextContent('4');
      expect(link).toHaveTextContent('Requieren atención');
    });

    it('la tarjeta de bugs muestra 0 y sigue siendo enlace si el backend no informa el conteo', () => {
      renderCards({ summary, isLoading: false, error: null });

      const link = screen.getByRole('link', { name: /Problemas pendientes/i });
      expect(link).toHaveAttribute('href', '/admin/bugs?estado=PENDIENTE');
      expect(link).toHaveTextContent('0');
    });

    it('la tarjeta de reclamos pendientes enlaza a los reclamos por resolver', () => {
      renderCards({ summary: { ...summary, pendingDisputes: 3 }, isLoading: false, error: null });

      const link = screen.getByRole('link', { name: /Reclamos pendientes/i });
      expect(link).toHaveAttribute('href', '/admin/disputas?estado=POR_RESOLVER');
      expect(link).toHaveTextContent('3');
    });

    it('la tarjeta de verificaciones pendientes enlaza a la bandeja de revisión', () => {
      renderCards({ summary: { ...summary, pendingIdentityVerifications: 2 }, isLoading: false, error: null });

      const link = screen.getByRole('link', { name: /Verificaciones pendientes/i });
      expect(link).toHaveAttribute('href', '/admin/verificaciones?estado=PENDIENTE_DE_REVISION');
      expect(link).toHaveTextContent('2');
    });

    it('las tarjetas sin pantalla destino en el router admin quedan estáticas (sin enlace)', () => {
      renderCards({ summary, isLoading: false, error: null });

      expect(screen.getAllByRole('link')).toHaveLength(4);
      expect(screen.getByText('Clientes')).toBeInTheDocument();
      expect(screen.getByText('Profesionales')).toBeInTheDocument();
      expect(screen.getByText('Solicitudes publicadas')).toBeInTheDocument();
      expect(screen.getByText('Trabajos completados')).toBeInTheDocument();
      // El volumen transaccionado ya no es una tarjeta: es un gráfico propio del dashboard.
      expect(screen.queryByText('Volumen transaccionado')).not.toBeInTheDocument();
    });
  });
});

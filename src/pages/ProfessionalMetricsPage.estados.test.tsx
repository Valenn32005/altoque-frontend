import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useProfessionalMetrics } from '../hooks/useProfessionalMetrics';
import type { UseProfessionalMetricsResult } from '../hooks/useProfessionalMetrics';
import { ProfessionalMetricsPage } from './ProfessionalMetricsPage';

vi.mock('../hooks/useProfessionalMetrics', () => ({
  useProfessionalMetrics: vi.fn(),
}));

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

const mockedUseProfessionalMetrics = vi.mocked(useProfessionalMetrics);

function estado(
  parcial: Partial<UseProfessionalMetricsResult> = {}
): UseProfessionalMetricsResult {
  return {
    metrics: null,
    isLoading: false,
    error: null,
    isLocked: false,
    retry: vi.fn(),
    ...parcial,
  };
}

function renderPagina() {
  return render(
    <MemoryRouter>
      <ProfessionalMetricsPage />
    </MemoryRouter>
  );
}

describe('ProfessionalMetricsPage · estados de carga, error y vacío', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseProfessionalMetrics.mockReturnValue(estado());
  });

  it('muestra el esqueleto accesible mientras se cargan las métricas', () => {
    mockedUseProfessionalMetrics.mockReturnValue(estado({ isLoading: true }));

    renderPagina();

    expect(
      screen.getByRole('status', { name: 'Cargando métricas' })
    ).toBeInTheDocument();
    expect(screen.queryByTestId('metrics-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('metrics-error')).not.toBeInTheDocument();
    expect(screen.queryByTestId('metrics-locked')).not.toBeInTheDocument();
  });

  it('muestra el mensaje de error y permite reintentar la carga', async () => {
    const retry = vi.fn();
    mockedUseProfessionalMetrics.mockReturnValue(
      estado({
        error: 'No pudimos obtener las métricas. Intentá nuevamente.',
        retry,
      })
    );

    renderPagina();

    const aviso = screen.getByRole('alert');
    expect(aviso).toHaveTextContent(
      'No pudimos obtener las métricas. Intentá nuevamente.'
    );
    expect(screen.queryByTestId('metrics-panel')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('muestra solo el encabezado cuando no hay métricas, error ni bloqueo (estado vacío)', () => {
    renderPagina();

    expect(screen.getByTestId('metrics-title')).toHaveTextContent(
      'Métricas e insights'
    );
    expect(screen.queryByTestId('metrics-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('metrics-error')).not.toBeInTheDocument();
    expect(screen.queryByTestId('metrics-locked')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

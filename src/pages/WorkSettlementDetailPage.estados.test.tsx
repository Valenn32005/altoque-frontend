import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkFinancialSummary } from '../hooks/useWorkFinancialSummary';
import type { UseWorkFinancialSummaryResult } from '../hooks/useWorkFinancialSummary';
import type { WorkFinancialSummaryDTO } from '../types/workHistory';
import { WorkSettlementDetailPage } from './WorkSettlementDetailPage';

vi.mock('../hooks/useWorkFinancialSummary', () => ({
  useWorkFinancialSummary: vi.fn(),
}));

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

const mockedUseWorkFinancialSummary = vi.mocked(useWorkFinancialSummary);

const resumen: WorkFinancialSummaryDTO = {
  serviceRequestId: 2045,
  status: 'COMPLETED',
  visitCharge: 8000,
  settlement: {
    netAmount: 52000,
    status: 'TRANSFERRED',
    transferredAt: '2026-11-10T14:30:00Z',
  },
  directChargeAmount: null,
  totalCharged: 60000,
};

function estado(
  parcial: Partial<UseWorkFinancialSummaryResult> = {}
): UseWorkFinancialSummaryResult {
  return {
    status: 'success',
    data: resumen,
    serviceDetail: null,
    error: null,
    reload: vi.fn(),
    ...parcial,
  };
}

function renderPagina(id = '2045') {
  return render(
    <MemoryRouter initialEntries={[`/mis-trabajos/${id}/liquidacion`]}>
      <Routes>
        <Route
          path="/mis-trabajos/:id/liquidacion"
          element={<WorkSettlementDetailPage />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('WorkSettlementDetailPage · estados de carga, error y sin detalle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseWorkFinancialSummary.mockReturnValue(estado());
  });

  it('muestra el esqueleto "Cargando liquidación" mientras consulta el resumen', () => {
    mockedUseWorkFinancialSummary.mockReturnValue(
      estado({ status: 'loading', data: null, serviceDetail: null })
    );

    renderPagina();

    expect(
      screen.getByRole('status', { name: 'Cargando liquidación' })
    ).toBeInTheDocument();
    expect(
      screen.queryByText('TOTAL COBRADO POR EL SERVICIO')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: 'No pudimos cargar la liquidación',
      })
    ).not.toBeInTheDocument();
  });

  it('muestra el error del servicio, permite reintentar y ofrece volver al historial', async () => {
    const reload = vi.fn();
    mockedUseWorkFinancialSummary.mockReturnValue(
      estado({
        status: 'error',
        data: null,
        serviceDetail: null,
        error: 'No pudimos conectar con el servidor.',
        reload,
      })
    );

    renderPagina();

    expect(
      screen.getByRole('heading', { name: 'No pudimos cargar la liquidación' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('No pudimos conectar con el servidor.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Volver al historial' })
    ).toHaveAttribute('href', '/mis-trabajos');

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('muestra un título genérico cuando el resumen carga pero no se encuentra el detalle en el historial', () => {
    mockedUseWorkFinancialSummary.mockReturnValue(
      estado({ serviceDetail: null })
    );

    renderPagina();

    expect(screen.getByText('Servicio #2045')).toBeInTheDocument();
    expect(
      screen.getByText('TOTAL COBRADO POR EL SERVICIO')
    ).toBeInTheDocument();
    expect(screen.queryByText(/Ana López/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: 'No pudimos cargar la liquidación',
      })
    ).not.toBeInTheDocument();
  });
});

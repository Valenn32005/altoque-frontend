import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { WorkSettlementDetailPage } from './WorkSettlementDetailPage';

vi.mock('../services/workHistoryService', () => ({
  workHistoryService: {
    getFinancialSummary: vi.fn(),
    getWorkHistory: vi.fn(),
  },
}));

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

describe('WorkSettlementDetailPage · ruta con identificador inválido', () => {
  it('muestra un error con acciones de salida cuando el id de la URL no es numérico', async () => {
    render(
      <MemoryRouter initialEntries={['/mis-trabajos/abc/liquidacion']}>
        <Routes>
          <Route
            path="/mis-trabajos/:id/liquidacion"
            element={<WorkSettlementDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', {
        name: /No pudimos cargar la liquidación/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/El identificador del trabajo no es válido/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Volver al historial/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('status', { name: 'Cargando liquidación' })
    ).not.toBeInTheDocument();
  });
});

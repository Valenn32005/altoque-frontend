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
  // BUG: WorkSettlementDetailPage calcula `parseInt('abc', 10) === NaN` y el hook
  // useWorkFinancialSummary solo llama a `fetchData()` cuando `serviceRequestId`
  // es truthy. Como NaN es falsy, el estado queda en 'loading' para siempre y el
  // usuario ve el skeleton "Cargando liquidación" sin salida (ni error ni link
  // para volver). Severidad estimada: MEDIA (ruta alcanzable por URL manual o
  // link viejo; el usuario no puede recuperarse sin recargar/navegar).
  // Repro: iniciar sesión como profesional y abrir /mis-trabajos/abc/liquidacion.
  it.skip('BUG: un id no numérico en la URL deja la pantalla en carga indefinida en vez de mostrar un error', async () => {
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
        name: /liquidación no encontrada|ruta inválida/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('status', { name: 'Cargando liquidación' })
    ).not.toBeInTheDocument();
  });
});

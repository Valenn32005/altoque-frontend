import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';
import { useClientQuotations } from '../hooks/useClientQuotations';
import type { UseClientQuotationsResult } from '../hooks/useClientQuotations';
import type { QuotationSummary } from '../types/quotation';
import { ClientQuotationsPage } from './ClientQuotationsPage';

vi.mock('../hooks/useClientQuotations', () => ({
  useClientQuotations: vi.fn(),
}));

const mockedUseClientQuotations = vi.mocked(useClientQuotations);

const quoteCheap: QuotationSummary = {
  id: 1,
  professionalId: 'p1',
  professionalName: 'Valeria Ortiz',
  professionalImageUrl: null,
  amount: 178000,
  estimatedMinutes: 2880,
  note: 'Nota A',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-11-01T10:00:00Z',
  averageRating: 4.9,
  totalReviews: 62,
};

const quoteExpensive: QuotationSummary = {
  id: 2,
  professionalId: 'p2',
  professionalName: 'Gabriel Núñez',
  professionalImageUrl: null,
  amount: 210000,
  estimatedMinutes: 1440,
  note: 'Nota B',
  distanceKm: 4.5,
  status: 'SENT',
  createdAt: '2026-11-02T10:00:00Z',
  averageRating: 4.4,
  totalReviews: 18,
};

function createHookResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  const quotes = overrides.quotations ?? [quoteCheap, quoteExpensive];
  return {
    status: 'success',
    quotations: quotes,
    rawQuotations: overrides.rawQuotations ?? quotes,
    activeQuotationsCount: quotes.filter((q) => q.status === 'SENT').length,
    serviceRequest: {
      id: 1042,
      title: 'Instalación de aire acondicionado split',
      description: 'Split 3000 frigorías',
      status: 'OPEN',
      serviceLocation: 'Palermo, CABA',
      createdAt: '2026-11-01T10:00:00Z',
    },
    error: null,
    reload: vi.fn(),
    sortBy: 'DATE_DESC',
    setSortBy: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/solicitudes/1042/presupuestos']}>
      <AuthProvider>
        <Routes>
          <Route
            path="/solicitudes/:id/presupuestos"
            element={<ClientQuotationsPage />}
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ClientQuotationsSortFilter Integration (US 08 - US3)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 303,
        fullName: 'Cliente',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-789',
        authenticatedAt: Date.now(),
      }),
    );
  });

  it('permite cambiar el ordenamiento invocando setSortBy', () => {
    const handleSetSort = vi.fn();
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({ setSortBy: handleSetSort }),
    );

    renderPage();

    const select = screen.getByLabelText('Ordenar por:');
    fireEvent.change(select, { target: { value: 'PRICE_ASC' } });

    expect(handleSetSort).toHaveBeenCalledWith('PRICE_ASC');
  });

  it('permite cambiar el filtro de estado invocando setStatusFilter', () => {
    const handleSetFilter = vi.fn();
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({ setStatusFilter: handleSetFilter }),
    );

    renderPage();

    const recivedTab = screen.getByRole('button', { name: 'Recibidas' });
    fireEvent.click(recivedTab);

    expect(handleSetFilter).toHaveBeenCalledWith('SENT');
  });

  it('muestra mensaje cuando el filtro seleccionado no tiene resultados', () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        quotations: [],
        rawQuotations: [quoteCheap],
      }),
    );

    renderPage();

    expect(
      screen.getByText('No hay cotizaciones con el filtro seleccionado.'),
    ).toBeInTheDocument();
  });
});

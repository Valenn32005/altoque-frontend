import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const quotation: QuotationSummary = {
  id: 101,
  professionalId: '00000000-0000-0000-0000-000000000042',
  professionalName: 'Juan García',
  professionalImageUrl: null,
  amount: 45000,
  estimatedMinutes: 180,
  note: 'Incluye mano de obra y materiales básicos.',
  distanceKm: 3.2,
  status: 'SENT',
  createdAt: '2026-10-26T18:00:00Z',
};

function createHookResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  return {
    status: 'success',
    quotations: [],
    error: null,
    reload: vi.fn(),
    ...overrides,
  };
}

function renderPage(path = '/solicitudes/2003/presupuestos') {
  return render(
    <MemoryRouter initialEntries={[path]}>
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

describe('ClientQuotationsPage (US 19C)', () => {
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

  it('lista los presupuestos con el badge de distancia', async () => {
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({ quotations: [quotation] }),
    );

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Presupuestos recibidos' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Juan García')).toBeInTheDocument();
    expect(screen.getByTestId('quotation-distance-badge')).toHaveTextContent(
      'A 3,2 km',
    );
    expect(mockedUseClientQuotations).toHaveBeenCalledWith(2003);
  });

  it('muestra el estado vacío cuando todavía no hay cotizaciones', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult());

    renderPage();

    expect(
      screen.getByText('Todavía no recibiste presupuestos'),
    ).toBeInTheDocument();
  });

  it('muestra el error y reintenta', async () => {
    const reload = vi.fn();
    mockedUseClientQuotations.mockReturnValue(
      createHookResult({
        status: 'error',
        error: { code: 'NETWORK_ERROR', message: 'Sin conexión' },
        reload,
      }),
    );

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('informa cuando el id de la ruta es inválido', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult({ status: 'idle' }));

    renderPage('/solicitudes/abc/presupuestos');

    expect(screen.getByText('Solicitud no encontrada')).toBeInTheDocument();
    expect(mockedUseClientQuotations).toHaveBeenCalledWith(null);
  });
});

import { render, screen } from '@testing-library/react';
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

const quotationA: QuotationSummary = {
  id: 10421,
  professionalId: '00000000-0000-0000-0000-000000000001',
  professionalName: 'Valeria Ortiz',
  professionalImageUrl: null,
  amount: 178000,
  estimatedMinutes: 2880,
  note: 'Incluye soporte y cañería. Garantía de 6 meses.',
  distanceKm: 2.4,
  status: 'SENT',
  createdAt: '2026-11-01T10:00:00Z',
  averageRating: 4.9,
  totalReviews: 62,
};

function createHookResult(
  overrides: Partial<UseClientQuotationsResult> = {},
): UseClientQuotationsResult {
  const quotes = overrides.quotations ?? [quotationA];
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

function renderPage(path = '/solicitudes/1042/presupuestos') {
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

describe('ClientQuotationsDetail (US 08 - listado sin vista de detalle)', () => {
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

  it('muestra el listado y enlaza al perfil del profesional desde la tarjeta', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult());

    renderPage();

    expect(screen.getByRole('heading', { name: 'Cotizaciones recibidas' })).toBeInTheDocument();

    const profileLink = screen.getByTestId('view-detail-button');
    expect(profileLink).toHaveTextContent('Ver perfil completo');
    expect(profileLink).toHaveAttribute(
      'href',
      '/profesionales/00000000-0000-0000-0000-000000000001',
    );
    expect(screen.queryByText('Volver a las cotizaciones')).not.toBeInTheDocument();
  });

  it('resalta y desplaza hasta la cotización indicada por el query param', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult());
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;

    try {
      renderPage('/solicitudes/1042/presupuestos?cotizacion=10421');

      const item = screen.getByTestId('quotation-item-10421');
      expect(item).toHaveAttribute('data-highlighted', 'true');
      expect(item.className).toMatch(/ring-brand-green/);
      // El listado se mantiene visible: la vista de detalle es el propio listado.
      expect(screen.getByRole('heading', { name: 'Cotizaciones recibidas' })).toBeInTheDocument();
      expect(screen.getByText(/178\.000/)).toBeInTheDocument();
      expect(scrollIntoView).toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('no resalta nada si el query param apunta a una cotización inexistente', () => {
    mockedUseClientQuotations.mockReturnValue(createHookResult());

    renderPage('/solicitudes/1042/presupuestos?cotizacion=99999');

    expect(screen.getByTestId('quotation-item-10421')).not.toHaveAttribute(
      'data-highlighted',
    );
  });
});

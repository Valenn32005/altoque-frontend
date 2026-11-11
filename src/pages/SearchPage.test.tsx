import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchPage } from './SearchPage';
import { useSearchFilters } from '../hooks/useSearchFilters';
import { useProfessionalSearch } from '../hooks/useProfessionalSearch';
import type { ProfessionalSummaryItem } from '../types/search';

vi.mock('../hooks/useTradesCatalog', () => ({
  useTradesCatalog: () => ({
    trades: [
      { code: 'PLOMERIA', name: 'Plomería' },
      { code: 'ELECTRICISTA', name: 'Electricista' },
    ],
    status: 'success',
    error: null,
    reload: vi.fn(),
  }),
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    logout: vi.fn(),
    user: { id: 1, role: 'CLIENT', token: 'fake' },
    isAuthenticated: true,
  }),
}));

vi.mock('../hooks/useSearchFilters', () => ({
  useSearchFilters: vi.fn(),
}));

vi.mock('../hooks/useProfessionalSearch', () => ({
  useProfessionalSearch: vi.fn(),
}));

vi.mock('../components/search/SearchFiltersPanel', () => ({
  SearchFiltersPanel: ({
    setTradeCode,
    applyFilters,
  }: {
    setTradeCode: (c: string) => void;
    applyFilters: () => boolean;
  }) => (
    <div data-testid="mock-filters-panel">
      <button type="button" onClick={() => setTradeCode('PLOMERIA')}>
        Seleccionar Plomeria
      </button>
      <button type="button" onClick={() => applyFilters()}>
        Aplicar
      </button>
    </div>
  ),
}));

describe('SearchPage', () => {
  const mockSetTradeCode = vi.fn();
  const mockApplyFilters = vi.fn();
  const mockResetFilters = vi.fn();
  const mockUpdateDraft = vi.fn();
  const mockLoadMore = vi.fn();

  const mockItem: ProfessionalSummaryItem = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    fullName: 'Mariano Rodríguez',
    profileImageUrl: null,
    trades: [{ code: 'PLOMERIA', name: 'Plomería' }],
    specialties: [],
    averageRating: 4.9,
    reviewsCount: 15,
    visitCost: 18000,
    hasDocument: true,
    isVerified: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderPage = () =>
    render(
      <MemoryRouter>
        <SearchPage />
      </MemoryRouter>,
    );

  it('renderiza el título y los resultados aunque no haya oficio seleccionado', () => {
    vi.mocked(useSearchFilters).mockReturnValue({
      draftFilters: {
        tradeCode: '',
        sortBy: 'rating',
        sortOrder: 'desc',
      },
      appliedFilters: {
        tradeCode: '',
        sortBy: 'rating',
        sortOrder: 'desc',
      },
      errors: {},
      isValid: true,
      updateDraft: mockUpdateDraft,
      applyFilters: mockApplyFilters,
      resetFilters: mockResetFilters,
      setTradeCode: mockSetTradeCode,
    });

    vi.mocked(useProfessionalSearch).mockReturnValue({
      professionals: [mockItem],
      isLoading: false,
      isLoadingMore: false,
      error: null,
      currentPage: 0,
      totalElements: 1,
      totalPages: 1,
      hasNext: false,
      loadMore: mockLoadMore,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByRole('heading', { name: 'Buscar profesionales' })).toBeInTheDocument();
    expect(screen.getByText('Mariano Rodríguez')).toBeInTheDocument();
    expect(
      screen.queryByText('Seleccioná una categoría para comenzar'),
    ).not.toBeInTheDocument();
  });

  it('renderiza resultados y llama a loadMore al pulsar Ver más cuando hay tradeCode', async () => {
    const user = userEvent.setup();

    vi.mocked(useSearchFilters).mockReturnValue({
      draftFilters: {
        tradeCode: 'PLOMERIA',
        sortBy: 'rating',
        sortOrder: 'desc',
      },
      appliedFilters: {
        tradeCode: 'PLOMERIA',
        sortBy: 'rating',
        sortOrder: 'desc',
      },
      errors: {},
      isValid: true,
      updateDraft: mockUpdateDraft,
      applyFilters: mockApplyFilters,
      resetFilters: mockResetFilters,
      setTradeCode: mockSetTradeCode,
    });

    vi.mocked(useProfessionalSearch).mockReturnValue({
      professionals: [mockItem],
      isLoading: false,
      isLoadingMore: false,
      error: null,
      currentPage: 0,
      totalElements: 15,
      totalPages: 2,
      hasNext: true,
      loadMore: mockLoadMore,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('15 profesionales encontrados')).toBeInTheDocument();
    expect(screen.getByText('Mariano Rodríguez')).toBeInTheDocument();

    const verMasBtn = screen.getByRole('button', { name: 'Ver más profesionales' });
    await user.click(verMasBtn);

    expect(mockLoadMore).toHaveBeenCalledTimes(1);
  });

  it('permite alternar el acordeón de filtros en layout mobile', async () => {
    const user = userEvent.setup();

    vi.mocked(useSearchFilters).mockReturnValue({
      draftFilters: {
        tradeCode: '',
        sortBy: 'rating',
        sortOrder: 'desc',
      },
      appliedFilters: {
        tradeCode: '',
        sortBy: 'rating',
        sortOrder: 'desc',
      },
      errors: {},
      isValid: true,
      updateDraft: mockUpdateDraft,
      applyFilters: mockApplyFilters,
      resetFilters: mockResetFilters,
      setTradeCode: mockSetTradeCode,
    });

    vi.mocked(useProfessionalSearch).mockReturnValue({
      professionals: [],
      isLoading: false,
      isLoadingMore: false,
      error: null,
      currentPage: 0,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
      loadMore: mockLoadMore,
      refetch: vi.fn(),
    });

    renderPage();

    const toggleBtn = screen.getByRole('button', { name: /Filtros de búsqueda/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByTestId('mock-filters-panel')).toHaveLength(2);
  });

  it('toma el oficio de la URL (?oficio=) y lo aplica como filtro', () => {
    vi.mocked(useSearchFilters).mockReturnValue({
      draftFilters: { tradeCode: '', sortBy: 'rating', sortOrder: 'desc' },
      appliedFilters: { tradeCode: '', sortBy: 'rating', sortOrder: 'desc' },
      errors: {},
      isValid: true,
      updateDraft: mockUpdateDraft,
      applyFilters: mockApplyFilters,
      resetFilters: mockResetFilters,
      setTradeCode: mockSetTradeCode,
    });
    vi.mocked(useProfessionalSearch).mockReturnValue({
      professionals: [],
      isLoading: false,
      isLoadingMore: false,
      error: null,
      currentPage: 0,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
      loadMore: mockLoadMore,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/buscar?oficio=PLOMERIA']}>
        <SearchPage />
      </MemoryRouter>,
    );

    expect(useSearchFilters).toHaveBeenCalledWith({ tradeCode: 'PLOMERIA' });
    expect(mockSetTradeCode).toHaveBeenCalledWith('PLOMERIA');
  });

  it('toma el nombre de la URL (?q=) y lo envía a la búsqueda', () => {
    vi.mocked(useSearchFilters).mockReturnValue({
      draftFilters: { tradeCode: '', sortBy: 'rating', sortOrder: 'desc' },
      appliedFilters: { tradeCode: '', sortBy: 'rating', sortOrder: 'desc' },
      errors: {},
      isValid: true,
      updateDraft: mockUpdateDraft,
      applyFilters: mockApplyFilters,
      resetFilters: mockResetFilters,
      setTradeCode: mockSetTradeCode,
    });
    vi.mocked(useProfessionalSearch).mockReturnValue({
      professionals: [],
      isLoading: false,
      isLoadingMore: false,
      error: null,
      currentPage: 0,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
      loadMore: mockLoadMore,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/buscar?q=Juan']}>
        <SearchPage />
      </MemoryRouter>,
    );

    expect(useProfessionalSearch).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'Juan' }),
    );
    expect(screen.getByText(/Resultados para el nombre/)).toBeInTheDocument();
    // El buscador del header aparece en esta pantalla (y solo en esta).
    expect(
      screen.getByPlaceholderText('Buscar por oficio o nombre del profesional'),
    ).toBeInTheDocument();
  });
});

import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MyFavoritesPage } from './MyFavoritesPage';
import { useFavoritesList } from '../hooks/useFavoritesList';
import type { FavoriteProfessionalItem } from '../types/favorites';

vi.mock('../components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../hooks/useFavoritesList', () => ({
  useFavoritesList: vi.fn(),
}));

const mockedUseFavoritesList = vi.mocked(useFavoritesList);

const mockItems: FavoriteProfessionalItem[] = [
  {
    id: 'prof-10',
    fullName: 'Roberto Sánchez',
    profileImageUrl: null,
    trades: [{ id: 1, name: 'Gasista' }],
    ratingSummary: { averageRating: 4.7, totalReviews: 8, hasReviews: true },
    zoneCoverage: 'Núñez',
  },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <MyFavoritesPage />
    </MemoryRouter>,
  );
}

describe('MyFavoritesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra esqueletos de carga mientras isLoading es true', () => {
    mockedUseFavoritesList.mockReturnValue({
      items: [],
      page: 0,
      pageSize: 20,
      totalPages: 0,
      totalElements: 0,
      isLoading: true,
      error: null,
      isRemovingId: null,
      goToPage: vi.fn(),
      refetch: vi.fn(),
      removeFavoriteFromList: vi.fn(),
    });

    renderPage();

    expect(screen.getByTestId('favorites-loading-skeleton')).toBeInTheDocument();
  });

  it('muestra el estado vacío con llamada a la acción hacia /buscar cuando no hay favoritos', () => {
    mockedUseFavoritesList.mockReturnValue({
      items: [],
      page: 0,
      pageSize: 20,
      totalPages: 0,
      totalElements: 0,
      isLoading: false,
      error: null,
      isRemovingId: null,
      goToPage: vi.fn(),
      refetch: vi.fn(),
      removeFavoriteFromList: vi.fn(),
    });

    renderPage();

    expect(
      screen.getByText(/Todavía no tenés favoritos/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/¿Encontraste a alguien para tu próximo trabajo\?/i),
    ).toBeInTheDocument();

    const ctaButtons = screen.getAllByRole('link', { name: /buscar profesionales/i });
    expect(ctaButtons.length).toBeGreaterThan(0);
    expect(ctaButtons.every((link) => link.getAttribute('href') === '/buscar')).toBe(
      true,
    );
  });

  it('muestra mensaje de error y permite reintentar con botón', () => {
    const mockRefetch = vi.fn();
    mockedUseFavoritesList.mockReturnValue({
      items: [],
      page: 0,
      pageSize: 20,
      totalPages: 0,
      totalElements: 0,
      isLoading: false,
      error: 'Error al conectar con el servidor',
      isRemovingId: null,
      goToPage: vi.fn(),
      refetch: mockRefetch,
      removeFavoriteFromList: vi.fn(),
    });

    renderPage();

    expect(
      screen.getByText(/Error al conectar con el servidor/i),
    ).toBeInTheDocument();

    const retryButton = screen.getByRole('button', { name: /reintentar/i });
    fireEvent.click(retryButton);

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('renderiza la lista de profesionales y controles de paginación', () => {
    const mockGoToPage = vi.fn();
    mockedUseFavoritesList.mockReturnValue({
      items: mockItems,
      page: 0,
      pageSize: 20,
      totalPages: 3,
      totalElements: 45,
      isLoading: false,
      error: null,
      isRemovingId: null,
      goToPage: mockGoToPage,
      refetch: vi.fn(),
      removeFavoriteFromList: vi.fn(),
    });

    renderPage();

    expect(screen.getByText('Roberto Sánchez')).toBeInTheDocument();
    expect(screen.getByText('Profesionales guardados')).toBeInTheDocument();
    expect(screen.getByText(/Página 1 de 3/i)).toBeInTheDocument();

    const nextButton = screen.getByRole('button', { name: /siguiente/i });
    fireEvent.click(nextButton);

    expect(mockGoToPage).toHaveBeenCalledWith(1);
  });

  it('muestra el aviso de confirmación al quitar un profesional', async () => {
    mockedUseFavoritesList.mockReturnValue({
      items: mockItems,
      page: 0,
      pageSize: 20,
      totalPages: 1,
      totalElements: 1,
      isLoading: false,
      error: null,
      isRemovingId: null,
      goToPage: vi.fn(),
      refetch: vi.fn(),
      removeFavoriteFromList: vi.fn().mockResolvedValue(true),
    });

    renderPage();

    fireEvent.click(
      screen.getByRole('button', {
        name: /quitar a roberto sánchez de favoritos/i,
      }),
    );

    expect(
      await screen.findByText(/Quitaste a Roberto Sánchez de favoritos/i),
    ).toBeInTheDocument();
  });
});

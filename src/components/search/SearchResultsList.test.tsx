import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfessionalSummaryItem } from '../../types/search';
import { SearchResultsList } from './SearchResultsList';

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

describe('SearchResultsList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createItem = (id: string, name: string): ProfessionalSummaryItem => ({
    id,
    fullName: name,
    profileImageUrl: null,
    trades: [{ code: 'PLOMERIA', name: 'Plomería' }],
    specialties: [],
    averageRating: 4.8,
    reviewsCount: 10,
    visitCost: 15000,
    hasDocument: true,
    isVerified: true,
  });

  it('muestra estado de carga mientras isLoading es true', () => {
    render(
      <SearchResultsList
        professionals={[]}
        isLoading={true}
        isLoadingMore={false}
        hasNext={false}
        totalElements={0}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.getByRole('status', { name: 'Cargando resultados de búsqueda' })).toBeInTheDocument();
    expect(screen.queryByText('No encontramos profesionales')).not.toBeInTheDocument();
  });

  it('muestra estado vacío cuando professionals está vacío y no está cargando', () => {
    render(
      <SearchResultsList
        professionals={[]}
        isLoading={false}
        isLoadingMore={false}
        hasNext={false}
        totalElements={0}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.getByText('No encontramos profesionales')).toBeInTheDocument();
    expect(
      screen.getByText(
        'No encontramos profesionales para tu búsqueda. Intentá con otra categoría o ajustá los filtros.',
      ),
    ).toBeInTheDocument();
  });

  it('renderiza tarjetas y contador cuando hay resultados', () => {
    const list = [createItem('1', 'Mariano Rodríguez'), createItem('2', 'Ana Gómez')];

    render(
      <SearchResultsList
        professionals={list}
        isLoading={false}
        isLoadingMore={false}
        hasNext={false}
        totalElements={2}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.getByText('2 profesionales encontrados')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mariano Rodríguez' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ana Gómez' })).toBeInTheDocument();
  });

  it('muestra botón "Ver más profesionales" cuando hasNext es true y no está cargando más', async () => {
    const user = userEvent.setup();
    const onLoadMore = vi.fn();
    const list = [createItem('1', 'Mariano Rodríguez')];

    render(
      <SearchResultsList
        professionals={list}
        isLoading={false}
        isLoadingMore={false}
        hasNext={true}
        totalElements={15}
        onLoadMore={onLoadMore}
      />,
    );

    const button = screen.getByRole('button', { name: 'Ver más profesionales' });
    expect(button).toBeInTheDocument();

    await user.click(button);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('no muestra botón "Ver más profesionales" cuando hasNext es false', () => {
    const list = [createItem('1', 'Mariano Rodríguez')];

    render(
      <SearchResultsList
        professionals={list}
        isLoading={false}
        isLoadingMore={false}
        hasNext={false}
        totalElements={1}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Ver más profesionales' })).not.toBeInTheDocument();
  });

  it('muestra indicador de carga incremental cuando isLoadingMore es true y oculta el botón', () => {
    const list = [createItem('1', 'Mariano Rodríguez')];

    render(
      <SearchResultsList
        professionals={list}
        isLoading={false}
        isLoadingMore={true}
        hasNext={true}
        totalElements={15}
        onLoadMore={vi.fn()}
      />,
    );

    expect(screen.getByRole('status', { name: 'Cargando más profesionales' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver más profesionales' })).not.toBeInTheDocument();
  });
});

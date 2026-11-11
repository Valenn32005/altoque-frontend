import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FavoriteCard } from './FavoriteCard';
import type { FavoriteProfessionalItem } from '../../types/favorites';

const mockProfessional: FavoriteProfessionalItem = {
  id: 'prof-42',
  fullName: 'Lucía Fernández',
  profileImageUrl: null,
  trades: [
    { id: 1, name: 'Pintura' },
    { id: 2, name: 'Empapelado' },
  ],
  ratingSummary: {
    averageRating: 4.8,
    totalReviews: 18,
    hasReviews: true,
  },
  zoneCoverage: 'Caballito, Almagro',
};

describe('FavoriteCard', () => {
  it('muestra datos completos del profesional y enlace al perfil', () => {
    render(
      <MemoryRouter>
        <FavoriteCard professional={mockProfessional} onRemove={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Lucía Fernández')).toBeInTheDocument();
    expect(screen.getByText('Pintura')).toBeInTheDocument();
    expect(screen.getByText('Empapelado')).toBeInTheDocument();
    expect(screen.getByText('Caballito, Almagro')).toBeInTheDocument();
    expect(screen.getByText('4,8')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /calificación 4,8 de 5/i }),
    ).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /lucía fernández/i });
    expect(link).toHaveAttribute('href', '/profesionales/prof-42');
  });

  it('invoca onRemove con el id del profesional al presionar el botón quitar', () => {
    const handleRemove = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <FavoriteCard professional={mockProfessional} onRemove={handleRemove} />
      </MemoryRouter>,
    );

    const removeButton = screen.getByRole('button', {
      name: /quitar a lucía fernández de favoritos/i,
    });
    fireEvent.click(removeButton);

    expect(handleRemove).toHaveBeenCalledWith('prof-42');
  });

  it('deshabilita el botón de quitar cuando isRemoving es true', () => {
    render(
      <MemoryRouter>
        <FavoriteCard
          professional={mockProfessional}
          onRemove={vi.fn()}
          isRemoving={true}
        />
      </MemoryRouter>,
    );

    const removeButton = screen.getByRole('button', {
      name: /quitar a lucía fernández de favoritos/i,
    });
    expect(removeButton).toBeDisabled();
    expect(removeButton).toHaveAttribute('aria-busy', 'true');
  });
});

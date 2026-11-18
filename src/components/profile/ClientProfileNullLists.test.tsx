import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClientRatingSummary } from './ClientRatingSummary';
import { ClientReviewsList } from './ClientReviewsList';

describe('perfil del cliente con listas null del backend', () => {
  it('ClientRatingSummary no se rompe con ratingDistribution null', () => {
    render(<ClientRatingSummary averageRating={0} totalReviewsCount={0} ratingDistribution={null} />);
    expect(screen.getByText('Este cliente todavía no tiene calificaciones.')).toBeInTheDocument();
  });

  it('ClientReviewsList no se rompe con reviews null', () => {
    expect(() => render(<ClientReviewsList reviews={null} totalReviewsCount={0} />)).not.toThrow();
  });
});

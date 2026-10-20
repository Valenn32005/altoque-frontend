import { fireEvent, render, screen } from '@testing-library/react';
import { ReviewsList } from './ReviewsList';
import { ReviewCard } from './ReviewCard';
import type { RatingSummary, Review } from '../../types/professional';

const SHORT_COMMENT =
  'Excelente trabajo, puntual y muy profesional reparando la fuga de gas.';

const review: Review = {
  id: '11111111-2222-3333-4444-555555555555',
  clientName: 'Gonzalo P.',
  rating: 5,
  comment: SHORT_COMMENT,
  serviceCategory: 'Gasista Matriculado',
  createdAt: '2026-10-14T15:30:00Z',
};

const ratingSummary: RatingSummary = {
  averageRating: 4.8,
  totalReviews: 34,
  hasReviews: true,
};

describe('ReviewsList', () => {
  it('renderiza las reseñas recibidas', () => {
    render(<ReviewsList reviews={[review]} ratingSummary={ratingSummary} />);

    expect(screen.getByText('Gonzalo P.')).toBeInTheDocument();
    expect(screen.getByText(SHORT_COMMENT)).toBeInTheDocument();
    expect(screen.getByText('Gasista Matriculado')).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay reseñas', () => {
    render(
      <ReviewsList
        reviews={[]}
        ratingSummary={{ averageRating: null, totalReviews: 0, hasReviews: false }}
      />,
    );

    expect(
      screen.getByText('Profesional sin calificaciones registradas'),
    ).toBeInTheDocument();
  });
});

describe('ReviewCard', () => {
  it('trunca comentarios extensos y permite ver más y ver menos', () => {
    const longComment = 'a'.repeat(300);
    render(<ReviewCard review={{ ...review, comment: longComment }} />);

    expect(screen.queryByText(longComment)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver más' }));
    expect(screen.getByText(longComment)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver menos' }));
    expect(screen.queryByText(longComment)).not.toBeInTheDocument();
  });

  it('no trunca comentarios cortos', () => {
    render(<ReviewCard review={review} />);

    expect(screen.getByText(SHORT_COMMENT)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver más' })).not.toBeInTheDocument();
  });
});

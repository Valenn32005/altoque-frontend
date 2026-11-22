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

function buildReviews(count: number): Review[] {
  return Array.from({ length: count }, (_, index) => ({
    ...review,
    id: `review-${index}`,
    clientName: `Cliente ${index + 1}`,
  }));
}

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

  it('muestra solo las últimas 5 reseñas y despliega el resto con "Ver más opiniones"', () => {
    render(
      <ReviewsList reviews={buildReviews(8)} ratingSummary={ratingSummary} />,
    );

    // Solo las 5 más recientes son visibles al ingreso.
    expect(screen.getAllByText(/Cliente \d/)).toHaveLength(5);
    expect(screen.queryByText('Cliente 8')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver más opiniones' }));

    expect(screen.getAllByText(/Cliente \d/)).toHaveLength(8);
    expect(screen.getByText('Cliente 8')).toBeInTheDocument();
  });

  it('permite plegar nuevamente con "Ver menos opiniones"', () => {
    render(
      <ReviewsList reviews={buildReviews(6)} ratingSummary={ratingSummary} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ver más opiniones' }));
    expect(screen.getAllByText(/Cliente \d/)).toHaveLength(6);

    fireEvent.click(screen.getByRole('button', { name: 'Ver menos opiniones' }));
    expect(screen.getAllByText(/Cliente \d/)).toHaveLength(5);
  });

  it('no muestra el botón cuando hay 5 reseñas o menos', () => {
    render(<ReviewsList reviews={buildReviews(5)} ratingSummary={ratingSummary} />);

    expect(screen.queryByRole('button', { name: 'Ver más opiniones' })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Cliente \d/)).toHaveLength(5);
  });

  it('indica cuando el backend recortó el histórico a las últimas 50', () => {
    render(
      <ReviewsList
        reviews={buildReviews(50)}
        ratingSummary={{ averageRating: 4.5, totalReviews: 71, hasReviews: true }}
      />,
    );

    expect(screen.getByText((_, el) => el?.textContent === '71 opiniones' && el?.tagName === 'SPAN')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ver más opiniones' }));
    expect(
      screen.getByText('Mostrando las últimas 50 de 71'),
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

describe('estrellas de las opiniones', () => {
  it('se muestran en dorado (warning) y no en el color de rol', () => {
    const { container } = render(<ReviewCard review={review} />);
    const stars = container.querySelector('svg')?.parentElement;
    expect(stars?.className).toContain('text-brand-warning');
    expect(stars?.className).not.toMatch(/brand-(green|blue)/);
  });
});

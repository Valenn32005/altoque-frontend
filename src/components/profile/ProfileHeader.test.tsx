import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ProfileHeader } from './ProfileHeader';
import type { RatingSummary, Trade } from '../../types/professional';

vi.mock('../reports/ReportUserButton', () => ({
  ReportUserButton: vi.fn(({ target, targetFullName }) => (
    <button type="button" data-testid="report-user-btn">
      Reportar {targetFullName} ({target.professionalId})
    </button>
  )),
}));

vi.mock('./FavoriteButton', () => ({
  FavoriteButton: vi.fn(() => <button type="button">Fav</button>),
}));

const trades: readonly Trade[] = [
  { id: 'e0a7f14b-7cb8-479e-a89e-436449191d8e', name: 'Gasista Matriculado' },
  { id: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d', name: 'Plomería' },
];

const ratingSummary: RatingSummary = {
  averageRating: 4.8,
  totalReviews: 34,
  hasReviews: true,
};

describe('ProfileHeader', () => {
  it('muestra el nombre, iniciales, oficios y reputación', () => {
    render(
      <ProfileHeader
        fullName="Mariano Rodríguez"
        profileImageUrl={null}
        trades={trades}
        ratingSummary={ratingSummary}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Mariano Rodríguez' })).toBeInTheDocument();
    expect(screen.getByLabelText('Avatar de Mariano Rodríguez')).toHaveTextContent('MR');
    expect(screen.getByText('Gasista Matriculado')).toBeInTheDocument();
    expect(screen.getByText('Plomería')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText(/34 reseñas/)).toBeInTheDocument();
  });

  it('muestra la foto de perfil cuando existe', () => {
    render(
      <ProfileHeader
        fullName="Mariano Rodríguez"
        profileImageUrl="https://cdn.altoque.com/avatars/mariano.jpg"
        trades={trades}
        ratingSummary={ratingSummary}
      />,
    );

    expect(screen.getByAltText('Foto de perfil de Mariano Rodríguez')).toBeInTheDocument();
  });

  it('informa cuando no hay calificaciones', () => {
    render(
      <ProfileHeader
        fullName="Federico Gómez"
        profileImageUrl={null}
        trades={[]}
        ratingSummary={{ averageRating: null, totalReviews: 0, hasReviews: false }}
      />,
    );

    expect(screen.getByText('Sin calificaciones registradas')).toBeInTheDocument();
  });

  it('invoca las acciones de volver y contactar', () => {
    const onBackClick = vi.fn();
    const onContactClick = vi.fn();

    render(
      <ProfileHeader
        fullName="Mariano Rodríguez"
        profileImageUrl={null}
        trades={trades}
        ratingSummary={ratingSummary}
        onBackClick={onBackClick}
        onContactClick={onContactClick}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    fireEvent.click(screen.getByRole('button', { name: 'Contactar' }));

    expect(onBackClick).toHaveBeenCalledTimes(1);
    expect(onContactClick).toHaveBeenCalledTimes(1);
  });

  it('renderiza ReportUserButton cuando se proporciona professionalId', () => {
    render(
      <ProfileHeader
        professionalId="prof-123"
        fullName="Mariano Rodríguez"
        profileImageUrl={null}
        trades={trades}
        ratingSummary={ratingSummary}
      />,
    );

    expect(screen.getByTestId('report-user-btn')).toBeInTheDocument();
    expect(screen.getByText('Reportar Mariano Rodríguez (prof-123)')).toBeInTheDocument();
  });

  it.each([
    [true, true],
    [false, false],
    [null, false],
    [undefined, false],
  ])('badge de identidad con identityVerified=%s', (value, visible) => {
    render(
      <ProfileHeader
        fullName="Mariano Rodríguez"
        profileImageUrl={null}
        trades={trades}
        ratingSummary={ratingSummary}
        identityVerified={value}
      />,
    );
    expect(Boolean(screen.queryByLabelText('Cuenta con identidad verificada'))).toBe(visible);
  });
});

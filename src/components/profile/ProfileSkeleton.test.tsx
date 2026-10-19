import { render, screen } from '@testing-library/react';
import { ProfileSkeleton } from './ProfileSkeleton';

describe('ProfileSkeleton', () => {
  it('expone un estado de carga accesible', () => {
    render(<ProfileSkeleton />);

    expect(
      screen.getByRole('status', { name: 'Cargando perfil del profesional' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('profile-skeleton')).toBeInTheDocument();
  });
});

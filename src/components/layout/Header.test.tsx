import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Header } from './Header';

describe('Header', () => {
  it('ofrece únicamente el acceso “Crear cuenta” al selector de rol', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole('link', { name: 'Registrarme como profesional' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Soy profesional')).not.toBeInTheDocument();

    const client = screen.getByRole('link', { name: 'Crear cuenta' });
    expect(client).toHaveAttribute('href', '/registro');
  });
});

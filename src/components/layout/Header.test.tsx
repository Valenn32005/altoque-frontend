import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Header } from './Header';

describe('Header', () => {
  it('ofrece el acceso al registro profesional y conserva el de cliente', () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    const professional = screen.getByRole('link', {
      name: 'Registrarme como profesional',
    });
    expect(professional).toHaveTextContent('Soy profesional');
    expect(professional).toHaveAttribute('href', '/registro/profesional');

    const client = screen.getByRole('link', { name: 'Crear cuenta' });
    expect(client).toHaveAttribute('href', '/registro');
  });
});

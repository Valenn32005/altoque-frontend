import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './Footer';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

function renderFooter() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Footer />} />
        <Route path={TERMS_AND_CONDITIONS_PATH} element={<p>marcador-terminos</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Footer', () => {
  it('se renderiza en el flujo del layout sin superponerse al contenido', () => {
    renderFooter();

    const footer = screen.getByRole('contentinfo');
    expect(footer.className).not.toContain('fixed');
    expect(footer.className).toContain('flex-shrink-0');
  });

  it('renderiza el enlace a Términos y Condiciones con la ruta correcta', () => {
    renderFooter();

    const link = screen.getByRole('link', { name: 'Términos y Condiciones' });
    expect(link).toHaveAttribute('href', TERMS_AND_CONDITIONS_PATH);
  });

  it('navega a la vista de Términos y Condiciones al hacer clic', async () => {
    const user = userEvent.setup();
    renderFooter();

    await user.click(screen.getByRole('link', { name: 'Términos y Condiciones' }));

    expect(screen.getByText('marcador-terminos')).toBeInTheDocument();
  });

  it('no incluye la leyenda de datos de ejemplo', () => {
    renderFooter();

    expect(screen.queryByText(/ejemplo/i)).not.toBeInTheDocument();
    expect(
      screen.getByText('AlToque · Del boca a boca a encontrar, al toque, quién te lo resuelve.'),
    ).toBeInTheDocument();
  });
});

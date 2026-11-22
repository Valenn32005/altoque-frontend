import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Footer } from './Footer';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';

vi.mock('../../hooks/useAuth', () => ({ useAuth: vi.fn() }));

function mockAuth(isAuthenticated: boolean, role?: string) {
  vi.mocked(useAuth).mockReturnValue({
    isAuthenticated,
    user: role === undefined ? null : { role },
  } as unknown as ReturnType<typeof useAuth>);
}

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
  beforeEach(() => mockAuth(false));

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

  it('muestra el botón Reportar un problema junto a Términos solo con sesión iniciada y abre el modal', async () => {
    const user = userEvent.setup();
    renderFooter();
    expect(screen.queryByRole('button', { name: 'Reportar un problema' })).not.toBeInTheDocument();

    mockAuth(true);
    renderFooter();
    await user.click(screen.getByRole('button', { name: 'Reportar un problema' }));
    expect(screen.getByRole('dialog', { name: 'Reportar un problema' })).toBeInTheDocument();
  });

  describe('colores por rol de los enlaces', () => {
    it('el cliente ve "Reportar un problema" y "Términos y Condiciones" en verde', () => {
      mockAuth(true, 'CLIENT');
      renderFooter();

      for (const element of [
        screen.getByRole('button', { name: 'Reportar un problema' }),
        screen.getByRole('link', { name: 'Términos y Condiciones' }),
      ]) {
        expect(element.className).toMatch(/text-brand-green/);
        expect(element.className).not.toMatch(/blue/);
      }
    });

    it('el profesional y el público conservan el azul de marca', () => {
      mockAuth(true, 'PROFESSIONAL');
      const professional = renderFooter();
      expect(screen.getByRole('link', { name: 'Términos y Condiciones' }).className).toMatch(/text-brand-blue/);
      expect(screen.getByRole('button', { name: 'Reportar un problema' }).className).toMatch(/text-brand-blue/);
      professional.unmount();

      mockAuth(false);
      renderFooter();
      expect(screen.getByRole('link', { name: 'Términos y Condiciones' }).className).toMatch(/text-brand-blue/);
    });
  });
});

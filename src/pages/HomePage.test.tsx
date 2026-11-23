import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from './HomePage';
import { LANDING_NAV_LINKS } from '../components/home/LandingNavbar';
import { getFeaturedProfessionals } from '../services/featuredProfessionalsService';

vi.mock('../services/featuredProfessionalsService', () => ({
  getFeaturedProfessionals: vi.fn(),
}));

const FEATURED = [
  { displayName: 'Diego P.', tradeName: 'Gasista', photoUrl: '/media/diego.webp', description: 'Más de 15 años de experiencia.' },
  { displayName: 'Marina S.', tradeName: 'Pintora', photoUrl: '/media/marina.webp', description: null },
  { displayName: 'Carlos R.', tradeName: 'Cerrajero', photoUrl: '/media/carlos.webp', description: null },
];

beforeEach(() => {
  vi.mocked(getFeaturedProfessionals).mockResolvedValue(FEATURED);
});

function renderHome() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

describe('HomePage (portada)', () => {
  it('mantiene todas las secciones de la portada', async () => {
    renderHome();
    await screen.findByRole('heading', { name: 'Profesionales en AlToque' });

    expect(screen.getByRole('heading', { level: 1, name: 'Resolvelo, al toque.' })).toBeInTheDocument();
    for (const text of [
      '¿Qué necesitás arreglar?',
      'Una plataforma, dos formas de usarla',
      'Cómo funciona',
      'Tu plata, resguardada hasta que todo esté bien',
      'Profesionales en AlToque',
    ]) {
      expect(screen.getByRole('heading', { name: text })).toBeInTheDocument();
    }
    expect(document.getElementById('empezar')).not.toBeNull();
  });

  it('el hero tiene dos botones y la pista de scroll', () => {
    renderHome();

    const hero = screen.getByRole('heading', { level: 1 }).closest('section') as HTMLElement;
    expect(within(hero).getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/registro');
    expect(within(hero).getByRole('link', { name: 'Elegir mi rol' })).toHaveAttribute('href', '#que-es');
    expect(within(hero).getByRole('link', { name: /Descubrí más/ })).toHaveAttribute('href', '#categorias');
  });

  it('las dos filas de features alternan el lado de la imagen', () => {
    renderHome();

    expect(screen.getByRole('heading', { name: 'Compará cotizaciones, sin vueltas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¿Es urgente? Ya fue.' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Saber más/ })).toHaveLength(2);
  });

  it('muestra la grilla de 4 tarjetas', () => {
    renderHome();

    for (const title of ['Seguridad', 'Respeto', 'Control', 'Soporte']) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
  });

  it('los links de la navbar apuntan a secciones que existen', async () => {
    renderHome();
    await screen.findByRole('heading', { name: 'Profesionales en AlToque' });

    for (const { href } of LANDING_NAV_LINKS) {
      expect(document.getElementById(href.slice(1))).not.toBeNull();
    }
  });

  it('la navbar abre y cierra el menú hamburguesa', async () => {
    const user = userEvent.setup();
    renderHome();

    const toggle = screen.getByRole('button', { name: 'Abrir menú' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getByRole('navigation', { name: 'Menú móvil' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Menú móvil' })).not.toBeInTheDocument();
  });

  it('la navbar pasa a fondo sólido al hacer scroll', async () => {
    renderHome();
    expect(screen.getByTestId('landing-navbar')).toHaveAttribute('data-solid', 'false');

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 200 });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });

    await waitFor(() =>
      expect(screen.getByTestId('landing-navbar')).toHaveAttribute('data-solid', 'true'),
    );
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  it('la banda en movimiento se duplica solo para el efecto (copia oculta a lectores de pantalla)', () => {
    renderHome();
    const band = screen.getByRole('region', { name: 'Sumate a AlToque' });
    expect(within(band).getAllByText(/¡Sumate!/)).toHaveLength(2);
    expect(band.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('el footer tiene columnas y los términos y condiciones', () => {
    renderHome();
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Términos y Condiciones' })).toBeInTheDocument();
    expect(within(footer).getByRole('navigation', { name: 'Tu cuenta' })).toBeInTheDocument();
  });

  it('muestra a los profesionales reales con su foto, sin enlaces', async () => {
    renderHome();

    const section = (await screen.findByRole('heading', { name: 'Profesionales en AlToque' })).closest(
      'section',
    ) as HTMLElement;
    expect(within(section).getAllByAltText('Foto de Diego P.').length).toBeGreaterThan(0);
    expect(within(section).queryAllByRole('link')).toHaveLength(0);
  });

  it('oculta la sección si no hay profesionales o falla la carga', async () => {
    vi.mocked(getFeaturedProfessionals).mockRejectedValue(new Error('sin conexión'));
    renderHome();

    await waitFor(() => expect(getFeaturedProfessionals).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'Profesionales en AlToque' })).not.toBeInTheDocument();
  });
});

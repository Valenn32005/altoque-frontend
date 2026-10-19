import { render, screen } from '@testing-library/react';
import { beforeEach, vi } from 'vitest';
import App from './App';

vi.mock('./services/health', () => ({
  healthService: {
    getHealthStatus: vi.fn().mockResolvedValue({
      status: 'UP',
      timestamp: '2026-10-15T22:30:00Z',
      version: '1.0.0',
      components: { database: { status: 'UP' } },
    }),
  },
}));

vi.mock('./services/professionalService', () => ({
  professionalService: {
    getProfessionalProfile: vi.fn().mockResolvedValue({
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      fullName: 'Mariano Rodríguez',
      profileImageUrl: null,
      trades: [],
      specialties: [],
      credentials: [],
      ratingSummary: { averageRating: null, totalReviews: 0, hasReviews: false },
      recentReviews: [],
      portfolio: [],
    }),
  },
}));

describe('App', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('renderiza el header con el branding AlToque', () => {
    render(<App />);
    expect(screen.getByText('AlToque')).toBeInTheDocument();
  });

  it('renderiza el footer', () => {
    render(<App />);
    expect(screen.getByText(/Todos los derechos reservados/)).toBeInTheDocument();
  });

  it('renderiza el hero de bienvenida de HomePage', () => {
    render(<App />);
    expect(screen.getByText('Bienvenido a AlToque')).toBeInTheDocument();
  });

  it('renderiza la sección de diagnóstico del sistema', () => {
    render(<App />);
    expect(screen.getByText('Diagnóstico del Sistema')).toBeInTheDocument();
  });

  it('renderiza el perfil al navegar a /profesionales/:id', async () => {
    window.history.pushState({}, '', '/profesionales/f47ac10b-58cc-4372-a567-0e02b2c3d479');

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Mariano Rodríguez' }),
    ).toBeInTheDocument();
  });

  it('renderiza una página 404 para rutas desconocidas', () => {
    window.history.pushState({}, '', '/ruta-inexistente');

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
  });
});

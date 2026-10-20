import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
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

describe('App', () => {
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
});

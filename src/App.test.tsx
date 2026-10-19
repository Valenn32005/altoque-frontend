import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import App, { AppRoutes } from './App';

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

vi.mock('./services/clientProfile', () => ({
  clientProfileService: {
    isValidUuid: vi.fn().mockReturnValue(true),
    getClientProfile: vi.fn().mockResolvedValue({
      clientId: '8a5c3451-b8f4-4ec5-a0a3-f9382f7cf479',
      fullName: 'Carlos Gómez',
      avatarUrl: null,
      approximateZone: 'Palermo, CABA',
      memberSince: '2026-01-15T00:00:00Z',
      averageRating: 4.8,
      totalReviewsCount: 3,
      totalRequestsCount: 5,
      completedHiringsCount: 4,
      reviews: [],
    }),
  },
  ClientProfileApiError: class extends Error {
    readonly statusCode?: number;
    constructor(message: string, statusCode?: number) {
      super(message);
      this.name = 'ClientProfileApiError';
      this.statusCode = statusCode;
    }
  },
}));

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el header con el branding AlToque', async () => {
    render(<App />);
    expect(screen.getByText('AlToque')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Diagnóstico del Sistema')).toBeInTheDocument();
    });
  });

  it('renderiza el footer', async () => {
    render(<App />);
    expect(screen.getByText(/Todos los derechos reservados/)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Diagnóstico del Sistema')).toBeInTheDocument();
    });
  });

  it('renderiza el hero de bienvenida y la sección de US 32 en HomePage', async () => {
    render(<App />);
    expect(screen.getByText('Bienvenido a AlToque')).toBeInTheDocument();
    expect(
      screen.getByText(/US 32 · Ver Perfil del Cliente/i),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Diagnóstico del Sistema')).toBeInTheDocument();
    });
  });

  it('renderiza la ruta /clients/:clientId con el perfil de cliente', async () => {
    render(
      <MemoryRouter initialEntries={['/clients/8a5c3451-b8f4-4ec5-a0a3-f9382f7cf479']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Carlos Gómez' }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
  });

  it('renderiza la ruta en español /clientes/:clientId con el perfil de cliente', async () => {
    render(
      <MemoryRouter initialEntries={['/clientes/8a5c3451-b8f4-4ec5-a0a3-f9382f7cf479']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Carlos Gómez' }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Palermo, CABA')).toBeInTheDocument();
  });
});

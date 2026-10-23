import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MisSolicitudesPage } from './MisSolicitudesPage';
import { solicitudService } from '../services/solicitudService';
import { ServiceRequestApiError } from '../types/solicitud';
import type { ServiceRequest } from '../types/solicitud';
import { AuthProvider } from '../context/AuthContext';
import { SESSION_STORAGE_KEY } from '../services/apiClient';

vi.mock('../services/solicitudService', () => ({
  solicitudService: {
    create: vi.fn(),
    listMy: vi.fn(),
    getMy: vi.fn(),
    update: vi.fn(),
  },
}));

const mockedListMy = vi.mocked(solicitudService.listMy);

function solicitudOf(
  overrides: Partial<ServiceRequest> & { id: number; title: string },
): ServiceRequest {
  return {
    description: 'Descripción de la solicitud',
    tradeCode: null,
    tradeName: null,
    serviceLocation: 'Palermo, CABA',
    availability: 'Matutino',
    status: 'OPEN',
    photos: [],
    createdAt: '2026-10-23T12:00:00Z',
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/solicitudes']}>
      <AuthProvider>
        <MisSolicitudesPage />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('MisSolicitudesPage (US 17)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 101,
        fullName: 'Carlos Gómez',
        email: 'carlos@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );
    mockedListMy.mockReset();
  });

  it('muestra un mensaje cuando no hay solicitudes y permite ir a publicar', async () => {
    mockedListMy.mockResolvedValueOnce([]);
    renderPage();

    expect(
      await screen.findByText('Todavía no publicaste solicitudes'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /publicar mi primera solicitud/i })).toBeInTheDocument();
  });

  it('lista las solicitudes con su estado y habilita la edición en activas', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' }),
      solicitudOf({ id: 2, title: 'Pintura', status: 'HIRED', tradeName: 'Pintura' }),
    ]);
    renderPage();

    expect(await screen.findByText('Cerradura')).toBeInTheDocument();
    expect(screen.getByText('Pintura')).toBeInTheDocument();

    const badges = screen.getAllByTestId('solicitud-status-badge');
    expect(badges).toHaveLength(2);
    expect(badges[0]).toHaveTextContent('Abierta');
    expect(badges[1]).toHaveTextContent('Con cotización aceptada');

    const editLinks = screen.getAllByRole('link', { name: 'Editar' });
    expect(editLinks[0]).toHaveAttribute('href', '/solicitudes/1/editar');
    expect(editLinks[1]).not.toHaveAttribute('href', '/solicitudes/2/editar');

    expect(screen.getAllByTestId('not-editable-hint')).toHaveLength(1);
  });

  it('muestra el error del backend con opción de reintentar', async () => {
    mockedListMy.mockRejectedValueOnce(
      new ServiceRequestApiError('No se pudo conectar con el servidor.', 'NETWORK_ERROR', undefined, true),
    );
    renderPage();

    expect(
      await screen.findByText('No se pudo conectar con el servidor.'),
    ).toBeInTheDocument();

    mockedListMy.mockResolvedValueOnce([]);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(
      await screen.findByText('Todavía no publicaste solicitudes'),
    ).toBeInTheDocument();
  });

  it('muestra estado de carga inicial', () => {
    mockedListMy.mockReturnValue(
      new Promise(() => {
        /* pendiente */
      }),
    );

    renderPage();

    expect(screen.getByText('Cargando tus solicitudes...')).toBeInTheDocument();
  });
});

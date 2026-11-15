import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clientWorkHistoryService } from '../services/clientWorkHistoryService';
import type { PagedClientWorkHistoryDTO } from '../types/clientWorkHistory';
import { ClientWorkHistoryPage } from './ClientWorkHistoryPage';

vi.mock('../services/clientWorkHistoryService', () => ({
  clientWorkHistoryService: {
    getWorkHistory: vi.fn(),
  },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 2, role: 'CLIENT', name: 'Lucía Fernández' },
    isAuthenticated: true,
    activeRole: 'CLIENT',
    isClient: true,
    isProfessional: false,
    isAdmin: false,
    logout: vi.fn(),
  }),
}));

const mockedGetWorkHistory = vi.mocked(clientWorkHistoryService.getWorkHistory);

const completedPage: PagedClientWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2075,
      title: 'Instalación de estantería',
      description: 'Armado y fijación de estantería en living.',
      professionalName: 'Carolina Díaz',
      status: 'COMPLETED',
      workDate: '2026-11-12',
      paymentId: 890,
    },
    {
      serviceRequestId: 2072,
      title: 'Fuga de agua en cocina',
      description: 'Reparación de caño y revisión de canillas.',
      professionalName: 'Carlos Gómez',
      status: 'COMPLETED',
      workDate: '2026-11-08',
      paymentId: 881,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

describe('ClientWorkHistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetWorkHistory.mockResolvedValue(completedPage);
  });

  it('renderiza el título, subtítulo y contador de trabajos completados', async () => {
    render(
      <MemoryRouter>
        <ClientWorkHistoryPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Historial de trabajos' })).toBeInTheDocument();
    expect(
      screen.getByText(/Revisá los trabajos finalizados y accedé al pago de cada uno/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/2 trabajos completados/i)).toBeInTheDocument();
    });

    expect(screen.getByText('Instalación de estantería')).toBeInTheDocument();
    expect(screen.getByText('Fuga de agua en cocina')).toBeInTheDocument();
    expect(screen.getAllByText('#SRV-2075').length).toBeGreaterThan(0);
    expect(screen.getAllByText('#SRV-2072').length).toBeGreaterThan(0);
  });

  it('abre el modal de filtrado al hacer clic en "Cambiar período"', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ClientWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Instalación de estantería')).toBeInTheDocument();
    });

    const changePeriodButton = screen.getByRole('button', { name: /Cambiar período/i });
    await user.click(changePeriodButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('¿Qué período querés consultar?')).toBeInTheDocument();
  });

  it('muestra estado vacío cuando no hay trabajos y permite restablecer el mes', async () => {
    mockedGetWorkHistory.mockResolvedValue({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });

    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ClientWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('No hay trabajos en este período')).toBeInTheDocument();
    });

    const resetButton = screen.getByRole('button', { name: /Restablecer este mes/i });
    expect(resetButton).toBeInTheDocument();
    await user.click(resetButton);

    expect(mockedGetWorkHistory).toHaveBeenCalled();
  });

  it('muestra estado de error y permite reintentar la carga', async () => {
    mockedGetWorkHistory.mockRejectedValueOnce(new Error('Connection lost'));

    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ClientWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('No pudimos cargar tu historial')).toBeInTheDocument();
    });

    mockedGetWorkHistory.mockResolvedValue(completedPage);

    const retryButton = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Instalación de estantería')).toBeInTheDocument();
    });
  });

  it('muestra controles de paginación cuando hay más de una página', async () => {
    mockedGetWorkHistory.mockResolvedValue({
      ...completedPage,
      totalElements: 40,
      totalPages: 2,
    });

    render(
      <MemoryRouter>
        <ClientWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Instalación de estantería')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Anterior/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Siguiente/i })).toBeEnabled();
  });
});

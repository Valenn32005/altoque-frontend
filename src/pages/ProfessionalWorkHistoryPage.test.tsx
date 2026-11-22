import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { workHistoryService } from '../services/workHistoryService';
import type { PagedProfessionalWorkHistoryDTO } from '../types/workHistory';
import { ProfessionalWorkHistoryPage } from './ProfessionalWorkHistoryPage';

vi.mock('../services/workHistoryService', () => ({
  workHistoryService: {
    getWorkHistory: vi.fn(),
    getFinancialSummary: vi.fn(),
  },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 1, role: 'PROFESSIONAL', name: 'Nicolás Herrera' },
    isAuthenticated: true,
    activeRole: 'PROFESSIONAL',
    isClient: false,
    isProfessional: true,
    isAdmin: false,
    logout: vi.fn(),
  }),
}));

const mockedGetWorkHistory = vi.mocked(workHistoryService.getWorkHistory);

const completedPage: PagedProfessionalWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2045,
      title: 'Cambio de válvula de agua',
      description: 'Reemplazo de válvula y ajuste de presión.',
      clientName: 'Ana López',
      status: 'COMPLETED',
      workDate: '2026-11-10',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2038,
      title: 'Destapación de pileta',
      description: 'Limpieza de sifón y desobstrucción del desagüe.',
      clientName: 'Diego Pérez',
      status: 'COMPLETED',
      workDate: '2026-11-08',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2029,
      title: 'Reparación de termotanque',
      description: 'Cambio de resistencia y prueba de funcionamiento.',
      clientName: 'Sofía Méndez',
      status: 'COMPLETED',
      workDate: '2026-11-03',
      hasFinancialSummary: true,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 3,
  totalPages: 1,
};

describe('ProfessionalWorkHistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetWorkHistory.mockResolvedValue(completedPage);
  });

  it('muestra un único listado con los trabajos completados y su contador', async () => {
    render(
      <MemoryRouter>
        <ProfessionalWorkHistoryPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Historial de trabajos')).toBeInTheDocument();
    expect(
      screen.getByText(/Seguí tus servicios y accedé al detalle de cada liquidación/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Cambio de válvula de agua')).toBeInTheDocument();
    });

    expect(screen.getByText('3 trabajos completados')).toBeInTheDocument();
    expect(screen.getByText('Destapación de pileta')).toBeInTheDocument();
    expect(screen.getByText('Reparación de termotanque')).toBeInTheDocument();

    // Sin pestañas de estado (enmienda 2026-11-15): lista única.
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    // Ningún trabajo En curso aparece en el listado.
    expect(screen.queryByText('Instalación de grifería')).not.toBeInTheDocument();

    // Enmienda 2 (2026-11-15): sin filtro de estado; el backend lista los
    // terminados (COMPLETED + CLOSED).
    expect(mockedGetWorkHistory).toHaveBeenCalledWith(
      expect.not.objectContaining({ status: expect.anything() }),
    );
    expect(mockedGetWorkHistory).toHaveBeenCalledWith(
      expect.objectContaining({ page: 0 }),
    );
  });

  it('abre el modal de filtrado al hacer clic en "Cambiar período"', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProfessionalWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cambio de válvula de agua')).toBeInTheDocument();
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
        <ProfessionalWorkHistoryPage />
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
        <ProfessionalWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('No pudimos cargar tu historial')).toBeInTheDocument();
    });

    mockedGetWorkHistory.mockResolvedValue(completedPage);

    const retryButton = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Cambio de válvula de agua')).toBeInTheDocument();
    });
  });

  it('el profesional conserva el azul de marca en "Cambiar período", el modal y el estado de error', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ProfessionalWorkHistoryPage />
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: /Cambiar período/i })).toBeInTheDocument());

    const changePeriod = screen.getByRole('button', { name: /Cambiar período/i });
    expect(changePeriod.className).toMatch(/text-brand-blue/);
    await user.click(changePeriod);
    expect(screen.getByRole('button', { name: 'Aplicar período' }).className).toMatch(/bg-brand-blue/);
    expect(screen.getByRole('button', { name: 'Aplicar período' }).className).not.toMatch(/green/);
  });
});

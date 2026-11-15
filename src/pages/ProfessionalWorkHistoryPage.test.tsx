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

const hiredPage: PagedProfessionalWorkHistoryDTO = {
  content: [
    {
      serviceRequestId: 2072,
      title: 'Instalación de grifería',
      description: 'Colocación de grifería monocomando en cocina.',
      clientName: 'Martín Ríos',
      status: 'HIRED',
      workDate: '2026-11-13',
      hasFinancialSummary: true,
    },
    {
      serviceRequestId: 2080,
      title: 'Revisión de calefón',
      description: 'Diagnóstico de encendido y control de seguridad.',
      clientName: 'Lucía Torres',
      status: 'HIRED',
      workDate: '2026-11-14',
      hasFinancialSummary: true,
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
};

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
    mockedGetWorkHistory.mockImplementation(async (params) => {
      if (params?.status === 'HIRED') return hiredPage;
      if (params?.status === 'COMPLETED') return completedPage;
      return hiredPage;
    });
  });

  it('renderiza el título, subtítulo y pestañas con contadores', async () => {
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
      expect(screen.getByRole('tab', { name: /En curso \(2\)/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /Completados \(3\)/i })).toBeInTheDocument();
    });

    expect(screen.getByText('Instalación de grifería')).toBeInTheDocument();
    expect(screen.getByText('Revisión de calefón')).toBeInTheDocument();
  });

  it('permite alternar entre pestañas y actualiza los ítems visibles', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProfessionalWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Instalación de grifería')).toBeInTheDocument();
    });

    const completedTab = screen.getByRole('tab', { name: /Completados \(3\)/i });
    await user.click(completedTab);

    await waitFor(() => {
      expect(screen.getByText('Cambio de válvula de agua')).toBeInTheDocument();
      expect(screen.getByText('Destapación de pileta')).toBeInTheDocument();
      expect(screen.getByText('Reparación de termotanque')).toBeInTheDocument();
    });

    expect(screen.queryByText('Instalación de grifería')).not.toBeInTheDocument();
  });

  it('abre el modal de filtrado al hacer clic en "Cambiar período"', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProfessionalWorkHistoryPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Instalación de grifería')).toBeInTheDocument();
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

    mockedGetWorkHistory.mockResolvedValue(hiredPage);

    const retryButton = screen.getByRole('button', { name: /Reintentar/i });
    await user.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Instalación de grifería')).toBeInTheDocument();
    });
  });
});

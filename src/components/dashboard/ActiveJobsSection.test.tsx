import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveJobsSection } from './ActiveJobsSection';
import { useMisSolicitudes } from '../../hooks/useMisSolicitudes';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';

vi.mock('../../hooks/useMisSolicitudes', () => ({
  useMisSolicitudes: vi.fn(),
}));

vi.mock('../../hooks/useProfessionalQuotations', () => ({
  useProfessionalQuotations: vi.fn(),
}));

const mockedUseMisSolicitudes = vi.mocked(useMisSolicitudes);
const mockedUseProfessionalQuotations = vi.mocked(useProfessionalQuotations);

function renderSection(isProfessional: boolean) {
  return render(
    <MemoryRouter>
      <ActiveJobsSection isProfessional={isProfessional} />
    </MemoryRouter>,
  );
}

describe('ActiveJobsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseMisSolicitudes.mockReturnValue({
      status: 'success',
      requests: [],
      error: null,
      reload: vi.fn(),
    });
    mockedUseProfessionalQuotations.mockReturnValue({
      quotations: [],
      pagination: null,
      filter: 'ACCEPTED',
      setFilter: vi.fn(),
      setPage: vi.fn(),
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it('muestra solo los trabajos contratados del cliente', () => {
    mockedUseMisSolicitudes.mockReturnValue({
      status: 'success',
      requests: [
        {
          id: 1,
          title: 'Arreglo contratado',
          description: 'Descripción',
          tradeCode: 'PLOMERIA',
          tradeName: 'Plomería',
          serviceLocation: 'Caballito',
          availability: null,
          status: 'HIRED',
          photos: [],
          createdAt: '2026-11-04T10:00:00Z',
          cancelReason: null,
          cancelledAt: null,
        },
        {
          id: 2,
          title: 'Solicitud sin contratar',
          description: 'Descripción',
          tradeCode: 'PLOMERIA',
          tradeName: 'Plomería',
          serviceLocation: 'Caballito',
          availability: null,
          status: 'OPEN',
          photos: [],
          createdAt: '2026-11-04T10:00:00Z',
          cancelReason: null,
          cancelledAt: null,
        },
      ],
      error: null,
      reload: vi.fn(),
    });

    renderSection(false);

    expect(screen.getByText('Arreglo contratado')).toBeInTheDocument();
    expect(screen.queryByText('Solicitud sin contratar')).not.toBeInTheDocument();
  });

  it('muestra las cotizaciones aceptadas del profesional como trabajos activos', () => {
    mockedUseProfessionalQuotations.mockReturnValue({
      quotations: [
        {
          id: 5,
          amount: 25000,
          estimatedMinutes: 60,
          status: 'ACCEPTED',
          createdAt: '2026-11-04T10:00:00Z',
          serviceRequest: {
            id: 9,
            title: 'Trabajo aceptado',
            status: 'HIRED',
          },
          client: { id: 3, fullName: 'Ana Martínez' },
        },
      ],
      pagination: null,
      filter: 'ACCEPTED',
      setFilter: vi.fn(),
      setPage: vi.fn(),
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderSection(true);

    expect(screen.getByText('Trabajo aceptado')).toBeInTheDocument();
    expect(screen.getByText(/Ana Martínez/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver trabajo' })).toHaveAttribute(
      'href',
      '/solicitudes/9',
    );
  });

  it('muestra el estado vacío cuando no hay trabajos activos', () => {
    renderSection(false);

    expect(
      screen.getByText('Todavía no tenés trabajos activos'),
    ).toBeInTheDocument();
  });
});

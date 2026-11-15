import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActiveJobsSection } from './ActiveJobsSection';
import { useMisSolicitudes } from '../../hooks/useMisSolicitudes';
import { useProfessionalQuotations } from '../../hooks/useProfessionalQuotations';
import { useCompleteServiceRequest } from '../../hooks/useCompleteServiceRequest';

vi.mock('../../hooks/useMisSolicitudes', () => ({
  useMisSolicitudes: vi.fn(),
}));

vi.mock('../../hooks/useProfessionalQuotations', () => ({
  useProfessionalQuotations: vi.fn(),
}));

// El detalle real consulta el servidor: aquí solo importa que se abra con la cotización correcta.
vi.mock('../quotations/ProfessionalQuotationDetailModal', () => ({
  ProfessionalQuotationDetailModal: ({
    quotationId,
    onClose,
  }: {
    quotationId: number | null;
    onClose: () => void;
  }) =>
    quotationId === null ? null : (
      <div role="dialog" aria-label="Detalle de la cotización">
        Detalle de la cotización {quotationId}
        <button type="button" onClick={onClose}>
          Cerrar detalle
        </button>
      </div>
    ),
}));

vi.mock('../../hooks/useCompleteServiceRequest', () => ({
  useCompleteServiceRequest: vi.fn(),
}));

// La calificación posterior al código tiene sus propios tests: acá verificamos
// que se dispare con el trabajo y el cliente correctos.
vi.mock('../ratings/ProfessionalReviewPrompt', () => ({
  ProfessionalReviewPrompt: ({
    serviceRequestId,
    serviceTitle,
    tradeName,
    completedAt,
    clientName,
    onClose,
  }: {
    serviceRequestId: number;
    serviceTitle: string;
    tradeName?: string | null;
    completedAt?: string | null;
    clientName: string;
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label="Calificar cliente">
      <p>{`Calificar a ${clientName} por ${serviceTitle}`}</p>
      <p>{`Solicitud ${serviceRequestId}`}</p>
      <p>{`Oficio ${tradeName ?? 'sin oficio'}`}</p>
      <p>{`Finalizado ${completedAt ?? 'sin fecha'}`}</p>
      <button type="button" onClick={onClose}>
        Cerrar reseña
      </button>
    </div>
  ),
}));

const mockedUseMisSolicitudes = vi.mocked(useMisSolicitudes);
const mockedUseProfessionalQuotations = vi.mocked(useProfessionalQuotations);
const mockedUseCompleteServiceRequest = vi.mocked(useCompleteServiceRequest);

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
    mockedUseCompleteServiceRequest.mockReturnValue({
      status: 'idle',
      error: null,
      completion: null,
      complete: vi.fn().mockResolvedValue(null),
      reset: vi.fn(),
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
    // El trabajo del profesional se gestiona en este mismo panel: no hay enlace a otra pantalla.
    expect(screen.queryByRole('link', { name: 'Ver trabajo' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como finalizado' })).toBeInTheDocument();
  });

  it('cada trabajo activo del profesional tiene "Ver trabajo", que abre el detalle de su cotización', async () => {
    mockedUseProfessionalQuotations.mockReturnValue({
      quotations: [
        {
          id: 5,
          amount: 25000,
          estimatedMinutes: 60,
          status: 'ACCEPTED',
          createdAt: '2026-11-04T10:00:00Z',
          serviceRequest: { id: 9, title: 'Trabajo aceptado', status: 'HIRED' },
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
    const user = userEvent.setup();

    renderSection(true);

    await user.click(screen.getByRole('button', { name: 'Ver trabajo' }));
    expect(screen.getByRole('dialog', { name: 'Detalle de la cotización' })).toHaveTextContent(
      'Detalle de la cotización 5',
    );

    await user.click(screen.getByRole('button', { name: 'Cerrar detalle' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay trabajos activos', () => {
    renderSection(false);

    expect(
      screen.getByText('Todavía no tenés trabajos activos'),
    ).toBeInTheDocument();
  });

  it('no lista como activo un trabajo cuya solicitud ya se completó', () => {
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
            title: 'Trabajo completado',
            status: 'COMPLETED',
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

    expect(screen.queryByText('Trabajo completado')).not.toBeInTheDocument();
    expect(
      screen.getByText('Todavía no tenés trabajos activos'),
    ).toBeInTheDocument();
  });

  it('no abre la calificación si el código es inválido o la finalización falla', async () => {
    const complete = vi.fn().mockResolvedValue(null);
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
    mockedUseCompleteServiceRequest.mockReturnValue({
      status: 'idle',
      error: null,
      completion: null,
      complete,
      reset: vi.fn(),
    });

    renderSection(true);

    await userEvent.click(
      screen.getByRole('button', { name: 'Marcar como finalizado' }),
    );
    const dialog = screen.getByRole('dialog');
    await userEvent.type(
      within(dialog).getByLabelText(/Código de confirmación/),
      '000000',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Marcar como finalizado' }),
    );

    expect(complete).toHaveBeenCalledWith(9, '000000');
    expect(
      screen.queryByRole('dialog', { name: 'Calificar cliente' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Trabajo finalizado')).not.toBeInTheDocument();
  });

  it('abre el formulario de código y quita el trabajo al finalizarlo', async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    const complete = vi.fn().mockResolvedValue({
      serviceRequestId: 9,
      status: 'COMPLETED',
      tradeName: 'Electricidad',
      completedAt: '2026-01-10T15:00:00Z',
    });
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
      refetch,
    });
    mockedUseCompleteServiceRequest.mockReturnValue({
      status: 'idle',
      error: null,
      completion: null,
      complete,
      reset: vi.fn(),
    });

    renderSection(true);

    await userEvent.click(
      screen.getByRole('button', { name: 'Marcar como finalizado' }),
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog');
    await userEvent.type(
      within(dialog).getByLabelText(/Código de confirmación/),
      '482913',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Marcar como finalizado' }),
    );

    expect(complete).toHaveBeenCalledWith(9, '482913');
    expect(screen.getByText('Trabajo finalizado')).toBeInTheDocument();

    // Tras validar el código se abre la calificación del cliente.
    const ratingDialog = screen.getByRole('dialog', { name: 'Calificar cliente' });
    expect(ratingDialog).toHaveTextContent('Calificar a Ana Martínez por Trabajo aceptado');
    expect(ratingDialog).toHaveTextContent('Solicitud 9');
    expect(ratingDialog).toHaveTextContent('Oficio Electricidad');
    expect(ratingDialog).toHaveTextContent('Finalizado 2026-01-10T15:00:00Z');
    expect(screen.queryByRole('link', { name: 'Ver trabajo' })).not.toBeInTheDocument();
    expect(refetch).toHaveBeenCalled();
  });
});

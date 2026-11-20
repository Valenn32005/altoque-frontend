import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UrgentRequestsSection } from './UrgentRequestsSection';
import { professionalSolicitudService } from '../../services/professionalSolicitudService';
import { quotationService } from '../../services/quotationService';
import { resetUrgentSolicitudesForTests } from '../../hooks/useUrgentSolicitudes';
import type { ProfessionalServiceRequestSummary } from '../../types/professionalSolicitud';

vi.mock('../../services/professionalService', () => ({
  professionalService: {
    getMyProfile: vi.fn(() => Promise.resolve({ visitCost: 8000 })),
  },
}));

vi.mock('../../services/professionalSolicitudService', () => ({
  professionalSolicitudService: { list: vi.fn() },
}));

vi.mock('../../services/quotationService', () => ({
  quotationService: {
    listMyQuotations: vi.fn(() =>
      Promise.resolve({
        content: [],
        page: 0,
        size: 100,
        totalElements: 0,
        totalPages: 0,
        isLast: true,
        hasNext: false,
      }),
    ),
    submit: vi.fn(),
  },
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

const mockedList = vi.mocked(professionalSolicitudService.list);
const mockedSubmit = vi.mocked(quotationService.submit);

function summary(id: number, isUrgent: boolean): ProfessionalServiceRequestSummary {
  return {
    id,
    title: `Solicitud ${id}`,
    description: 'Descripción',
    tradeCode: 'plomeria',
    tradeName: 'Plomería',
    serviceLocation: 'Caballito',
    distanceKm: 2,
    status: 'OPEN',
    isUrgent,
    createdAt: '2026-11-13T18:00:00Z',
  };
}

function page(content: ProfessionalServiceRequestSummary[], totalElements = content.length) {
  return { content, page: 0, size: 4, totalElements, totalPages: 1, hasNext: false };
}

function renderSection() {
  return render(
    <MemoryRouter>
      <UrgentRequestsSection />
    </MemoryRouter>,
  );
}

describe('UrgentRequestsSection', () => {
  beforeEach(() => {
    mockedList.mockReset();
    resetUrgentSolicitudesForTests();
  });

  it('pide solo urgentes y muestra solo solicitudes urgentes', async () => {
    mockedList.mockResolvedValueOnce(page([summary(1, true), summary(2, false)]));
    renderSection();

    expect(await screen.findByText('Solicitud 1')).toBeInTheDocument();
    expect(screen.queryByText('Solicitud 2')).not.toBeInTheDocument();
    expect(mockedList).toHaveBeenCalledWith(0, 20, { urgentOnly: true });
    expect(screen.getByRole('heading', { name: 'Solicitudes urgentes' })).toBeInTheDocument();
  });

  it('no muestra las urgentes que el profesional ya cotizó y repone con las siguientes', async () => {
    vi.mocked(quotationService.listMyQuotations).mockResolvedValueOnce({
      content: [{ serviceRequest: { id: 1 } }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    } as never);
    mockedList.mockResolvedValueOnce(
      page([1, 2, 3, 4].map((id) => ({ ...summary(id, true), createdAt: `2026-11-13T1${5 - id}:00:00Z` }))),
    );
    renderSection();

    expect(await screen.findByText('Solicitud 2')).toBeInTheDocument();
    expect(screen.getByText('Solicitud 3')).toBeInTheDocument();
    expect(screen.getByText('Solicitud 4')).toBeInTheDocument();
    expect(screen.queryByText('Solicitud 1')).not.toBeInTheDocument();
  });

  it('muestra el estado vacío cuando todas las urgentes ya fueron cotizadas', async () => {
    vi.mocked(quotationService.listMyQuotations).mockResolvedValueOnce({
      content: [{ serviceRequest: { id: 1 } }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      isLast: true,
      hasNext: false,
    } as never);
    mockedList.mockResolvedValueOnce(page([summary(1, true)]));
    renderSection();

    expect(await screen.findByText('No hay solicitudes urgentes por el momento')).toBeInTheDocument();
    expect(screen.queryByText('Solicitud 1')).not.toBeInTheDocument();
  });

  it('el enlace lleva a /solicitudes con la pestaña de urgentes', async () => {
    mockedList.mockResolvedValueOnce(page([]));
    renderSection();

    const link = await screen.findByRole('link', { name: 'Ver todas las solicitudes urgentes' });
    expect(link).toHaveAttribute('href', '/solicitudes?filtro=urgentes');
  });

  it('permite cotizar directamente desde el dashboard', async () => {
    const user = userEvent.setup();
    mockedList.mockResolvedValue(page([summary(1, true)]));
    mockedSubmit.mockResolvedValueOnce({
      id: 900,
      serviceRequestId: 1,
      amount: 15000,
      estimatedMinutes: 60,
      status: 'SENT',
    } as never);
    renderSection();

    await user.click(await screen.findByRole('button', { name: /Enviar cotización para/ }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Costo estimado/i), '15000');
    // TPGDSI-129: el costo de visita viene prellenado con el del perfil y es editable.
    const visitCostInput = within(dialog).getByLabelText(/Costo de visita/i);
    await waitFor(() => expect(visitCostInput).toHaveValue('8000'));
    await user.clear(visitCostInput);
    await user.type(visitCostInput, '12000');
    await user.type(within(dialog).getByLabelText(/Tiempo estimado/i), '1');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar envío' }));

    await waitFor(() => expect(mockedSubmit).toHaveBeenCalledTimes(1));
    expect(mockedSubmit.mock.calls[0][0]).toBe(1);
    expect(mockedSubmit.mock.calls[0][1]).toMatchObject({ amount: 15000, visitCost: 12000 });
    expect(await screen.findByText('Cotización enviada correctamente.')).toBeInTheDocument();
  });

  it('muestra las 3 más recientes y una celda +N difuminada con el resto', async () => {
    mockedList.mockResolvedValueOnce(
      page(
        [1, 2, 3, 4].map((id) => ({ ...summary(id, true), createdAt: `2026-11-13T1${id}:00:00Z` })),
        7,
      ),
    );
    renderSection();

    expect(await screen.findByText('Solicitud 4')).toBeInTheDocument();
    expect(screen.getByText('Solicitud 3')).toBeInTheDocument();
    expect(screen.getByText('Solicitud 2')).toBeInTheDocument();
    // La 4ª (la más antigua de las cargadas) solo aparece como vista previa difuminada.
    const more = screen.getByTestId('urgent-more-card');
    expect(more).toHaveTextContent('+4');
    expect(more).toHaveAttribute('href', '/solicitudes?filtro=urgentes');
    expect(screen.getAllByRole('button', { name: /Enviar cotización para/ })).toHaveLength(3);
  });

  it('no muestra la celda +N cuando hay 3 o menos', async () => {
    mockedList.mockResolvedValueOnce(page([summary(1, true), summary(2, true)]));
    renderSection();

    await screen.findByText('Solicitud 1');
    expect(screen.queryByTestId('urgent-more-card')).not.toBeInTheDocument();
  });

  it('muestra el estado vacío', async () => {
    mockedList.mockResolvedValueOnce(page([]));
    renderSection();

    expect(await screen.findByText('No hay solicitudes urgentes por el momento')).toBeInTheDocument();
  });

  it('muestra el error y permite reintentar', async () => {
    const user = userEvent.setup();
    mockedList.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(page([summary(3, true)]));
    renderSection();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => expect(screen.getByText('Solicitud 3')).toBeInTheDocument());
  });
});

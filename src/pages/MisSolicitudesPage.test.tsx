import { render, screen, waitFor, within } from '@testing-library/react';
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
    cancel: vi.fn(),
  },
}));

vi.mock('../services/ratingService', () => ({
  ratingService: {
    getServiceReviewStatus: vi.fn(),
    submitServiceReview: vi.fn(),
    getClientReviewStatus: vi.fn(),
    submitClientReview: vi.fn(),
    getCommunityReviewStatus: vi.fn(),
    submitCommunityReview: vi.fn(),
    getClientCommunityReviews: vi.fn(),
    getPendingReviews: vi.fn(),
  },
}));

import { ratingService } from '../services/ratingService';

const mockedReviewStatus = vi.mocked(ratingService.getServiceReviewStatus);
const mockedSubmitReview = vi.mocked(ratingService.submitServiceReview);
const mockedGetPendingReviews = vi.mocked(ratingService.getPendingReviews);

const mockedListMy = vi.mocked(solicitudService.listMy);
const mockedCancel = vi.mocked(solicitudService.cancel);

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
    cancelReason: null,
    cancelledAt: null,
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
    mockedCancel.mockReset();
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

    expect(screen.getByTestId('view-quotations-1')).toHaveAttribute(
      'href',
      '/solicitudes/1/presupuestos',
    );
    expect(screen.getByTestId('view-quotations-2')).toHaveAttribute(
      'href',
      '/solicitudes/2/presupuestos',
    );

    expect(screen.getAllByTestId('not-editable-hint')).toHaveLength(1);
  });

  it('la cabecera ocupa todo el ancho y las solicitudes van en el ancho de lectura, centradas', async () => {
    mockedListMy.mockResolvedValueOnce([solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' })]);
    renderPage();

    const title = screen.getByRole('heading', { name: 'Mis solicitudes' });
    const card = (await screen.findByText('Cerradura')).closest('.max-w-4xl');

    expect(title.closest('.max-w-4xl')).toBeNull();
    expect(screen.getByTestId('new-solicitud-link')).toBeInTheDocument();
    expect(card).not.toBeNull();
    expect(card).toHaveClass('mx-auto');
  });

  it('mantiene las acciones en una cuadrícula de 2x2 aunque el contenido sea largo', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({
        id: 9,
        title:
          'Reparación integral de instalación eléctrica con tablero, cableado y luminarias del frente',
        description:
          'Necesito revisar todo el tablero principal, cambiar los disyuntores y agregar luminarias exteriores.',
        status: 'OPEN',
      }),
    ]);
    renderPage();

    const actions = await screen.findByTestId('solicitud-actions-9');
    expect(actions.className).toContain('flex-shrink-0');
    // Los cuatro botones se acomodan en una cuadrícula de 2 x 2.
    expect(actions.className).toContain('grid');
    expect(actions.className).toContain('grid-cols-2');

    // El contenido ocupa el espacio disponible y puede truncarse sin empujar
    // las acciones fuera de la tarjeta.
    const content = actions.previousElementSibling as HTMLElement;
    expect(content.className).toContain('flex-1');
    expect(content.className).toContain('min-w-0');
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

  it('abre el diálogo de cancelación, confirma con motivo y recarga el listado', async () => {
    const user = userEvent.setup();
    mockedListMy
      .mockResolvedValueOnce([solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' })])
      .mockResolvedValueOnce([
        solicitudOf({
          id: 1,
          title: 'Cerradura',
          status: 'CANCELLED',
          cancelReason: 'BUDGET_TOO_HIGH',
        }),
      ]);

    renderPage();
    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar solicitud Cerradura' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    mockedCancel.mockResolvedValueOnce(
      solicitudOf({
        id: 1,
        title: 'Cerradura',
        status: 'CANCELLED',
        cancelReason: 'BUDGET_TOO_HIGH',
      }),
    );

    await user.click(
      screen.getByRole('radio', { name: 'El monto de las cotizaciones fue muy alto' }),
    );
    await user.click(screen.getByRole('button', { name: 'Confirmar cancelación' }));

    await waitFor(() => expect(mockedCancel).toHaveBeenCalledWith(1, 'BUDGET_TOO_HIGH'));
    expect(await screen.findByText('Solicitud cancelada')).toBeInTheDocument();
    expect(
      screen.getByText('Cancelada por: El monto de las cotizaciones fue muy alto'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent('Cancelada');
  });

  it('deshabilita Cancelar y bloquea el diálogo cuando la solicitud no es cancelable', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 2, title: 'Pintura', status: 'HIRED' }),
    ]);
    renderPage();

    expect(await screen.findByText('Pintura')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar solicitud Pintura' })).toBeDisabled();
    expect(screen.getByTitle(/no puede cancelarse/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('US 13: una solicitud CLOSED muestra "Cerrado" y no ofrece editar ni cancelar', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 3, title: 'Plomería', status: 'CLOSED' }),
    ]);
    renderPage();

    expect(await screen.findByText('Plomería')).toBeInTheDocument();
    expect(screen.getByTestId('solicitud-status-badge')).toHaveTextContent('Cerrado');
    expect(screen.getByRole('button', { name: 'Cancelar solicitud Plomería' })).toBeDisabled();
    expect(screen.getByTestId('not-editable-hint')).toHaveTextContent(
      'Esta solicitud está cerrada y no puede editarse.',
    );
    expect(screen.getByTitle(/ya fue completada y cerrada/i)).toBeInTheDocument();
    expect(mockedCancel).not.toHaveBeenCalled();
  });

  it('cancela la operación de baja al volver del diálogo', async () => {
    const user = userEvent.setup();
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' }),
    ]);

    renderPage();
    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar solicitud Cerradura' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockedCancel).not.toHaveBeenCalled();
  });
});

describe('MisSolicitudesPage — calificación del profesional (US 6)', () => {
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
    mockedReviewStatus.mockReset();
    mockedSubmitReview.mockReset();
    mockedGetPendingReviews.mockReset();
    mockedGetPendingReviews.mockResolvedValue([]);
  });

  it('habilita el botón de calificar solo con el servicio cerrado', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'COMPLETED' }),
      solicitudOf({ id: 2, title: 'Pintura', status: 'CLOSED' }),
      solicitudOf({ id: 3, title: 'Plomería', status: 'OPEN' }),
      solicitudOf({ id: 4, title: 'Gas', status: 'HIRED' }),
    ]);
    renderPage();

    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    expect(screen.getByTestId('rate-professional-1')).toBeEnabled();
    expect(screen.getByTestId('rate-professional-2')).toBeEnabled();
    expect(screen.getByTestId('rate-professional-3')).toBeDisabled();
    expect(screen.getByTestId('rate-professional-4')).toBeDisabled();
  });

  it('abre el modal, publica la calificación y deshabilita el botón', async () => {
    const user = userEvent.setup();
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'COMPLETED' }),
    ]);
    mockedListMy.mockResolvedValue([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'CLOSED' }),
    ]);
    mockedReviewStatus.mockResolvedValue({
      alreadyRated: false,
      reviewId: null,
      rating: null,
      comment: null,
      createdAt: null,
      professionalName: 'Juan Pérez',
    });
    mockedSubmitReview.mockResolvedValue({
      reviewId: '12',
      rating: 5,
      comment: 'Excelente trabajo.',
      createdAt: '2026-01-01T00:00:00Z',
      resumen: {
        averageRating: 5,
        totalReviews: 1,
        hasReviews: true,
        ratingDistribution: [
          { rating: 5, count: 1 },
          { rating: 4, count: 0 },
          { rating: 3, count: 0 },
          { rating: 2, count: 0 },
          { rating: 1, count: 0 },
        ],
      },
    });
    renderPage();
    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Calificar profesional por Cerradura' }));

    const dialog = await screen.findByRole('dialog', { name: /calificar profesional/i });
    expect(within(dialog).getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: /5 estrellas/ }));
    await user.type(within(dialog).getByLabelText(/Reseña \(opcional\)/), 'Excelente trabajo.');
    await user.click(within(dialog).getByRole('button', { name: /publicar calificación/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('rate-professional-1')).toHaveTextContent('Calificado');
    expect(screen.getByTestId('rate-professional-1')).toBeDisabled();
    expect(mockedSubmitReview).toHaveBeenCalledWith(1, { rating: 5, comment: 'Excelente trabajo.' });
  });

  it('avisa cuando el servicio ya está calificado sin abrir el modal', async () => {
    const user = userEvent.setup();
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'CLOSED' }),
    ]);
    mockedReviewStatus.mockResolvedValue({
      alreadyRated: true,
      reviewId: '12',
      rating: 4,
      comment: null,
      createdAt: '2026-01-01T00:00:00Z',
      professionalName: 'Juan Pérez',
    });
    renderPage();
    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Calificar profesional por Cerradura' }));

    expect(await screen.findByTestId('rating-notice-1')).toBeInTheDocument();
    expect(within(screen.getByTestId('rating-notice-1')).getByRole('status')).toHaveTextContent('Ya calificaste este servicio');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('rate-professional-1')).toHaveTextContent('Calificado');
  });

  it('abre el modal automáticamente cuando la calificación está pendiente', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'CLOSED' }),
    ]);
    mockedListMy.mockResolvedValue([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'CLOSED' }),
    ]);
    mockedGetPendingReviews.mockResolvedValue([
      {
        serviceRequestId: 1,
        serviceTitle: 'Cerradura',
        role: 'CLIENT',
        targetName: 'Juan Pérez',
        closedAt: '2026-01-10T10:00:00Z',
      },
    ]);
    renderPage();
    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    const dialog = await screen.findByRole('dialog', { name: /calificar profesional/i });
    expect(within(dialog).getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();
    // Modal obligatorio: no tiene botón Cancelar.
    expect(within(dialog).queryByRole('button', { name: /cancelar/i })).not.toBeInTheDocument();
  });

  it('abre un solo modal a la vez con varios servicios pendientes', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 2, title: 'Pintura', status: 'CLOSED' }),
      solicitudOf({ id: 1, title: 'Cerradura', status: 'CLOSED' }),
    ]);
    mockedListMy.mockResolvedValue([
      solicitudOf({ id: 2, title: 'Pintura', status: 'CLOSED' }),
      solicitudOf({ id: 1, title: 'Cerradura', status: 'CLOSED' }),
    ]);
    mockedGetPendingReviews.mockResolvedValue([
      {
        serviceRequestId: 2,
        serviceTitle: 'Pintura',
        role: 'CLIENT',
        targetName: 'Ana Gómez',
        closedAt: '2026-01-11T10:00:00Z',
      },
      {
        serviceRequestId: 1,
        serviceTitle: 'Cerradura',
        role: 'CLIENT',
        targetName: 'Juan Pérez',
        closedAt: '2026-01-10T10:00:00Z',
      },
    ]);
    renderPage();
    expect(await screen.findByText('Pintura')).toBeInTheDocument();

    const dialog = await screen.findByRole('dialog', { name: /calificar profesional/i });
    expect(within(dialog).getByText(/Vas a calificar a Juan Pérez/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Ana Gómez/)).not.toBeInTheDocument();
  });

  it('muestra el error del backend dentro del modal', async () => {
    const user = userEvent.setup();
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'COMPLETED' }),
    ]);
    mockedReviewStatus.mockResolvedValue({
      alreadyRated: false,
      reviewId: null,
      rating: null,
      comment: null,
      createdAt: null,
      professionalName: 'Juan Pérez',
    });
    mockedSubmitReview.mockRejectedValue(
      new Error('Ya calificaste este servicio.'),
    );
    renderPage();
    expect(await screen.findByText('Cerradura')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Calificar profesional por Cerradura' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: /5 estrellas/ }));
    await user.click(within(dialog).getByRole('button', { name: /publicar calificación/i }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Ya calificaste este servicio.',
    );
    expect(screen.queryByRole('dialog')).toBeInTheDocument();
  });
});

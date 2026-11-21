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

  it('lista solo las solicitudes abiertas y en cotización, con la edición habilitada', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' }),
      solicitudOf({ id: 2, title: 'Pintura', status: 'IN_QUOTATION' }),
    ]);
    renderPage();

    expect(await screen.findByText('Cerradura')).toBeInTheDocument();
    expect(screen.getByText('Pintura')).toBeInTheDocument();

    const badges = screen.getAllByTestId('solicitud-status-badge');
    expect(badges).toHaveLength(2);
    expect(badges[0]).toHaveTextContent('Abierta');

    const editLinks = screen.getAllByRole('link', { name: 'Editar' });
    expect(editLinks[0]).toHaveAttribute('href', '/solicitudes/1/editar');
    expect(editLinks[1]).toHaveAttribute('href', '/solicitudes/2/editar');

    expect(screen.getByTestId('view-quotations-1')).toHaveAttribute(
      'href',
      '/solicitudes/1/presupuestos',
    );
    expect(screen.queryByTestId('not-editable-hint')).not.toBeInTheDocument();
    expect(screen.queryByTestId('moved-requests-hint')).not.toBeInTheDocument();
  });

  it.each(['HIRED', 'IN_DISPUTE', 'COMPLETED', 'CLOSED', 'CANCELLED'] as const)(
    'una solicitud %s no aparece acá: se ve en su sección',
    async (status) => {
      mockedListMy.mockResolvedValueOnce([
        solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' }),
        solicitudOf({ id: 2, title: 'Otro trabajo', status }),
      ]);
      renderPage();

      expect(await screen.findByText('Cerradura')).toBeInTheDocument();
      expect(screen.queryByText('Otro trabajo')).not.toBeInTheDocument();
      expect(screen.getAllByTestId('solicitud-status-badge')).toHaveLength(1);

      const hint = screen.getByTestId('moved-requests-hint');
      expect(within(hint).getByRole('link', { name: 'Trabajos activos' })).toHaveAttribute(
        'href',
        '/trabajos-activos',
      );
      expect(within(hint).getByRole('link', { name: 'Historial de trabajos' })).toHaveAttribute(
        'href',
        '/mi-historial',
      );
    },
  );

  it('si solo hay solicitudes en otros estados muestra que no hay abiertas y enlaza a sus secciones', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 2, title: 'Pintura', status: 'HIRED' }),
      solicitudOf({ id: 3, title: 'Plomería', status: 'CLOSED' }),
    ]);
    renderPage();

    expect(await screen.findByText('No tenés solicitudes abiertas')).toBeInTheDocument();
    expect(screen.queryByText('Pintura')).not.toBeInTheDocument();
    expect(screen.getByTestId('moved-requests-hint')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Nueva solicitud' }).length).toBeGreaterThanOrEqual(2);
  });

  it('US 37: muestra la insignia Urgente y "Lo antes posible" solo en solicitudes urgentes', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Pérdida de gas', isUrgent: true, availability: 'Lo antes posible' }),
      solicitudOf({ id: 2, title: 'Pintura' }),
    ]);
    renderPage();

    expect(await screen.findByText('Pérdida de gas')).toBeInTheDocument();

    expect(screen.getAllByTestId('solicitud-urgent-badge')).toHaveLength(1);
    expect(screen.getByTestId('solicitud-urgent-badge')).toHaveTextContent('Urgente');
    expect(screen.getAllByTestId('urgent-availability')).toHaveLength(1);
    expect(screen.getByTestId('urgent-availability')).toHaveTextContent('Lo antes posible');
  });

  it('la cabecera ocupa todo el ancho y las solicitudes van en el ancho de listado (1200px), centradas', async () => {
    mockedListMy.mockResolvedValueOnce([solicitudOf({ id: 1, title: 'Cerradura', status: 'OPEN' })]);
    renderPage();

    const title = screen.getByRole('heading', { name: 'Mis solicitudes' });
    const card = (await screen.findByText('Cerradura')).closest('.max-w-\\[1200px\\]');

    expect(title.closest('.max-w-\\[1200px\\]')).toBeNull();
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
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // La solicitud cancelada deja de listarse acá.
    expect(screen.queryByTestId('solicitud-status-badge')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar solicitud Cerradura' })).not.toBeInTheDocument();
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

describe('MisSolicitudesPage — sin calificación manual', () => {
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

  it('no ofrece botón ni texto de calificar en ningún estado (lo maneja el modal automático)', async () => {
    mockedListMy.mockResolvedValueOnce([
      solicitudOf({ id: 1, title: 'Cerradura', status: 'COMPLETED' }),
      solicitudOf({ id: 2, title: 'Pintura', status: 'CLOSED' }),
      solicitudOf({ id: 3, title: 'Plomería', status: 'OPEN' }),
      solicitudOf({ id: 4, title: 'Gas', status: 'HIRED' }),
    ]);
    renderPage();

    expect(await screen.findByText('Plomería')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /calificar/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/calificar/i)).not.toBeInTheDocument();
  });
});

/**
 * Tests de la campana de notificaciones (US 9, US 16, US 26): badge de no leídas,
 * panel flotante (popover), filtros por categoría, marcaje de lectura y navegación.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../context/AuthContext';
import { notificationService } from '../../services/notificationService';
import { SESSION_STORAGE_KEY } from '../../services/apiClient';
import type { AppNotification } from '../../types/notification';
import { NotificationBell } from './NotificationBell';

vi.mock('../../services/notificationService', () => ({
  notificationService: {
    list: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
  resetMockNotifications: vi.fn(),
}));

const mockedService = vi.mocked(notificationService);

const quoteNotification: AppNotification = {
  id: 27,
  type: 'QUOTATION_RECEIVED',
  title: 'Paula B. te envió una cotización de $80.000',
  message: 'Presupuesto de cerradura',
  quotationId: 5,
  serviceRequestId: 11,
  conversationId: null,
  requestTitle: 'Cerradura rota',
  readAt: null,
  createdAt: '2026-10-30T21:00:04Z',
};

const chatNotification: AppNotification = {
  id: 28,
  type: 'CHAT_MESSAGE',
  title: 'Paula B.: ¿Puedo pasar mañana a la mañana?',
  message: '¿Puedo pasar mañana a la mañana?',
  quotationId: null,
  serviceRequestId: 11,
  conversationId: 15,
  requestTitle: 'Cerradura rota',
  readAt: null,
  createdAt: '2026-10-30T21:10:00Z',
};

function LocationDisplay() {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}`}</div>
  );
}

function renderBell() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <NotificationBell />
        <LocationDisplay />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('NotificationBell (US 9 & US 26)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 10,
        fullName: 'Cliente de Prueba',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-123',
        authenticatedAt: Date.now(),
      }),
    );
    mockedService.list.mockResolvedValue([quoteNotification, chatNotification]);
    mockedService.markRead.mockResolvedValue({
      ...quoteNotification,
      readAt: '2026-10-30T21:10:00Z',
    });
    mockedService.markAllRead.mockResolvedValue(0);
  });

  it('muestra el badge con la cantidad de no leídas', async () => {
    renderBell();

    expect(await screen.findByTestId('notification-unread-badge')).toHaveTextContent('2');
  });

  it('sin notificaciones pendientes no muestra el badge', async () => {
    mockedService.list.mockResolvedValue([
      { ...quoteNotification, readAt: '2026-10-30T21:01:00Z' },
    ]);

    renderBell();

    expect(screen.queryByTestId('notification-unread-badge')).not.toBeInTheDocument();
  });

  it('abre el panel flotante y lista las notificaciones sin ningún filtro', async () => {
    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));

    expect(await screen.findByText('Notificaciones')).toBeInTheDocument();
    expect(screen.getByTestId('notification-mark-all')).toBeInTheDocument();
    expect(screen.getByText('Paula B. te envió una cotización de $80.000')).toBeInTheDocument();
    expect(screen.getByText('Paula B.: ¿Puedo pasar mañana a la mañana?')).toBeInTheDocument();
    // Los filtros por categoría viven solo en la página /notificaciones.
    expect(screen.queryByTestId(/^notification-tab-/)).not.toBeInTheDocument();
    expect(screen.getByTestId('notification-view-all-button')).toBeInTheDocument();
  });

  it('lista las notificaciones de la más nueva a la más vieja aunque lleguen desordenadas', async () => {
    const base = {
      type: 'QUOTATION_RECEIVED',
      message: 'Mensaje',
      quotationId: null,
      serviceRequestId: null,
      conversationId: null,
      readAt: null,
    };
    mockedService.list.mockResolvedValue([
      { ...base, id: 301, title: 'Intermedia', createdAt: '2026-11-10T12:00:00Z' },
      { ...base, id: 302, title: 'Más vieja', createdAt: '2026-11-09T12:00:00Z' },
      { ...base, id: 303, title: 'Más nueva', createdAt: '2026-11-11T12:00:00Z' },
    ]);
    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));

    await screen.findByText('Más nueva');
    const order = screen
      .getAllByTestId(/^notification-item-/)
      .map((element) => element.getAttribute('data-testid'));
    expect(order).toEqual(['notification-item-303', 'notification-item-301', 'notification-item-302']);
  });

  it('clic en la notificación la marca como leída y navega según el tipo', async () => {
    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));
    await userEvent.click(
      await screen.findByTestId(`notification-item-${quoteNotification.id}`),
    );

    await waitFor(() => {
      expect(mockedService.markRead).toHaveBeenCalledWith(27);
      expect(screen.getByTestId('location')).toHaveTextContent('/solicitudes');
    });
  });

  it('US 13: PAYMENT_SETTLED se muestra con su título e ícono y navega a /mis-liquidaciones aunque traiga serviceRequestId', async () => {
    const settled: AppNotification = {
      ...quoteNotification,
      id: 31,
      type: 'PAYMENT_SETTLED',
      title: 'Liquidación transferida',
      message: 'Se transfirieron $ 13.500,00 a tu cuenta. Ref. SIM-TRF-000001.',
      quotationId: 5,
      serviceRequestId: 11,
      conversationId: null,
    };
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 55,
        fullName: 'Profesional de Prueba',
        email: 'pro@altoque.com',
        role: 'PROFESSIONAL',
        token: 'jwt-token-pro',
        authenticatedAt: Date.now(),
      }),
    );
    mockedService.list.mockResolvedValue([settled]);
    mockedService.markRead.mockResolvedValue({ ...settled, readAt: '2026-10-30T21:10:00Z' });

    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));

    expect(await screen.findByText('Liquidación transferida')).toBeInTheDocument();
    expect(screen.getByText(/Se transfirieron \$ 13\.500,00/)).toBeInTheDocument();
    expect(screen.getByTestId('notification-icon-payment-31')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('notification-item-31'));

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/mis-liquidaciones');
    });
    expect(mockedService.markRead).toHaveBeenCalledWith(31);
  });

  it('US 13: PAYMENT_BANK_ACCOUNT_REQUIRED navega a la pestaña de cuenta bancaria', async () => {
    const required: AppNotification = {
      ...quoteNotification,
      id: 32,
      type: 'PAYMENT_BANK_ACCOUNT_REQUIRED',
      title: 'Cuenta bancaria requerida',
      message: 'Vinculá tu CBU o alias para recibir tus fondos.',
      quotationId: 5,
      serviceRequestId: null,
      conversationId: null,
    };
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 55,
        fullName: 'Profesional de Prueba',
        email: 'pro@altoque.com',
        role: 'PROFESSIONAL',
        token: 'jwt-token-pro',
        authenticatedAt: Date.now(),
      }),
    );
    mockedService.list.mockResolvedValue([required]);
    mockedService.markRead.mockResolvedValue({ ...required, readAt: '2026-10-30T21:10:00Z' });

    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));
    expect(await screen.findByText('Cuenta bancaria requerida')).toBeInTheDocument();
    expect(screen.getByTestId('notification-icon-payment-32')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('notification-item-32'));

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/mi-perfil/editar');
    });
  });

  it('el profesional ve las no leídas en azul de marca (fila, título e ícono) y sin verde', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 55,
        fullName: 'Profesional de Prueba',
        email: 'pro@altoque.com',
        role: 'PROFESSIONAL',
        token: 'jwt-token-pro',
        authenticatedAt: Date.now(),
      }),
    );
    mockedService.list.mockResolvedValue([
      { ...quoteNotification, id: 41, type: 'QUOTATION_RECEIVED', title: 'Recibiste una cotización', readAt: null },
    ]);

    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));
    const row = await screen.findByTestId('notification-item-41');

    expect(row.className).toMatch(/bg-brand-blue-tint/);
    expect(screen.getByText('Recibiste una cotización').className).toMatch(/text-brand-blue-dark/);
    expect(row.innerHTML).toMatch(/text-brand-blue/);
    expect(row.outerHTML).not.toMatch(/emerald|brand-green/);
  });

  it('el cliente conserva el verde en las no leídas', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        id: 11,
        fullName: 'Cliente',
        email: 'cliente@altoque.com',
        role: 'CLIENT',
        token: 'jwt-token-456',
        authenticatedAt: Date.now(),
      }),
    );
    mockedService.list.mockResolvedValue([
      { ...quoteNotification, id: 42, type: 'QUOTATION_RECEIVED', title: 'Recibiste una cotización', readAt: null },
    ]);

    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));
    const row = await screen.findByTestId('notification-item-42');

    expect(row.className).toMatch(/bg-brand-green-tint/);
    expect(row.outerHTML).not.toMatch(/brand-blue-tint/);
  });

  it('al hacer clic en una notificación de chat navega a la conversación', async () => {
    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));
    await userEvent.click(
      await screen.findByTestId(`notification-item-${chatNotification.id}`),
    );

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/chat?conversation=15',
      );
    });
    expect(mockedService.markRead).toHaveBeenCalledWith(28);
  });

  it('marcar todas como leídas actualiza la UI y oculta el badge', async () => {
    renderBell();
    await screen.findByTestId('notification-unread-badge');
    await userEvent.click(screen.getByTestId('notification-bell-button'));
    await userEvent.click(screen.getByTestId('notification-mark-all'));

    await waitFor(() => {
      expect(mockedService.markAllRead).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('notification-unread-badge')).not.toBeInTheDocument();
    });
  });

  it('el botón "Ver todas las notificaciones" navega a /notificaciones', async () => {
    renderBell();
    await userEvent.click(await screen.findByTestId('notification-bell-button'));
    await userEvent.click(screen.getByTestId('notification-view-all-button'));

    expect(screen.getByTestId('location')).toHaveTextContent('/notificaciones');
  });

  describe('Flujo para rol Profesional (US 27)', () => {
    const urgentNotification: AppNotification = {
      id: 101,
      type: 'URGENT_REQUEST_ALERT',
      title: 'Urgencia: persona bloqueada fuera de su casa, a 2 km',
      message: 'Solicitud urgente en tu zona de cobertura.',
      quotationId: null,
      serviceRequestId: 901,
      conversationId: null,
      requestTitle: 'Apertura de puerta',
      isUrgent: true,
      urgencyDistanceKm: 2,
      readAt: null,
      createdAt: '2026-10-30T21:00:00Z',
    };

    const acceptedQuoteNotification: AppNotification = {
      id: 102,
      type: 'QUOTATION_ACCEPTED',
      title: 'José Carlos S. aceptó tu cotización de $80.000',
      message: 'Cotización aceptada.',
      quotationId: 301,
      serviceRequestId: 902,
      conversationId: null,
      requestTitle: 'Cerradura rota',
      readAt: null,
      createdAt: '2026-10-30T21:05:00Z',
    };

    beforeEach(() => {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          id: 55,
          fullName: 'Profesional de Prueba',
          email: 'pro@altoque.com',
          role: 'PROFESSIONAL',
          token: 'jwt-token-pro',
          authenticatedAt: Date.now(),
        }),
      );
      mockedService.list.mockResolvedValue([
        urgentNotification,
        acceptedQuoteNotification,
      ]);
    });

    it('tampoco muestra pestañas de filtro para el profesional', async () => {
      renderBell();
      await userEvent.click(await screen.findByTestId('notification-bell-button'));

      await screen.findByTestId('notification-panel');
      expect(screen.queryByTestId(/^notification-tab-/)).not.toBeInTheDocument();
    });

    it('al hacer clic en una urgencia navega a /solicitudes y la marca como leída', async () => {
      renderBell();
      await userEvent.click(await screen.findByTestId('notification-bell-button'));
      await userEvent.click(
        await screen.findByTestId(`notification-item-${urgentNotification.id}`),
      );

      await waitFor(() => {
        expect(mockedService.markRead).toHaveBeenCalledWith(101);
        expect(screen.getByTestId('location')).toHaveTextContent('/solicitudes');
      });
    });

    it('al hacer clic en una cotización aceptada de profesional navega al detalle de la solicitud', async () => {
      renderBell();
      await userEvent.click(await screen.findByTestId('notification-bell-button'));
      await userEvent.click(
        await screen.findByTestId(`notification-item-${acceptedQuoteNotification.id}`),
      );

      await waitFor(() => {
        expect(mockedService.markRead).toHaveBeenCalledWith(102);
        expect(screen.getByTestId('location')).toHaveTextContent('/solicitudes/902');
      });
    });
  });
});

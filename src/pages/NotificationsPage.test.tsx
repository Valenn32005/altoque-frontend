import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { NotificationsPage } from './NotificationsPage';
import { notificationService } from '../services/notificationService';
import { notificationDestination } from '../utils/notifications';
import { useNotifications } from '../hooks/useNotifications';
import type { AppNotification } from '../types/notification';

vi.mock('../services/notificationService', () => ({ notificationService: { get: vi.fn() } }));
vi.mock('../hooks/useNotifications', () => ({ useNotifications: vi.fn() }));
let mockRole: 'CLIENT' | 'PROFESSIONAL' = 'CLIENT';
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { role: mockRole } }) }));
vi.mock('../components/layout/DashboardLayout', () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

const item: AppNotification = { id: 1, type: 'CHAT_MESSAGE', title: 'Nuevo mensaje', message: 'Hola', quotationId: null, serviceRequestId: null, conversationId: 23, readAt: null, createdAt: '2026-10-30T21:01:00Z' };
const mockUseNotifications = vi.mocked(useNotifications);

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item], filteredNotifications: [item], unreadCount: 1, chatUnreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 1, MESSAGES: 1, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn().mockResolvedValue(undefined), markAllRead: vi.fn().mockResolvedValue(undefined), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn().mockResolvedValue(true), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
  });

  it('muestra el historial y permite marcar todas', () => {
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Notificaciones' })).toBeInTheDocument();
    expect(screen.getByText('No leída')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Marcar todas como leídas' }));
    expect(mockUseNotifications.mock.results[0]?.value.markAllRead).toHaveBeenCalled();
  });

  it('cada notificación tiene su botón para eliminarla individualmente', async () => {
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    const deleteOne = mockUseNotifications.mock.results[0]?.value.deleteOne;

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar notificación: Nuevo mensaje' }));

    await waitFor(() => expect(deleteOne).toHaveBeenCalledWith(1));
    expect(mockUseNotifications.mock.results[0]?.value.deleteAll).not.toHaveBeenCalled();
  });

  it('informa cuando no se pudo eliminar una notificación', async () => {
    const base = mockUseNotifications(true);
    mockUseNotifications.mockReturnValue({ ...base, deleteOne: vi.fn().mockResolvedValue(false) });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar notificación: Nuevo mensaje' }));

    expect(await screen.findByText('No se pudo eliminar la notificación. Intentá nuevamente.')).toBeInTheDocument();
  });

  it('Eliminar todas pide confirmación y recién entonces elimina', async () => {
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    const deleteAll = mockUseNotifications.mock.results[0]?.value.deleteAll;

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar todas' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('¿Eliminar todas las notificaciones?');
    expect(deleteAll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar todas' }));
    await waitFor(() => expect(deleteAll).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });

  it('Eliminar todas se puede cancelar sin borrar nada', () => {
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar todas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mockUseNotifications.mock.results[0]?.value.deleteAll).not.toHaveBeenCalled();
  });

  it('avisa si no se pudieron eliminar las notificaciones', async () => {
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item], filteredNotifications: [item], unreadCount: 1, chatUnreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 1, MESSAGES: 1, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn().mockResolvedValue(false), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar todas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, eliminar todas' }));

    expect(await screen.findByText('No se pudieron eliminar las notificaciones. Intentá nuevamente.')).toBeInTheDocument();
  });

  it('con la bandeja vacía el botón Eliminar todas queda deshabilitado', () => {
    mockUseNotifications.mockReturnValueOnce({ status: 'success', notifications: [], filteredNotifications: [], unreadCount: 0, chatUnreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 0, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    expect(screen.getByRole('button', { name: 'Eliminar todas' })).toBeDisabled();
  });

  it('muestra los filtros por categoría y lista solo las notificaciones filtradas', () => {
    const quote: AppNotification = { ...item, id: 2, type: 'QUOTATION_RECEIVED', title: 'Nueva cotización', conversationId: null };
    const setSelectedCategory = vi.fn();
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item, quote], filteredNotifications: [quote], unreadCount: 2, chatUnreadCount: 0, error: null, selectedCategory: 'QUOTES', setSelectedCategory, categoryCounts: { ALL: 2, MESSAGES: 1, QUOTES: 1, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    expect(screen.getByTestId('notification-tab-ALL')).toBeInTheDocument();
    expect(screen.getByTestId('notification-tab-MESSAGES')).toBeInTheDocument();
    expect(screen.getByText('Nueva cotización')).toBeInTheDocument();
    expect(screen.queryByText('Nuevo mensaje')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('notification-tab-MESSAGES'));
    expect(setSelectedCategory).toHaveBeenCalledWith('MESSAGES');
  });

  it('si la categoría elegida no tiene notificaciones lo indica y conserva los filtros', () => {
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item], filteredNotifications: [], unreadCount: 1, chatUnreadCount: 0, error: null, selectedCategory: 'PAYMENTS', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 1, MESSAGES: 1, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    expect(screen.getByTestId('notification-empty-category')).toBeInTheDocument();
    expect(screen.getByTestId('notification-tab-PAYMENTS')).toBeInTheDocument();
  });

  it('el profesional ve los filtros sin la categoría Mensajes', () => {
    mockRole = 'PROFESSIONAL';
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    expect(screen.getByTestId('notification-tab-QUOTES')).toBeInTheDocument();
    expect(screen.queryByTestId('notification-tab-MESSAGES')).not.toBeInTheDocument();
    mockRole = 'CLIENT';
  });

  it('los botones No leídas y Leídas filtran por estado de lectura y se desactivan con otro clic', () => {
    const read: AppNotification = { ...item, id: 3, title: 'Mensaje viejo', readAt: '2026-10-31T10:00:00Z' };
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item, read], filteredNotifications: [item, read], unreadCount: 1, chatUnreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 1, MESSAGES: 1, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    const unreadChip = screen.getByRole('button', { name: 'No leídas' });
    const readChip = screen.getByRole('button', { name: 'Leídas' });

    // Sin filtro activo se ven todas.
    expect(unreadChip).toHaveAttribute('aria-pressed', 'false');
    expect(readChip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Nuevo mensaje')).toBeInTheDocument();
    expect(screen.getByText('Mensaje viejo')).toBeInTheDocument();

    fireEvent.click(unreadChip);
    expect(unreadChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Nuevo mensaje')).toBeInTheDocument();
    expect(screen.queryByText('Mensaje viejo')).not.toBeInTheDocument();

    // Activar Leídas desactiva No leídas.
    fireEvent.click(readChip);
    expect(unreadChip).toHaveAttribute('aria-pressed', 'false');
    expect(readChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Nuevo mensaje')).not.toBeInTheDocument();
    expect(screen.getByText('Mensaje viejo')).toBeInTheDocument();

    // Otro clic lo desactiva y vuelven a verse todas.
    fireEvent.click(readChip);
    expect(readChip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Nuevo mensaje')).toBeInTheDocument();
    expect(screen.getByText('Mensaje viejo')).toBeInTheDocument();
  });

  it('si el filtro de lectura no deja notificaciones lo indica', () => {
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Leídas' }));

    expect(screen.getByTestId('notification-empty-category')).toHaveTextContent('No tenés notificaciones con estos filtros.');
  });

  it('resuelve destinos disponibles para chat y solicitudes', () => {
    expect(notificationDestination(item)).toBe('/chat?conversation=23');
    expect(notificationDestination({ ...item, conversationId: null, serviceRequestId: 9 }, 'CLIENT')).toBe('/solicitudes/9/presupuestos');
    expect(notificationDestination({ ...item, conversationId: null, serviceRequestId: 9 }, 'PROFESSIONAL')).toBe('/solicitudes/9');
  });

  it('muestra vacío y error recuperable', () => {
    mockUseNotifications.mockReturnValueOnce({ status: 'success', notifications: [], filteredNotifications: [], unreadCount: 0, chatUnreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 0, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn().mockResolvedValue(true), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    const { rerender } = render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByText('No tenés notificaciones')).toBeInTheDocument();
    mockUseNotifications.mockReturnValueOnce({ status: 'error', notifications: [], filteredNotifications: [], unreadCount: 0, chatUnreadCount: 0, error: { code: 'UNKNOWN', message: 'error' }, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 0, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn().mockResolvedValue(true), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    rerender(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  describe('US 13: notificaciones de pagos', () => {
    function LocationDisplay() {
      const location = useLocation();
      return <div data-testid="location">{location.pathname}</div>;
    }

    const settled: AppNotification = {
      ...item,
      id: 5,
      type: 'PAYMENT_SETTLED',
      title: 'Liquidación transferida',
      message: 'Se transfirieron $ 13.500,00 a tu cuenta.',
      quotationId: 5,
      serviceRequestId: 11,
      conversationId: null,
    };
    const required: AppNotification = {
      ...settled,
      id: 6,
      type: 'PAYMENT_BANK_ACCOUNT_REQUIRED',
      title: 'Cuenta bancaria requerida',
      message: 'Vinculá tu CBU o alias para recibir tus fondos.',
    };

    beforeEach(() => {
      mockRole = 'PROFESSIONAL';
      mockUseNotifications.mockReturnValue({ status: 'success', notifications: [settled, required], filteredNotifications: [settled, required], unreadCount: 2, chatUnreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 2, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 2 }, markRead: vi.fn().mockResolvedValue(undefined), markAllRead: vi.fn(), deleteOne: vi.fn().mockResolvedValue(true), deleteAll: vi.fn().mockResolvedValue(true), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
      vi.mocked(notificationService.get).mockImplementation(async (id: number) => (id === 5 ? settled : required));
    });

    it('muestra el título y el mensaje del backend de ambos tipos en la bandeja', () => {
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      expect(screen.getByText('Liquidación transferida')).toBeInTheDocument();
      expect(screen.getByText('Se transfirieron $ 13.500,00 a tu cuenta.')).toBeInTheDocument();
      expect(screen.getByText('Cuenta bancaria requerida')).toBeInTheDocument();
      expect(screen.getByText('Vinculá tu CBU o alias para recibir tus fondos.')).toBeInTheDocument();
    });

    it('al abrir PAYMENT_SETTLED lleva a las liquidaciones y la marca como leída', async () => {
      render(<MemoryRouter><NotificationsPage /><LocationDisplay /></MemoryRouter>);

      fireEvent.click(screen.getByText('Liquidación transferida'));

      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/mis-liquidaciones'));
      expect(mockUseNotifications.mock.results[0]?.value.markRead).toHaveBeenCalledWith(5);
    });

    it('al abrir PAYMENT_BANK_ACCOUNT_REQUIRED lleva a la cuenta bancaria', async () => {
      render(<MemoryRouter><NotificationsPage /><LocationDisplay /></MemoryRouter>);

      fireEvent.click(screen.getByText('Cuenta bancaria requerida'));

      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/mi-perfil/editar'));
    });
  });

  describe('colores por rol de las no leídas', () => {
    afterEach(() => {
      mockRole = 'CLIENT';
    });

    it('el profesional ve las no leídas en azul de marca y sin verde', () => {
      mockRole = 'PROFESSIONAL';
      const { container } = render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const row = screen.getByText('Nuevo mensaje').closest('li') as HTMLElement;
      expect(row.className).toMatch(/bg-brand-blue-tint/);
      expect(screen.getByText('No leída').className).toMatch(/text-brand-blue-dark/);
      expect(container.innerHTML).not.toMatch(/emerald/);
    });

    it('el cliente conserva el verde de siempre', () => {
      mockRole = 'CLIENT';
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const row = screen.getByText('Nuevo mensaje').closest('li') as HTMLElement;
      expect(row.className).toMatch(/bg-brand-green-tint/);
      expect(screen.getByText('No leída').className).toMatch(/text-brand-green-dark/);
    });

    it('los íconos de las notificaciones del cliente son verdes y sin azul', () => {
      mockRole = 'CLIENT';
      const { container } = render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const icon = (screen.getByText('Nuevo mensaje').closest('li') as HTMLElement).querySelector(
        'span[aria-hidden="true"]',
      ) as HTMLElement;
      expect(icon.className).toMatch(/text-brand-green/);
      expect(icon.className).not.toMatch(/blue/);
      expect(container.querySelectorAll('li span[aria-hidden="true"][class*="text-brand-blue"]')).toHaveLength(0);
    });

    it('las categorías (Todas, Cotizaciones…) del profesional van en azul, como el filtro de lectura, y sin verde', () => {
      mockRole = 'PROFESSIONAL';
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const selectedCategory = screen.getByTestId('notification-tab-ALL');
      expect(selectedCategory.className).toMatch(/blue/);
      expect(selectedCategory.className).not.toMatch(/green/);
      const unreadFilter = screen.getByTestId('notification-read-filter-UNREAD');
      expect(unreadFilter.className).not.toMatch(/green/);
    });

    it('las categorías del cliente siguen en verde y sin azul', () => {
      mockRole = 'CLIENT';
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const selectedCategory = screen.getByTestId('notification-tab-ALL');
      expect(selectedCategory.className).toMatch(/green/);
      expect(selectedCategory.className).not.toMatch(/blue/);
    });

    it('la tilde de "Marcar como leída" del cliente es verde, con foco verde y sin azul', () => {
      mockRole = 'CLIENT';
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const check = screen.getByRole('button', { name: /Marcar como leída: Nuevo mensaje/ });
      expect(check.className).toMatch(/text-brand-green/);
      expect(check.className).toMatch(/hover:bg-brand-green-tint/);
      expect(check.className).toMatch(/ring-brand-green/);
      expect(check.className).not.toMatch(/blue/);
      // El botón que abre la notificación tampoco usa el azul en el foco.
      expect((screen.getByText('Nuevo mensaje').closest('button') as HTMLElement).className).not.toMatch(/blue/);
    });

    it('la tilde de "Marcar como leída" del profesional sigue en azul de marca', () => {
      mockRole = 'PROFESSIONAL';
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const check = screen.getByRole('button', { name: /Marcar como leída: Nuevo mensaje/ });
      expect(check.className).toMatch(/text-brand-blue/);
      expect(check.className).toMatch(/ring-brand-blue/);
      expect(check.className).not.toMatch(/green/);
    });

    it('los íconos de las notificaciones del profesional siguen en azul de marca', () => {
      mockRole = 'PROFESSIONAL';
      render(<MemoryRouter><NotificationsPage /></MemoryRouter>);

      const icon = (screen.getByText('Nuevo mensaje').closest('li') as HTMLElement).querySelector(
        'span[aria-hidden="true"]',
      ) as HTMLElement;
      expect(icon.className).toMatch(/text-brand-blue/);
      expect(icon.className).not.toMatch(/green/);
    });
  });
});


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
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item], filteredNotifications: [item], unreadCount: 1, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 1, MESSAGES: 1, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn().mockResolvedValue(undefined), markAllRead: vi.fn().mockResolvedValue(undefined), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
  });

  it('muestra el historial y permite marcar todas', () => {
    render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Notificaciones' })).toBeInTheDocument();
    expect(screen.getByText('No leída')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Marcar todas como leídas' }));
    expect(mockUseNotifications.mock.results[0]?.value.markAllRead).toHaveBeenCalled();
  });

  it('resuelve destinos disponibles para chat y solicitudes', () => {
    expect(notificationDestination(item)).toBe('/chat?conversation=23');
    expect(notificationDestination({ ...item, conversationId: null, serviceRequestId: 9 }, 'CLIENT')).toBe('/solicitudes/9/presupuestos');
    expect(notificationDestination({ ...item, conversationId: null, serviceRequestId: 9 }, 'PROFESSIONAL')).toBe('/solicitudes/9');
  });

  it('muestra vacío y error recuperable', () => {
    mockUseNotifications.mockReturnValueOnce({ status: 'success', notifications: [], filteredNotifications: [], unreadCount: 0, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 0, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
    const { rerender } = render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByText('No tenés notificaciones')).toBeInTheDocument();
    mockUseNotifications.mockReturnValueOnce({ status: 'error', notifications: [], filteredNotifications: [], unreadCount: 0, error: { code: 'UNKNOWN', message: 'error' }, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 0, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }, markRead: vi.fn(), markAllRead: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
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
      mockUseNotifications.mockReturnValue({ status: 'success', notifications: [settled, required], filteredNotifications: [settled, required], unreadCount: 2, error: null, selectedCategory: 'ALL', setSelectedCategory: vi.fn(), categoryCounts: { ALL: 2, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 2 }, markRead: vi.fn().mockResolvedValue(undefined), markAllRead: vi.fn(), refresh: vi.fn(), simulateEvent: vi.fn(), resetSimulation: vi.fn() });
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

      await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/mi-cuenta-bancaria'));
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
      expect(row.className).toMatch(/bg-emerald-50/);
      expect(screen.getByText('No leída').className).toMatch(/text-emerald-900/);
    });
  });
});


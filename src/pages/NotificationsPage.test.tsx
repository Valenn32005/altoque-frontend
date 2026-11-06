import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationsPage } from './NotificationsPage';
import { notificationDestination } from '../utils/notifications';
import { useNotifications } from '../hooks/useNotifications';
import type { AppNotification } from '../types/notification';

vi.mock('../services/notificationService', () => ({ notificationService: { get: vi.fn() } }));
vi.mock('../hooks/useNotifications', () => ({ useNotifications: vi.fn() }));
vi.mock('../hooks/useAuth', () => ({ useAuth: () => ({ user: { role: 'CLIENT' } }) }));
vi.mock('../components/layout/DashboardLayout', () => ({ DashboardLayout: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

const item: AppNotification = { id: 1, type: 'CHAT_MESSAGE', title: 'Nuevo mensaje', message: 'Hola', quotationId: null, serviceRequestId: null, conversationId: 23, readAt: null, createdAt: '2026-10-30T21:01:00Z' };
const mockUseNotifications = vi.mocked(useNotifications);

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseNotifications.mockReturnValue({ status: 'success', notifications: [item], unreadCount: 1, error: null, markRead: vi.fn().mockResolvedValue(undefined), markAllRead: vi.fn().mockResolvedValue(undefined), refresh: vi.fn() });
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
    mockUseNotifications.mockReturnValueOnce({ status: 'success', notifications: [], unreadCount: 0, error: null, markRead: vi.fn(), markAllRead: vi.fn(), refresh: vi.fn() });
    const { rerender } = render(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByText('No tenés notificaciones')).toBeInTheDocument();
    mockUseNotifications.mockReturnValueOnce({ status: 'error', notifications: [], unreadCount: 0, error: { code: 'UNKNOWN', message: 'error' }, markRead: vi.fn(), markAllRead: vi.fn(), refresh: vi.fn() });
    rerender(<MemoryRouter><NotificationsPage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

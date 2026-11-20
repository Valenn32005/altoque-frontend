/**
 * Tests de la bandeja de notificaciones con SSE (US 16) y categorización (US 26):
 * carga, notificaciones entrantes, deduplicación por conversación, marcaje de lectura,
 * filtros por categoría y contadores.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { notificationService } from '../services/notificationService';
import { subscribeChatStream, type ChatStreamEvent } from '../services/chatStream';
import {
  emitRealtimeToast,
  getActiveConversationId,
  subscribeChatOpened,
} from '../services/realtimeEvents';
import { useNotifications } from './useNotifications';
import type { AppNotification } from '../types/notification';

vi.mock('../services/notificationService', () => ({
  notificationService: {
    list: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    delete: vi.fn(),
    deleteAll: vi.fn(),
  },
  resetMockNotifications: vi.fn(),
}));

// El hook lee el rol de la sesión para elegir los datos de demostración; aquí no hay sesión.
vi.mock('./useAuth', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../services/chatStream', () => ({
  subscribeChatStream: vi.fn(),
}));

vi.mock('../services/realtimeEvents', () => ({
  emitRealtimeToast: vi.fn(),
  getActiveConversationId: vi.fn(),
  subscribeChatOpened: vi.fn(),
}));

const mockedService = vi.mocked(notificationService);
const mockedSubscribe = vi.mocked(subscribeChatStream);
const mockedToast = vi.mocked(emitRealtimeToast);
const mockedActiveConversation = vi.mocked(getActiveConversationId);
const mockedSubscribeOpened = vi.mocked(subscribeChatOpened);

const chatNotification: AppNotification = {
  id: 42,
  type: 'CHAT_MESSAGE',
  title: 'Nuevo mensaje de Profesional Contratado',
  message: 'Llego en 10 minutos.',
  quotationId: null,
  serviceRequestId: 2003,
  conversationId: 15,
  requestTitle: 'Cerradura rota',
  readAt: null,
  createdAt: '2026-10-30T21:20:00Z',
};

const quotationNotification: AppNotification = {
  id: 41,
  type: 'QUOTATION_ACCEPTED',
  title: 'Tu cotización fue aceptada',
  message: 'Cliente aceptó tu cotización.',
  quotationId: 5,
  serviceRequestId: 11,
  conversationId: null,
  requestTitle: 'Arreglo de cañería',
  readAt: null,
  createdAt: '2026-10-30T20:00:00Z',
};

describe('useNotifications (US 16 & US 26)', () => {
  let streamListener: ((event: ChatStreamEvent) => void) | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    streamListener = null;
    mockedActiveConversation.mockReturnValue(null);
    mockedSubscribe.mockImplementation((listener) => {
      streamListener = listener;
      return () => {
        streamListener = null;
      };
    });
    mockedSubscribeOpened.mockImplementation(() => () => undefined);
  });

  const emitStream = (event: ChatStreamEvent): void => {
    act(() => {
      streamListener?.(event);
    });
  };

  it('carga la bandeja al habilitarse', async () => {
    mockedService.list.mockResolvedValue([quotationNotification]);

    const { result } = renderHook(() => useNotifications(true));

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.unreadCount).toBe(1);
  });

  it('hace una sola llamada REST aunque monten tres instancias a la vez', async () => {
    mockedService.list.mockResolvedValue([quotationNotification]);

    const layout = renderHook(() => useNotifications(true));
    const bell = renderHook(() => useNotifications(true));
    const page = renderHook(() => useNotifications(true));

    await waitFor(() => expect(page.result.current.status).toBe('success'));
    await waitFor(() => expect(layout.result.current.status).toBe('success'));
    await waitFor(() => expect(bell.result.current.status).toBe('success'));

    expect(mockedService.list).toHaveBeenCalledTimes(1);
    expect(layout.result.current.notifications).toHaveLength(1);
    expect(bell.result.current.notifications).toHaveLength(1);
    expect(page.result.current.notifications).toHaveLength(1);
  });

  it('no carga nada si está deshabilitado', () => {
    renderHook(() => useNotifications(false));
    expect(mockedService.list).not.toHaveBeenCalled();
  });

  it('agrega la notificación entrante y muestra un toast', async () => {
    mockedService.list.mockResolvedValue([]);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({ type: 'notification', payload: chatNotification });

    // El mensaje de chat no entra a la bandeja: suma al contador de Chats.
    expect(result.current.notifications).toHaveLength(0);
    expect(result.current.unreadCount).toBe(0);
    expect(result.current.chatUnreadCount).toBe(1);
    expect(mockedToast).toHaveBeenCalledWith({
      title: chatNotification.title,
      message: chatNotification.message,
      conversationId: 15,
    });
  });

  it('calcula los contadores por categoría y filtra correctamente (US 26)', async () => {
    mockedService.list.mockResolvedValue([chatNotification, quotationNotification]);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.unreadCount).toBe(1);
    expect(result.current.chatUnreadCount).toBe(1);
    expect(result.current.categoryCounts.ALL).toBe(1);
    expect(result.current.categoryCounts.MESSAGES).toBe(0);
    expect(result.current.categoryCounts.QUOTES).toBe(1);

    // Filtrar por MESSAGES: los chats no están en la bandeja
    act(() => {
      result.current.setSelectedCategory('MESSAGES');
    });

    expect(result.current.filteredNotifications).toHaveLength(0);

    // Filtrar por QUOTES
    act(() => {
      result.current.setSelectedCategory('QUOTES');
    });

    expect(result.current.filteredNotifications).toHaveLength(1);
    expect(result.current.filteredNotifications[0].id).toBe(41);
  });

  it('elimina una notificación sin tocar las demás', async () => {
    mockedService.list.mockResolvedValue([quotationNotification, { ...quotationNotification, id: 99 }]);
    mockedService.delete.mockResolvedValue(undefined);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.notifications).toHaveLength(2));

    let deleted = false;
    await act(async () => {
      deleted = await result.current.deleteOne(99);
    });

    expect(deleted).toBe(true);
    expect(mockedService.delete).toHaveBeenCalledWith(99);
    expect(result.current.notifications.map((item) => item.id)).toEqual([quotationNotification.id]);
  });

  it('si falla eliminar una notificación la restaura e informa el error', async () => {
    mockedService.list.mockResolvedValue([quotationNotification]);
    mockedService.delete.mockRejectedValue(new Error('No se pudo eliminar.'));

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.notifications).toHaveLength(1));

    let deleted = true;
    await act(async () => {
      deleted = await result.current.deleteOne(quotationNotification.id);
    });

    expect(deleted).toBe(false);
    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.error?.message).toBe('No se pudo eliminar.');
  });

  it('elimina todas las notificaciones de la bandeja', async () => {
    mockedService.list.mockResolvedValue([quotationNotification]);
    mockedService.deleteAll.mockResolvedValue(undefined);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.notifications).toHaveLength(1));

    let deleted = false;
    await act(async () => {
      deleted = await result.current.deleteAll();
    });

    expect(deleted).toBe(true);
    expect(mockedService.deleteAll).toHaveBeenCalledTimes(1);
    expect(result.current.notifications).toHaveLength(0);
    expect(result.current.unreadCount).toBe(0);
  });

  it('si falla eliminar todas restaura la bandeja e informa el error', async () => {
    mockedService.list.mockResolvedValue([quotationNotification]);
    mockedService.deleteAll.mockRejectedValue(new Error('No se pudo eliminar.'));

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.notifications).toHaveLength(1));

    let deleted = true;
    await act(async () => {
      deleted = await result.current.deleteAll();
    });

    expect(deleted).toBe(false);
    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.error?.message).toBe('No se pudo eliminar.');
  });

  it('marca todas como leídas', async () => {
    mockedService.list.mockResolvedValue([quotationNotification]);
    mockedService.markAllRead.mockResolvedValue(0);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    await act(async () => {
      await result.current.markAllRead();
    });

    expect(mockedService.markAllRead).toHaveBeenCalledTimes(1);
    expect(result.current.unreadCount).toBe(0);
    expect(result.current.categoryCounts.ALL).toBe(0);
  });

  it('comparte el contador entre instancias: marcar leída actualiza al instante a todas', async () => {
    mockedService.list.mockResolvedValue([quotationNotification, chatNotification]);
    mockedService.markRead.mockResolvedValue({ ...quotationNotification, readAt: '2026-10-30T22:00:00Z' });

    const badge = renderHook(() => useNotifications(true));
    const page = renderHook(() => useNotifications(true));
    await waitFor(() => expect(badge.result.current.unreadCount).toBe(1));
    await waitFor(() => expect(page.result.current.status).toBe('success'));

    await act(async () => {
      await page.result.current.markRead(quotationNotification.id);
    });

    expect(page.result.current.unreadCount).toBe(0);
    expect(badge.result.current.unreadCount).toBe(0);
    expect(badge.result.current.chatUnreadCount).toBe(1);
  });

  it('simula eventos interactivos (US 26)', async () => {
    mockedService.list.mockResolvedValue([]);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    act(() => {
      result.current.simulateEvent('quote');
    });

    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.notifications[0].type).toBe('QUOTATION_RECEIVED');
    expect(result.current.unreadCount).toBe(1);
    expect(result.current.categoryCounts.QUOTES).toBe(1);
  });
});

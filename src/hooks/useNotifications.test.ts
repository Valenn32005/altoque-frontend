/**
 * Tests de la bandeja de notificaciones con SSE (US 16): carga, notificaciones
 * entrantes, deduplicación por conversación, marcaje de lectura y toasts.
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
  },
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
  readAt: null,
  createdAt: '2026-10-30T20:00:00Z',
};

describe('useNotifications (US 16)', () => {
  let streamListener: ((event: ChatStreamEvent) => void) | null = null;
  let openedListener: ((conversationId: number) => void) | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    streamListener = null;
    openedListener = null;
    mockedActiveConversation.mockReturnValue(null);
    mockedSubscribe.mockImplementation((listener) => {
      streamListener = listener;
      return () => {
        streamListener = null;
      };
    });
    mockedSubscribeOpened.mockImplementation((listener) => {
      openedListener = listener;
      return () => {
        openedListener = null;
      };
    });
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

  it('no carga nada si está deshabilitado', () => {
    renderHook(() => useNotifications(false));
    expect(mockedService.list).not.toHaveBeenCalled();
  });

  it('agrega la notificación entrante y muestra un toast', async () => {
    mockedService.list.mockResolvedValue([]);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({ type: 'notification', payload: chatNotification });

    expect(result.current.notifications[0].id).toBe(42);
    expect(result.current.unreadCount).toBe(1);
    expect(mockedToast).toHaveBeenCalledWith({
      title: chatNotification.title,
      message: chatNotification.message,
      conversationId: 15,
    });
  });

  it('mantiene una sola notificación pendiente por conversación', async () => {
    mockedService.list.mockResolvedValue([]);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({ type: 'notification', payload: chatNotification });
    emitStream({
      type: 'notification',
      payload: { ...chatNotification, id: 43, message: 'Ya estoy llegando.' },
    });

    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.notifications[0].id).toBe(43);
  });

  it('marca leída sin toast si la conversación está abierta', async () => {
    mockedService.list.mockResolvedValue([]);
    mockedActiveConversation.mockReturnValue(15);
    mockedService.markRead.mockResolvedValue({
      ...chatNotification,
      readAt: '2026-10-30T21:21:00Z',
    });

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({ type: 'notification', payload: chatNotification });

    await waitFor(() => expect(mockedService.markRead).toHaveBeenCalledWith(42));
    expect(mockedToast).not.toHaveBeenCalled();
    expect(result.current.notifications).toHaveLength(0);
  });

  it('marca leídas al recibir notifications-read o chat-opened', async () => {
    mockedService.list.mockResolvedValue([chatNotification]);

    const { result } = renderHook(() => useNotifications(true));
    await waitFor(() => expect(result.current.status).toBe('success'));

    emitStream({ type: 'notifications-read', payload: { conversationId: 15 } });
    expect(result.current.notifications[0].readAt).not.toBeNull();

    const unreadAgain = { ...chatNotification, id: 44 };
    emitStream({ type: 'notification', payload: unreadAgain });
    act(() => {
      openedListener?.(15);
    });
    expect(result.current.notifications[0].readAt).not.toBeNull();
  });

  it('resincroniza la bandeja al reconectar el stream', async () => {
    mockedService.list.mockResolvedValue([]);

    renderHook(() => useNotifications(true));
    await waitFor(() => expect(mockedService.list).toHaveBeenCalledTimes(1));

    emitStream({ type: 'connected', reconnected: true });

    await waitFor(() => expect(mockedService.list).toHaveBeenCalledTimes(2));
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
  });
});

/**
 * Hook de la bandeja de notificaciones (US 9, extendido en US 16).
 *
 * La bandeja inicial se carga por REST y las notificaciones nuevas llegan por
 * SSE. Ya no hay polling: al reconectar el stream se resincroniza la lista.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationService } from '../services/notificationService';
import { subscribeChatStream } from '../services/chatStream';
import {
  emitRealtimeToast,
  getActiveConversationId,
  subscribeChatOpened,
} from '../services/realtimeEvents';
import type { AppNotification, NotificationUiError } from '../types/notification';

export type NotificationInboxStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseNotificationsResult {
  readonly status: NotificationInboxStatus;
  readonly notifications: readonly AppNotification[];
  readonly unreadCount: number;
  readonly error: NotificationUiError | null;
  readonly markRead: (notificationId: number) => Promise<void>;
  readonly markAllRead: () => Promise<void>;
  readonly refresh: () => void;
}

function toUiError(error: unknown): NotificationUiError {
  if (
    error instanceof Error &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string'
  ) {
    const typed = error as unknown as NotificationUiError;
    return { code: typed.code, message: typed.message };
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message };
  }
  return { code: 'UNKNOWN', message: 'Ocurrió un error inesperado en la bandeja.' };
}

export function useNotifications(enabled: boolean): UseNotificationsResult {
  const [status, setStatus] = useState<NotificationInboxStatus>('idle');
  const [notifications, setNotifications] = useState<readonly AppNotification[]>([]);
  const [error, setError] = useState<NotificationUiError | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (): Promise<void> => {
    if (!enabled) {
      return;
    }
    try {
      const data = await notificationService.list();
      if (!mounted.current) {
        return;
      }
      setNotifications(data);
      setError(null);
      setStatus('success');
    } catch (cause) {
      if (!mounted.current) {
        return;
      }
      setError(toUiError(cause));
      setStatus('error');
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      setNotifications([]);
      setError(null);
      return;
    }
    void load();
  }, [enabled, load]);

  const markRead = useCallback(async (notificationId: number): Promise<void> => {
    const before = notifications;
    const optimisticAt = new Date().toISOString();
    setNotifications((current) => current.map((item) => item.id === notificationId ? { ...item, readAt: item.readAt ?? optimisticAt } : item));
    try {
      const updated = await notificationService.markRead(notificationId);
      if (!mounted.current) {
        return;
      }
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === updated.id || notification.id === notificationId
            ? updated
            : notification,
        ),
      );
      setError(null);
    } catch (cause) {
      if (mounted.current) {
        setNotifications(before);
        // No bloquea por un marcaje puntual fallido; la campana reintenta.
        setError(toUiError(cause));
      }
    }
  }, [notifications]);

  const markConversationReadLocally = useCallback((conversationId: number): void => {
    const now = new Date().toISOString();
    setNotifications((current) =>
      current.map((notification) =>
        notification.conversationId === conversationId &&
        notification.readAt === null
          ? { ...notification, readAt: now }
          : notification,
      ),
    );
  }, []);

  const handleIncomingNotification = useCallback(
    (notification: AppNotification): void => {
      const isActiveConversation =
        notification.conversationId !== null &&
        notification.conversationId === getActiveConversationId();

      if (isActiveConversation) {
        void markRead(notification.id);
        return;
      }

      setNotifications((current) => {
        const withoutPendingConversation =
          notification.conversationId === null
            ? current
            : current.filter(
                (item) =>
                  !(
                    item.type === 'CHAT_MESSAGE' &&
                    item.conversationId === notification.conversationId &&
                    item.readAt === null
                  ),
              );
        return [
          notification,
          ...withoutPendingConversation.filter(
            (item) => item.id !== notification.id,
          ),
        ];
      });

      emitRealtimeToast({
        title: notification.title,
        message: notification.message,
        conversationId: notification.conversationId,
      });
    },
    [markRead],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const unsubscribeStream = subscribeChatStream((event) => {
      if (event.type === 'notification') {
        handleIncomingNotification(event.payload);
      } else if (event.type === 'notifications-read') {
        markConversationReadLocally(event.payload.conversationId);
      } else if (event.type === 'connected' && event.reconnected) {
        void load();
      }
    });
    const unsubscribeOpened = subscribeChatOpened(markConversationReadLocally);
    return () => {
      unsubscribeStream();
      unsubscribeOpened();
    };
  }, [
    enabled,
    handleIncomingNotification,
    load,
    markConversationReadLocally,
  ]);

  const markAllRead = useCallback(async (): Promise<void> => {
    const before = notifications;
    const now = new Date().toISOString();
    setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? now })));
    try {
      await notificationService.markAllRead();
      if (!mounted.current) {
        return;
      }
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          readAt: notification.readAt ?? new Date().toISOString(),
        })),
      );
      setError(null);
    } catch (cause) {
      if (mounted.current) {
        setNotifications(before);
        setError(toUiError(cause));
      }
    }
  }, [notifications]);

  const refresh = useCallback((): void => {
    void load();
  }, [load]);

  const unreadCount = notifications.filter(
    (notification) => notification.readAt === null,
  ).length;

  return {
    status,
    notifications,
    unreadCount,
    error,
    markRead,
    markAllRead,
    refresh,
  };
}

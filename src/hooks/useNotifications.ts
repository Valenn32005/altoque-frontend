/**
 * Hook de la bandeja de notificaciones (US 9): polling ligero cada 45s para
 * el badge de la campana y acciones de marcaje de lectura.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationService } from '../services/notificationService';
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

const POLL_MS = 45_000;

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
    const interval = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(interval);
  }, [enabled, load]);

  const markRead = useCallback(async (notificationId: number): Promise<void> => {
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
        // No bloquea por un marcaje puntual fallido; el polling reintenta.
        setError(toUiError(cause));
      }
    }
  }, []);

  const markAllRead = useCallback(async (): Promise<void> => {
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
        setError(toUiError(cause));
      }
    }
  }, []);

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

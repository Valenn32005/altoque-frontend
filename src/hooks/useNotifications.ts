/**
 * Hook de la bandeja de notificaciones (US 9, extendido en US 16 y US 26).
 *
 * La bandeja inicial se carga por REST y las notificaciones nuevas llegan por
 * SSE o inyecciones locales de simulación. Soporta filtros por categoría y contadores.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { notificationService, resetMockNotifications } from '../services/notificationService';
import { subscribeChatStream } from '../services/chatStream';
import {
  emitRealtimeToast,
  getActiveConversationId,
  subscribeChatOpened,
} from '../services/realtimeEvents';
import type {
  AppNotification,
  NotificationCategory,
  NotificationUiError,
} from '../types/notification';
import {
  calculateCategoryUnreadCounts,
  filterNotificationsByCategory,
} from '../utils/notificationUtils';
import {
  INITIAL_MOCK_NOTIFICATIONS,
  INITIAL_PROFESSIONAL_MOCK_NOTIFICATIONS,
} from '../services/notificationService.mock';
import { useAuth } from './useAuth';

/**
 * Store compartido de la bandeja: el header, la barra de navegación y la página
 * de notificaciones usan este hook a la vez y deben ver siempre la misma lista,
 * para que los contadores se actualicen al instante al marcar como leída.
 */
let sharedNotifications: readonly AppNotification[] = [];
let sharedOwnerId: number | null | undefined;
const sharedListeners = new Set<() => void>();

function subscribeShared(listener: () => void): () => void {
  sharedListeners.add(listener);
  return () => {
    sharedListeners.delete(listener);
  };
}

function getSharedSnapshot(): readonly AppNotification[] {
  return sharedNotifications;
}

function setSharedNotifications(
  next:
    | readonly AppNotification[]
    | ((current: readonly AppNotification[]) => readonly AppNotification[]),
): void {
  sharedNotifications = typeof next === 'function' ? next(sharedNotifications) : next;
  sharedListeners.forEach((listener) => listener());
}

export type NotificationInboxStatus = 'idle' | 'loading' | 'success' | 'error';

type SharedLoadResult = {
  readonly data: readonly AppNotification[];
  readonly error: NotificationUiError | null;
};

/**
 * Carga en vuelo compartida por todas las instancias del hook. El layout, la
 * campana y la página montan el hook a la vez; sin este guard cada una haría
 * su propio GET /notifications.
 */
let sharedLoad: Promise<SharedLoadResult> | null = null;
let sharedLoadOwnerId: number | null | undefined;

export interface UseNotificationsResult {
  readonly status: NotificationInboxStatus;
  readonly notifications: readonly AppNotification[];
  readonly filteredNotifications: readonly AppNotification[];
  readonly unreadCount: number;
  /** Conversaciones con mensajes sin leer: se muestran en el botón Chats, no en la bandeja. */
  readonly chatUnreadCount: number;
  readonly selectedCategory: NotificationCategory;
  readonly setSelectedCategory: (category: NotificationCategory) => void;
  readonly categoryCounts: Record<NotificationCategory, number>;
  readonly error: NotificationUiError | null;
  readonly markRead: (notificationId: number) => Promise<void>;
  readonly markAllRead: () => Promise<void>;
  /** Elimina todas las notificaciones de la bandeja. Resuelve `false` si el backend lo rechazó. */
  /** Elimina una notificación; devuelve true si se eliminó. */
  readonly deleteOne: (notificationId: number) => Promise<boolean>;
  readonly deleteAll: () => Promise<boolean>;
  readonly refresh: () => void;
  readonly simulateEvent: (type: 'quote' | 'completed' | 'chat' | 'payment') => void;
  readonly resetSimulation: () => void;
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
  const { user } = useAuth();
  const ownerId = user?.id ?? null;
  const isProfessional = user?.role === 'PROFESSIONAL';

  const defaultMockItems = useMemo(
    () =>
      isProfessional
        ? INITIAL_PROFESSIONAL_MOCK_NOTIFICATIONS
        : INITIAL_MOCK_NOTIFICATIONS,
    [isProfessional],
  );

  const [status, setStatus] = useState<NotificationInboxStatus>('idle');
  const notifications = useSyncExternalStore(subscribeShared, getSharedSnapshot);
  const setNotifications = setSharedNotifications;
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory>('ALL');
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
    if (sharedLoad && sharedLoadOwnerId !== ownerId) {
      sharedLoad = null;
    }
    if (!sharedLoad) {
      sharedLoadOwnerId = ownerId;
      // Si la API falla (ej. backend apagado en dev), usamos las notificaciones
      // mock iniciales. El resultado se comparte entre todas las instancias.
      const pending = notificationService
        .list()
        .then((data) => ({ data, error: null }))
        .catch((cause: unknown) => ({
          data: defaultMockItems,
          error: toUiError(cause),
        }));
      sharedLoad = pending;
      void pending.finally(() => {
        // No limpiar una carga nueva que haya empezado mientras esta terminaba.
        if (sharedLoad === pending) {
          sharedLoad = null;
        }
      });
    }
    const result = await sharedLoad;
    if (!mounted.current) {
      return;
    }
    setNotifications(result.data);
    setError(result.error);
    setStatus('success');
  }, [enabled, defaultMockItems, ownerId]);

  // Al cambiar de usuario se descarta la bandeja del anterior.
  useEffect(() => {
    if (sharedOwnerId !== ownerId) {
      sharedOwnerId = ownerId;
      setSharedNotifications([]);
    }
  }, [ownerId]);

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
    setNotifications((current) =>
      current.map((item) =>
        item.type === 'CHAT_MESSAGE' ? item : { ...item, readAt: item.readAt ?? now },
      ),
    );
    try {
      await notificationService.markAllRead();
      setError(null);
    } catch (cause) {
      if (mounted.current) {
        setNotifications(before);
        setError(toUiError(cause));
      }
    }
  }, [notifications]);

  const deleteOne = useCallback(
    async (notificationId: number): Promise<boolean> => {
      const before = notifications;
      setNotifications((current) => current.filter((item) => item.id !== notificationId));
      try {
        await notificationService.delete(notificationId);
        if (mounted.current) {
          setError(null);
        }
        return true;
      } catch (cause) {
        if (mounted.current) {
          setNotifications(before);
          setError(toUiError(cause));
        }
        return false;
      }
    },
    [notifications],
  );

  const deleteAll = useCallback(async (): Promise<boolean> => {
    const before = notifications;
    setNotifications((current) => current.filter((item) => item.type === 'CHAT_MESSAGE'));
    try {
      await notificationService.deleteAll();
      if (mounted.current) {
        setError(null);
      }
      return true;
    } catch (cause) {
      if (mounted.current) {
        setNotifications(before);
        setError(toUiError(cause));
      }
      return false;
    }
  }, [notifications]);

  const refresh = useCallback((): void => {
    void load();
  }, [load]);

  const simulateEvent = useCallback(
    (type: 'quote' | 'completed' | 'chat' | 'payment'): void => {
      const id = Date.now();
      const now = new Date().toISOString();
      let newNotification: AppNotification;

      switch (type) {
        case 'quote':
          newNotification = {
            id,
            type: 'QUOTATION_RECEIVED',
            title: 'Paula B. te envió una cotización de $85.000',
            message: 'Presupuesto para reparación de cerradura.',
            quotationId: id,
            serviceRequestId: 501,
            conversationId: null,
            requestTitle: 'Cerradura rota',
            professionalName: 'Paula B.',
            amount: 85000,
            readAt: null,
            createdAt: now,
          };
          break;
        case 'completed':
          newNotification = {
            id,
            type: 'SERVICE_REQUEST_COMPLETED',
            title: 'Paula B. marcó el trabajo como finalizado',
            message: 'El trabajo fue completado con éxito.',
            quotationId: null,
            serviceRequestId: 501,
            conversationId: null,
            requestTitle: 'Cerradura rota',
            professionalName: 'Paula B.',
            amount: null,
            readAt: null,
            createdAt: now,
          };
          break;
        case 'chat':
          newNotification = {
            id,
            type: 'CHAT_MESSAGE',
            title: 'Paula B.: Ya estoy en camino',
            message: 'Ya estoy en camino al domicilio.',
            quotationId: null,
            serviceRequestId: 501,
            conversationId: 202,
            requestTitle: 'Cerradura rota',
            professionalName: 'Paula B.',
            amount: null,
            readAt: null,
            createdAt: now,
          };
          break;
        case 'payment':
          newNotification = {
            id,
            type: 'PAYMENT_RELEASED',
            title: 'Pago liberado con éxito',
            message: 'Se acreditó el pago del trabajo finalizado.',
            quotationId: null,
            serviceRequestId: 501,
            conversationId: null,
            requestTitle: 'Cerradura rota',
            professionalName: 'Paula B.',
            amount: 80000,
            readAt: null,
            createdAt: now,
          };
          break;
      }

      handleIncomingNotification(newNotification);
    },
    [handleIncomingNotification],
  );

  const resetSimulation = useCallback((): void => {
    resetMockNotifications(defaultMockItems);
    setNotifications([...defaultMockItems]);
  }, [defaultMockItems]);

  // Los mensajes de chat no entran a la bandeja: tienen su propio contador en "Chats".
  const inboxNotifications = useMemo(
    () => notifications.filter((notification) => notification.type !== 'CHAT_MESSAGE'),
    [notifications],
  );

  const unreadCount = useMemo(
    () => inboxNotifications.filter((notification) => notification.readAt === null).length,
    [inboxNotifications],
  );

  const chatUnreadCount = useMemo(
    () =>
      notifications.filter(
        (notification) => notification.type === 'CHAT_MESSAGE' && notification.readAt === null,
      ).length,
    [notifications],
  );

  const filteredNotifications = useMemo(
    () => filterNotificationsByCategory(inboxNotifications, selectedCategory),
    [inboxNotifications, selectedCategory],
  );

  const categoryCounts = useMemo(
    () => calculateCategoryUnreadCounts(inboxNotifications),
    [inboxNotifications],
  );

  return {
    status,
    notifications: inboxNotifications,
    filteredNotifications,
    unreadCount,
    chatUnreadCount,
    selectedCategory,
    setSelectedCategory,
    categoryCounts,
    error,
    markRead,
    markAllRead,
    deleteOne,
    deleteAll,
    refresh,
    simulateEvent,
    resetSimulation,
  };
}

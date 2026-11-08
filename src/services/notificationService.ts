/**
 * Servicio de notificaciones in-app (US 9): hook -> service -> apiClient.
 * Solo lectura y marcaje de lectura; la creación vive en el backend.
 */
import axios from 'axios';
import apiClient from './apiClient';
import {
  NOTIFICATION_ERROR_MESSAGES,
  NotificationApiError,
  isAppNotification,
  isAppNotificationList,
  type AppNotification,
} from '../types/notification';
import type { ApiErrorResponse } from '../types/clientProfile';

export const NOTIFICATIONS_BASE_PATH = '/api/v1/notifications';

function isApiErrorResponse(data: unknown): data is ApiErrorResponse {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.timestamp === 'string' &&
    typeof candidate.status === 'number' &&
    typeof candidate.error === 'string' &&
    typeof candidate.message === 'string' &&
    typeof candidate.path === 'string'
  );
}

function mapStatusToCode(statusCode: number): keyof typeof NOTIFICATION_ERROR_MESSAGES {
  switch (statusCode) {
    case 401:
      return 'UNAUTHORIZED';
    default:
      return statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

function getResponseMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return null;
  }
  const message = (data as { message?: unknown }).message;
  return typeof message === 'string' && message.trim().length > 0 ? message : null;
}

function mapError(error: unknown): NotificationApiError {
  if (error instanceof NotificationApiError) {
    return error;
  }
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const statusCode = error.response.status;
      const apiError = isApiErrorResponse(error.response.data)
        ? error.response.data
        : undefined;
      const message = getResponseMessage(error.response.data);
      const code = mapStatusToCode(statusCode);
      return new NotificationApiError(
        message ?? NOTIFICATION_ERROR_MESSAGES[code],
        code,
        statusCode,
        false,
        apiError,
      );
    }
    return new NotificationApiError(
      NOTIFICATION_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return new NotificationApiError(error.message, 'UNKNOWN');
  }
  return new NotificationApiError(NOTIFICATION_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

export interface INotificationService {
  /** Notificaciones del usuario (más recientes primero), con paginación y filtro opcional. */
  list(options?: { page?: number; size?: number; leida?: boolean }): Promise<readonly AppNotification[]>;
  /** Obtiene el detalle y marca como leída si correspondía. */
  get(notificationId: number): Promise<AppNotification>;
  /** Marca una notificación propia como leída. */
  markRead(notificationId: number): Promise<AppNotification>;
  /** Marca todas las propias como leídas; devuelve el nuevo contador. */
  markAllRead(): Promise<number>;
}

export const notificationRealService: INotificationService = {
  async list(options = {}): Promise<readonly AppNotification[]> {
    try {
      const response = await apiClient.get<unknown>(NOTIFICATIONS_BASE_PATH, { params: options });
      if (!isAppNotificationList(response.data)) {
        throw new NotificationApiError(
          NOTIFICATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async get(notificationId: number): Promise<AppNotification> {
    try {
      const response = await apiClient.get<unknown>(`${NOTIFICATIONS_BASE_PATH}/${notificationId}`);
      if (!isAppNotification(response.data)) throw new NotificationApiError(NOTIFICATION_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN', response.status);
      return response.data;
    } catch (error: unknown) { throw mapError(error); }
  },

  async markRead(notificationId: number): Promise<AppNotification> {
    try {
      const response = await apiClient.patch<unknown>(
        `${NOTIFICATIONS_BASE_PATH}/${notificationId}/leida`,
      );
      if (!isAppNotification(response.data)) {
        throw new NotificationApiError(
          NOTIFICATION_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async markAllRead(): Promise<number> {
    try {
      const response = await apiClient.patch<{
        unreadCount?: unknown;
      }>(`${NOTIFICATIONS_BASE_PATH}/leidas`);
      const unreadCount = response.data.unreadCount;
      return typeof unreadCount === 'number' ? unreadCount : 0;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const notificationService: INotificationService = notificationRealService;

/**
 * Servicio del chat interno Cliente–Profesional (US 9, extendido en US 16).
 * Flujo: hook -> service -> apiClient.
 *
 * Endpoints:
 * - `GET  /api/v1/chat/conversations`
 * - `GET  /api/v1/chat/conversations/{id}/messages`
 * - `POST /api/v1/chat/conversations/{id}/messages`        (texto)
 * - `POST /api/v1/chat/conversations/{id}/messages/images` (multipart)
 */
import axios from 'axios';
import apiClient from './apiClient';
import { chatMockService } from './chatService.mock';
import {
  CHAT_ERROR_MESSAGES,
  ChatApiError,
  isChatMessage,
  isChatMessageList,
  isConversationSummaryList,
  type ChatMessage,
  type ConversationSummary,
} from '../types/chat';
import type { ApiErrorResponse } from '../types/clientProfile';
import { validateChatImage } from '../utils/chatValidation';

export const CHAT_BASE_PATH = '/api/v1/chat/conversations';
export const CHAT_PRESENCE_PATH = '/api/v1/chat/presence';

const MAX_MESSAGE_LENGTH = 2000;
const IMAGE_UPLOAD_TIMEOUT_MS = 60000;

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

function mapStatusToCode(statusCode: number): keyof typeof CHAT_ERROR_MESSAGES {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CHAT_READ_ONLY';
    case 413:
      return 'IMAGE_TOO_LARGE';
    case 415:
      return 'UNSUPPORTED_IMAGE';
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

function mapError(error: unknown): ChatApiError {
  if (error instanceof ChatApiError) {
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
      return new ChatApiError(
        message ?? CHAT_ERROR_MESSAGES[code],
        code,
        statusCode,
        false,
        apiError,
      );
    }
    return new ChatApiError(
      CHAT_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return new ChatApiError(error.message, 'UNKNOWN');
  }
  return new ChatApiError(CHAT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

function validateConversationId(conversationId: number): void {
  if (!Number.isSafeInteger(conversationId) || conversationId <= 0) {
    throw new ChatApiError(
      'El identificador de la conversación debe ser un entero positivo.',
      'VALIDATION_ERROR',
      400,
    );
  }
}

function validateContent(content: string): void {
  const trimmed = content.trim();
  if (trimmed.length === 0) {
    throw new ChatApiError(
      'El mensaje no puede estar vacío.',
      'VALIDATION_ERROR',
      400,
    );
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw new ChatApiError(
      'El mensaje no puede superar los 2000 caracteres.',
      'VALIDATION_ERROR',
      400,
    );
  }
}

function validateImage(file: File): void {
  const result = validateChatImage(file);
  if (result.valid) {
    return;
  }
  const code = result.code === 'FILE_TOO_LARGE' ? 'IMAGE_TOO_LARGE' : 'VALIDATION_ERROR';
  throw new ChatApiError(result.message ?? CHAT_ERROR_MESSAGES[code], code, 400);
}

function buildImageFormData(file: File): FormData {
  const formData = new FormData();
  formData.append('file', file);
  return formData;
}

export interface IChatService {
  listConversations(): Promise<readonly ConversationSummary[]>;
  listMessages(conversationId: number): Promise<readonly ChatMessage[]>;
  sendMessage(conversationId: number, content: string): Promise<ChatMessage>;
  sendImage(conversationId: number, file: File): Promise<ChatMessage>;
  /** Heartbeat de presencia (US 16); el error no debe romper la UI. */
  sendPresencePing(): Promise<void>;
}

export const chatRealService: IChatService = {
  async listConversations(): Promise<readonly ConversationSummary[]> {
    try {
      const response = await apiClient.get<unknown>(CHAT_BASE_PATH);
      if (!isConversationSummaryList(response.data)) {
        throw new ChatApiError(
          CHAT_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async listMessages(conversationId: number): Promise<readonly ChatMessage[]> {
    validateConversationId(conversationId);
    try {
      const response = await apiClient.get<unknown>(
        `${CHAT_BASE_PATH}/${conversationId}/messages`,
      );
      if (!isChatMessageList(response.data)) {
        throw new ChatApiError(
          CHAT_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async sendMessage(conversationId: number, content: string): Promise<ChatMessage> {
    validateConversationId(conversationId);
    const trimmed = content.trim();
    validateContent(trimmed);
    try {
      const response = await apiClient.post<unknown>(
        `${CHAT_BASE_PATH}/${conversationId}/messages`,
        { content: trimmed },
      );
      if (!isChatMessage(response.data)) {
        throw new ChatApiError(
          CHAT_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async sendImage(conversationId: number, file: File): Promise<ChatMessage> {
    validateConversationId(conversationId);
    validateImage(file);
    try {
      const response = await apiClient.post<unknown>(
        `${CHAT_BASE_PATH}/${conversationId}/messages/images`,
        buildImageFormData(file),
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: IMAGE_UPLOAD_TIMEOUT_MS,
        },
      );
      if (!isChatMessage(response.data)) {
        throw new ChatApiError(
          CHAT_ERROR_MESSAGES.UNKNOWN,
          'UNKNOWN',
          response.status,
        );
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async sendPresencePing(): Promise<void> {
    try {
      await apiClient.post(CHAT_PRESENCE_PATH);
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const chatService: IChatService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? chatMockService
    : chatRealService;

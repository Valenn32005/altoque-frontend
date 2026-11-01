/**
 * Servicio del chat interno mínimo (US 9): hook -> service -> apiClient.
 * Los endpoints del backend responden 404 a terceros; el front solo mapea
 * errores como los demás services del repo.
 */
import axios from 'axios';
import apiClient from './apiClient';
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

export const CHAT_BASE_PATH = '/api/v1/chat/conversations';

const MAX_MESSAGE_LENGTH = 2000;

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
    case 404:
      return 'NOT_FOUND';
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

export interface IChatService {
  listConversations(): Promise<readonly ConversationSummary[]>;
  listMessages(conversationId: number): Promise<readonly ChatMessage[]>;
  sendMessage(conversationId: number, content: string): Promise<ChatMessage>;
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
};

export const chatService: IChatService = chatRealService;

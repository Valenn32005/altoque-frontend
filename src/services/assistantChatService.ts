import axios from 'axios';
import apiClient from './apiClient';
import { assistantChatMockService } from './assistantChatService.mock';
import {
  AssistantChatApiError,
  type AssistantChatPayload,
  type AssistantChatResponse,
} from '../types/assistantChat';

export interface AssistantChatService {
  sendMessage(
    requestId: number,
    payload: AssistantChatPayload
  ): Promise<AssistantChatResponse>;
}

export const assistantChatServiceReal: AssistantChatService = {
  async sendMessage(
    requestId: number,
    payload: AssistantChatPayload
  ): Promise<AssistantChatResponse> {
    if (!requestId || requestId <= 0) {
      throw new AssistantChatApiError('ID de solicitud inválido', 400, 'INVALID_REQUEST_ID');
    }

    if (!payload.message || !payload.message.trim()) {
      throw new AssistantChatApiError('El mensaje no puede estar vacío', 400, 'EMPTY_MESSAGE');
    }

    try {
      const response = await apiClient.post<AssistantChatResponse>(
        `/api/v1/clients/me/service-requests/${requestId}/assistant/chat`,
        payload
      );
      return {
        reply: response.data.reply,
        quotationCards: response.data.quotationCards ?? [],
      };
    } catch (err: unknown) {
      if (err instanceof AssistantChatApiError) {
        throw err;
      }

      if (axios.isAxiosError(err)) {
        const status = err.response?.status ?? 500;
        const responseData = err.response?.data as { message?: string } | undefined;
        const message =
          responseData?.message ??
          (status === 503
            ? 'El asistente no está disponible temporalmente'
            : status === 429
            ? 'Hiciste demasiadas consultas seguidas. Esperá unos segundos y volvé a intentarlo.'
            : status === 401 || status === 403
            ? 'Acceso denegado o sesión expirada'
            : 'Error al comunicarse con el asistente');
        const code =
          status === 503
            ? 'SERVICE_UNAVAILABLE'
            : status === 429
            ? 'TOO_MANY_REQUESTS'
            : status === 401
            ? 'UNAUTHORIZED'
            : status === 403
            ? 'FORBIDDEN'
            : 'ASSISTANT_ERROR';

        throw new AssistantChatApiError(message, status, code);
      }

      throw new AssistantChatApiError('Error de red al conectar con el asistente', 500, 'NETWORK_ERROR');
    }
  },
};

const isMockEnabled = import.meta.env.VITE_ENABLE_MOCK_API === 'true';

export const assistantChatService: AssistantChatService = isMockEnabled
  ? assistantChatMockService
  : assistantChatServiceReal;

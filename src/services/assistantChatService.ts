import axios from 'axios';
import apiClient from './apiClient';
import { assistantChatMockService } from './assistantChatService.mock';
import {
  AssistantChatApiError,
  type AssistantChatPayload,
  type AssistantChatResponse,
  type QuotationCardItem,
} from '../types/assistantChat';

export interface AssistantChatService {
  sendMessage(
    requestId: number,
    payload: AssistantChatPayload
  ): Promise<AssistantChatResponse>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * US-39: valida cada tarjeta antes de entregarla a la UI. Un proveedor
 * compatible podría devolver campos faltantes o con otro tipo; se descartan
 * las tarjetas inválidas en lugar de romper el renderizado.
 */
function parseQuotationCard(value: unknown): QuotationCardItem | null {
  if (!isRecord(value)) {
    return null;
  }

  const { quotationId, professionalName, amount, estimatedDays, rating } = value;
  if (typeof quotationId !== 'number' || !Number.isFinite(quotationId)) {
    return null;
  }
  if (typeof professionalName !== 'string' || !professionalName.trim()) {
    return null;
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return null;
  }
  if (typeof estimatedDays !== 'number' || !Number.isFinite(estimatedDays)) {
    return null;
  }

  const estimatedMinutes = value.estimatedMinutes;
  return {
    quotationId,
    professionalName: professionalName.trim(),
    amount,
    ...(typeof estimatedMinutes === 'number' && Number.isFinite(estimatedMinutes)
      ? { estimatedMinutes }
      : {}),
    estimatedDays,
    rating: typeof rating === 'number' && Number.isFinite(rating) ? rating : null,
    hasDocumentation: value.hasDocumentation === true,
  };
}

/**
 * US-39: la respuesta debe tener un `reply` de texto no vacío. Si el proveedor
 * devuelve otra forma (por ejemplo un objeto de error), se informa como error
 * del asistente en lugar de mostrar contenido vacío.
 */
function parseAssistantResponse(data: unknown): AssistantChatResponse {
  if (!isRecord(data) || typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new AssistantChatApiError(
      'El asistente devolvió una respuesta inválida',
      502,
      'INVALID_RESPONSE'
    );
  }

  const rawCards = Array.isArray(data.quotationCards) ? data.quotationCards : [];
  const quotationCards = rawCards
    .map(parseQuotationCard)
    .filter((card): card is QuotationCardItem => card !== null);

  return {
    reply: data.reply.trim(),
    quotationCards,
  };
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
      return parseAssistantResponse(response.data);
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

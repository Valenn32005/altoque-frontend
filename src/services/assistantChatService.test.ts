import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios, { type AxiosResponse } from 'axios';
import apiClient from './apiClient';
import { assistantChatServiceReal } from './assistantChatService';

vi.mock('./apiClient', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('assistantChatServiceReal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates invalid requestId before calling network', async () => {
    await expect(
      assistantChatServiceReal.sendMessage(0, {
        message: 'Hola',
        conversationHistory: [],
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_REQUEST_ID',
    });
  });

  it('validates empty message before calling network', async () => {
    await expect(
      assistantChatServiceReal.sendMessage(10, {
        message: '   ',
        conversationHistory: [],
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'EMPTY_MESSAGE',
    });
  });

  it('returns reply and quotationCards on 200 OK', async () => {
    const mockData = {
      reply: 'Te recomiendo a Juan',
      quotationCards: [
        {
          quotationId: 1,
          professionalName: 'Juan Pérez',
          amount: 10000,
          estimatedDays: 2,
          rating: 4.8,
          hasDocumentation: true,
        },
      ],
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: mockData,
      status: 200,
    });

    const res = await assistantChatServiceReal.sendMessage(10, {
      message: 'Recomendame a alguien',
      conversationHistory: [],
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/clients/me/service-requests/10/assistant/chat',
      {
        message: 'Recomendame a alguien',
        conversationHistory: [],
      }
    );
    expect(res.reply).toBe('Te recomiendo a Juan');
    expect(res.quotationCards).toHaveLength(1);
    expect(res.quotationCards?.[0].professionalName).toBe('Juan Pérez');
  });

  it('defaults quotationCards to empty array if missing in response', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { reply: 'Solo respuesta de texto' },
      status: 200,
    });

    const res = await assistantChatServiceReal.sendMessage(10, {
      message: 'Hola',
      conversationHistory: [],
    });

    expect(res.reply).toBe('Solo respuesta de texto');
    expect(res.quotationCards).toEqual([]);
  });

  it('rejects a response without a valid reply', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { reply: '   ' },
      status: 200,
    });

    await expect(
      assistantChatServiceReal.sendMessage(10, {
        message: 'Hola',
        conversationHistory: [],
      })
    ).rejects.toMatchObject({
      name: 'AssistantChatApiError',
      statusCode: 502,
      code: 'INVALID_RESPONSE',
    });
  });

  it('discards malformed quotation cards but keeps valid ones', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        reply: 'Te recomiendo a Juan',
        quotationCards: [
          { quotationId: '101', professionalName: 'Inválida' },
          {
            quotationId: 102,
            professionalName: 'Juan Pérez',
            amount: 10000,
            estimatedMinutes: 960,
            estimatedDays: 1,
            rating: 4.8,
            hasDocumentation: true,
          },
        ],
      },
      status: 200,
    });

    const res = await assistantChatServiceReal.sendMessage(10, {
      message: 'Hola',
      conversationHistory: [],
    });

    expect(res.quotationCards).toHaveLength(1);
    expect(res.quotationCards?.[0]).toMatchObject({
      quotationId: 102,
      estimatedMinutes: 960,
    });
  });

  it('transforms 503 error into AssistantChatApiError', async () => {
    const axiosError = new axios.AxiosError('Service Unavailable');
    axiosError.response = {
      status: 503,
      data: { message: 'Servicio en mantenimiento' },
      statusText: 'Service Unavailable',
      headers: {},
      config: {} as AxiosResponse['config'],
    };

    vi.mocked(apiClient.post).mockRejectedValueOnce(axiosError);

    await expect(
      assistantChatServiceReal.sendMessage(10, {
        message: 'Hola',
        conversationHistory: [],
      })
    ).rejects.toMatchObject({
      name: 'AssistantChatApiError',
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Servicio en mantenimiento',
    });
  });

  it('transforms 401 error into AssistantChatApiError', async () => {
    const axiosError = new axios.AxiosError('Unauthorized');
    axiosError.response = {
      status: 401,
      data: {},
      statusText: 'Unauthorized',
      headers: {},
      config: {} as AxiosResponse['config'],
    };

    vi.mocked(apiClient.post).mockRejectedValueOnce(axiosError);

    await expect(
      assistantChatServiceReal.sendMessage(10, {
        message: 'Hola',
        conversationHistory: [],
      })
    ).rejects.toMatchObject({
      name: 'AssistantChatApiError',
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Acceso denegado o sesión expirada',
    });
  });
});

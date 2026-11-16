import { describe, it, expect } from 'vitest';
import {
  AssistantChatApiError,
  type AssistantChatMessage,
  type AssistantChatPayload,
  type AssistantChatResponse,
  type QuotationCardItem,
} from './assistantChat';

describe('assistantChat types and errors', () => {
  it('instantiates AssistantChatApiError with default parameters', () => {
    const error = new AssistantChatApiError('Error default');
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AssistantChatApiError);
    expect(error.message).toBe('Error default');
    expect(error.statusCode).toBe(500);
    expect(error.code).toBe('ASSISTANT_ERROR');
    expect(error.name).toBe('AssistantChatApiError');
  });

  it('instantiates AssistantChatApiError with custom status and code', () => {
    const error = new AssistantChatApiError('Servicio no disponible', 503, 'SERVICE_UNAVAILABLE');
    expect(error.statusCode).toBe(503);
    expect(error.code).toBe('SERVICE_UNAVAILABLE');
    expect(error.message).toBe('Servicio no disponible');
  });

  it('type check passes for well-formed AssistantChatMessage and AssistantChatResponse', () => {
    const quotation: QuotationCardItem = {
      quotationId: 10,
      professionalName: 'Carlos Gómez',
      amount: 15000,
      estimatedDays: 3,
      rating: 4.9,
      hasDocumentation: true,
    };

    const response: AssistantChatResponse = {
      reply: 'Recomendación lista',
      quotationCards: [quotation],
    };

    const payload: AssistantChatPayload = {
      message: '¿Cuál es la más rápida?',
      conversationHistory: [{ role: 'user', content: 'Hola' }],
    };

    const message: AssistantChatMessage = {
      id: 'msg-1',
      role: 'assistant',
      content: response.reply,
      status: 'delivered',
      quotationCards: response.quotationCards,
      timestamp: Date.now(),
    };

    expect(payload.message).toBe('¿Cuál es la más rápida?');
    expect(message.quotationCards?.[0].professionalName).toBe('Carlos Gómez');
    expect(message.status).toBe('delivered');
  });
});

import {
  type AssistantChatPayload,
  type AssistantChatResponse,
} from '../types/assistantChat';

export const assistantChatMockService = {
  async sendMessage(
    requestId: number,
    payload: AssistantChatPayload
  ): Promise<AssistantChatResponse> {
    if (!requestId || requestId <= 0) {
      throw new Error('ID de solicitud inválido');
    }

    const trimmed = payload.message.trim().toLowerCase();

    // Simular latencia de red en mock
    await new Promise((resolve) => setTimeout(resolve, 300));

    if (trimmed.includes('económica') || trimmed.includes('precio') || trimmed.includes('barata')) {
      return {
        reply:
          'La propuesta más económica entre los profesionales con documentación verificada es la de Juan Pérez.',
        quotationCards: [
          {
            quotationId: 101,
            professionalName: 'Juan Pérez',
            amount: 25000,
            estimatedMinutes: 2880,
            estimatedDays: 2,
            rating: 4.8,
            hasDocumentation: true,
          },
        ],
      };
    }

    if (trimmed.includes('rápida') || trimmed.includes('tiempo') || trimmed.includes('plazo')) {
      return {
        reply:
          'La cotización con menor tiempo estimado de ejecución es la de Romina Véliz, completando el trabajo en 1 día.',
        quotationCards: [
          {
            quotationId: 102,
            professionalName: 'Romina Véliz',
            amount: 32000,
            estimatedMinutes: 1440,
            estimatedDays: 1,
            rating: 4.9,
            hasDocumentation: true,
          },
        ],
      };
    }

    return {
      reply:
        'Puedo ayudarte a comparar las cotizaciones recibidas según precio, plazo de ejecución, calificación y documentación verificada. ¿Qué preferís priorizar?',
      quotationCards: [],
    };
  },
};

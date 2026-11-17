export type MessageStatus = 'sending' | 'delivered' | 'error';

export type AssistantChatRole = 'user' | 'assistant';

/**
 * Resumen de cotización devuelto por el asistente dentro de sus recomendaciones.
 */
export interface QuotationCardItem {
  readonly quotationId: number;
  readonly professionalName: string;
  readonly amount: number;
  /** Duración estimada en minutos (fuente principal para el formato del plazo). */
  readonly estimatedMinutes?: number | null;
  readonly estimatedDays: number;
  /** `null` cuando el profesional todavía no tiene reseñas. */
  readonly rating: number | null;
  readonly hasDocumentation: boolean;
}

/**
 * Entrada individual dentro del historial de mensajes intercambiado con el backend.
 */
export interface HistoryMessageItem {
  readonly role: AssistantChatRole;
  readonly content: string;
}

/**
 * Payload enviado al endpoint POST /api/v1/clients/me/service-requests/{requestId}/assistant/chat
 */
export interface AssistantChatPayload {
  readonly message: string;
  readonly conversationHistory: readonly HistoryMessageItem[];
}

/**
 * Respuesta devuelta por el asistente contextual de cotizaciones.
 */
export interface AssistantChatResponse {
  readonly reply: string;
  readonly quotationCards?: readonly QuotationCardItem[];
}

/**
 * Mensaje estructurado para renderizado y control local en memoria.
 */
export interface AssistantChatMessage {
  readonly id: string;
  readonly role: AssistantChatRole;
  readonly content: string;
  readonly status: MessageStatus;
  readonly quotationCards?: readonly QuotationCardItem[];
  readonly timestamp: number;
  readonly errorMessage?: string;
}

/**
 * Error personalizado para fallos de la API del asistente.
 */
export class AssistantChatApiError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode: number = 500, code: string = 'ASSISTANT_ERROR') {
    super(message);
    this.name = 'AssistantChatApiError';
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AssistantChatApiError.prototype);
  }
}

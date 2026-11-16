# Data Model: Chatbot Asistente Contextual de Cotizaciones (US-39)

## TypeScript Definitions & Data Entities

```typescript
// src/types/assistantChat.ts

export type MessageStatus = 'sending' | 'delivered' | 'error';
export type AssistantChatRole = 'user' | 'assistant';

/**
 * Resumen de cotización devuelto por el asistente dentro de sus recomendaciones.
 */
export interface QuotationCardItem {
  readonly quotationId: number;
  readonly professionalName: string;
  readonly amount: number;
  readonly estimatedDays: number;
  readonly rating: number;
  readonly hasDocumentation: boolean;
}

/**
 * Entrada individual dentro del historial de mensajes enviado al backend.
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
 * Mensaje enriquecido para el estado y renderizado local en el cliente.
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
 * Error tipado para fallos de la API del asistente.
 */
export class AssistantChatApiError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode: number = 500, code: string = 'ASSISTANT_ERROR') {
    super(message);
    this.name = 'AssistantChatApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}
```

## State Transitions (Hook Lifecycle)

```
[IDLE (Empty / Prior messages)]
        │
        ▼ (User types & triggers Send)
[VALIDATION CHECK] ──(Empty / isProcessing)──> [CANCEL / NO-OP]
        │ (Valid non-empty text)
        ▼
[APPEND OPTIMISTIC USER MESSAGE (status: 'sending')]
        │
        ├──> [SET isProcessing = true]
        │
        ├──> [CALL assistantChatService.postMessage(requestId, payload)]
        │
        ├── [SUCCESS 200]
        │       │
        │       ├──> Update User Message status: 'delivered'
        │       ├──> Append Assistant Message (reply, quotationCards, status: 'delivered')
        │       └──> Set isProcessing = false
        │
        └── [FAILURE (Network / 500 / 503)]
                │
                ├──> Update User Message status: 'error'
                ├──> Set error banner with retry option
                └──> Set isProcessing = false

[RETRY ACTION]
        │
        ▼
Re-dispatches last failed user message maintaining existing conversation history.

[CLOSE / RESET ACTION]
        │
        ▼
Clears all in-memory messages and resets state to empty array.
```

# Research & Technical Decisions: Chatbot Asistente Contextual de Cotizaciones (US-39)

## Context & Objectives
US-39 define un asistente virtual conversacional en el frontend para clientes con solicitudes abiertas que tengan cotizaciones.
El asistente recomienda y compara cotizaciones según precio, tiempos, calificación y documentación.
El contrato técnico y arquitectural debe adherirse a la constitución de AlToque y las reglas del repositorio.

---

## Decision 1: Scope de Tipado TypeScript y Separación de Tipos
- **Decision**: Crear `src/types/assistantChat.ts` con interfaces explícitas e inmutables:
  - `MessageStatus`: `'sending' | 'delivered' | 'error'`
  - `AssistantChatRole`: `'user' | 'assistant'`
  - `QuotationCardItem`: `{ quotationId: number; professionalName: string; amount: number; estimatedDays: number; rating: number; hasDocumentation: boolean; }`
  - `AssistantChatPayload`: `{ message: string; conversationHistory: Array<{ role: AssistantChatRole; content: string }> }`
  - `AssistantChatResponse`: `{ reply: string; quotationCards?: QuotationCardItem[] }`
  - `AssistantChatMessage`: `{ id: string; role: AssistantChatRole; content: string; status: MessageStatus; quotationCards?: QuotationCardItem[]; timestamp: number; errorMessage?: string; }`
- **Rationale**: Cumple el Principio II (Strict Type Safety & Backend DTO Parity). Separar en `assistantChat.ts` evita colisiones con `src/types/chat.ts` (que modela el chat P2P Cliente-Profesional con sockets/SSE).
- **Alternatives considered**: Extender `src/types/chat.ts`. Rechazado porque los DTOs y propósitos son completamente distintos (P2P vs Asistente IA contextual por solicitud).

---

## Decision 2: Servicio API y Patrón de Mocking
- **Decision**: Crear `src/services/assistantChatService.ts` (y su contraparte mock `src/services/assistantChatService.mock.ts` con el switch condicional estándar `VITE_ENABLE_MOCK_API === 'true'`).
  - Endpoint real: `POST /api/v1/clients/me/service-requests/{requestId}/assistant/chat`
  - Usa `apiClient` con headers automáticos `Authorization: Bearer <token>`.
  - Mapeo de errores estricto: lanza `AssistantChatApiError` con statusCode, code y mensaje amigable.
  - Manejo de respuestas 401/403: capturado para delegar la redirección o sesión expirada.
- **Rationale**: Cumple con el Principio I (Component & Service Separation) y la convención de mock por servicio del proyecto.
- **Alternatives considered**: Llamadas directas en el hook. Prohibido por la constitución.

---

## Decision 3: Custom Hook `useAssistantChat` y Ciclo de Vida en Memoria
- **Decision**: Diseñar `useAssistantChat(requestId: number)` con estado local exclusivo:
  - Estado: `messages: AssistantChatMessage[]`, `isProcessing: boolean`, `error: string | null`.
  - Acciones:
    - `sendMessage(text: string): Promise<void>`
    - `retryLastMessage(): Promise<void>`
    - `resetChat(): void`
  - Reglas de control:
    - Previene doble envío si `isProcessing` es true o el texto está vacío tras `trim()`.
    - Genera mensaje optimista en el chat con estado `'sending'`.
    - Al fallar: marca el mensaje con estado `'error'`, guarda el texto para reintento y setea el mensaje de error para feedback visual.
    - Al reintentar: reenvía el último mensaje del usuario manteniendo intacto el historial previo acumulado.
    - Al desmontar o llamar `resetChat`: limpia el array de mensajes a su estado inicial.
- **Rationale**: Cumple con el requerimiento de memoria efímera sin localStorage ni persistencia entre sesiones.

---

## Decision 4: Jerarquía y Diseño de Componentes UI
- **Decision**: Crear los componentes en `src/components/assistant/`:
  1. `QuotationCard.tsx`: Tarjeta compacta con tokens `border-brand-line`, `bg-white`, nombre del profesional, monto formateado en ARS, calificación con estrellas, días estimados, badge de documentación verificada y botón "Ver detalle de cotización" (navega a `clientQuotationDetailPath(requestId, quotationId)` o `clientQuotationListPath(requestId)`).
  2. `ChatMessage.tsx`: Burbuja con alineación diferenciada:
     - `user`: fondo `bg-brand-blue` o `bg-brand-ink`, texto blanco, alineado a la derecha.
     - `assistant`: fondo `bg-brand-ice` / `bg-slate-100`, texto `text-brand-ink`, alineado a la izquierda, con avatar del asistente y renderizado de `QuotationCard` si existen tarjetas.
     - Botón de reintento en caso de fallo (`status === 'error'`).
  3. `TypingIndicator.tsx`: Animación accesible con 3 puntos saltarines usando Tailwind CSS.
  4. `ChatInput.tsx`: Contenedor inferior con `textarea` accesible, soporte Enter para enviar, Shift+Enter para salto de línea, auto-trim y botón de envío deshabilitado durante `isProcessing` o entrada vacía.
  5. `AssistantChatWidget.tsx`: Diálogo / drawer flotante responsive (anclado abajo a la derecha en desktop, modal pantalla completa/bottom-sheet en mobile) con botón de cerrar que invoca `resetChat()`.
  6. `AssistantChatTrigger.tsx`: Botón flotante o banner con icono de chatbot (ej. `Sparkles` / `Bot` de Lucide), visible únicamente si `user?.role === 'CLIENT'` y la solicitud tiene cotizaciones (`quotationsCount > 0`).
- **Rationale**: Cumple con el Principio VI (Visual Fidelity & UI Reference Compliance) y garantiza accesibilidad y coherencia visual con el resto de la app.

---

## Decision 5: Puntos de Integración en la Aplicación
- **Decision**:
  - Integrar `AssistantChatTrigger` y `AssistantChatWidget` en:
    1. `src/pages/ClientSolicitudDetailPage.tsx`: en la vista de detalle de solicitud del cliente.
    2. `src/pages/ClientQuotationsPage.tsx`: en la cabecera/resumen de cotizaciones recibidas.
- **Rationale**: Cubre los puntos naturales de consulta donde el cliente revisa su solicitud y analiza las propuestas recibidas.

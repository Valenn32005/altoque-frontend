# Tasks: Chatbot Asistente Contextual de Cotizaciones (US-39)

**Input**: Design documents from `/specs/39-chatbot-asistente-cotizaciones/` (`plan.md`, `spec.md`, `data-model.md`, `contracts/assistant-chat-contract.md`, `quickstart.md`, `research.md`).
**Prerequisites**: React 19, TypeScript 5, Vite 8, Tailwind CSS, Axios, Vitest + React Testing Library.
**Tests**: Se incluyen tareas de tests unitarios explícitos para cada tipo, servicio, hook y componente conforme a los requerimientos del usuario y la constitución.
**Organization**: Tareas estructuradas en orden secuencial según los 10 pasos del plan, agrupadas en Setup, Foundational y Fases de Historias de Usuario (US1, US2, US3) más verificación final.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Ejecutable en paralelo (archivos independientes, sin dependencias bloqueantes directas)
- **[Story]**: Etiqueta de historia de usuario (`[US1]`, `[US2]`, `[US3]`)
- Rutas de archivo absolutas o relativas al repositorio `src/...`

---

## Phase 1: Setup (Step 1 — Types & Schemas)

**Purpose**: Definir los modelos de datos, interfaces TypeScript estrictas y excepciones sin uso de `any` para todo el flujo del asistente.

- [X] T001 [P] Crear interfaces de datos y tipos en `src/types/assistantChat.ts` (`MessageStatus`, `AssistantChatRole`, `QuotationCardItem`, `HistoryMessageItem`, `AssistantChatPayload`, `AssistantChatResponse`, `AssistantChatMessage` y clase `AssistantChatApiError`).
- [X] T002 [P] Crear tests unitarios para los tipos y clase de error en `src/types/assistantChat.test.ts`.

---

## Phase 2: Foundational (Step 2 — API Service Layer)

**Purpose**: Capa de servicio y mock para interactuar con el endpoint `POST /api/v1/clients/me/service-requests/{requestId}/assistant/chat` utilizando `apiClient`.

- [X] T003 Implementar servicio real `assistantChatServiceReal` y mock `assistantChatServiceMock` en `src/services/assistantChatService.mock.ts` y exportador condicional `assistantChatService` en `src/services/assistantChatService.ts` respetando la convención de `VITE_ENABLE_MOCK_API`.
- [X] T004 [P] Crear tests unitarios en `src/services/assistantChatService.test.ts` verificando respuesta 200 con tarjetas, respuesta sin tarjetas, captura de errores 400, 401/403, 500 y 503 con `AssistantChatApiError`.

---

## Phase 3: User Story 1 - Consulta y recomendación contextual de cotizaciones (Priority: P1) 🎯 MVP

**Goal**: Permitir al cliente enviar preguntas en lenguaje natural, recibir respuestas del asistente con indicador de escritura, historial en memoria y tarjetas de cotización interactivas.

**Independent Test**: Abrir una solicitud con cotizaciones recibidas, enviar un mensaje sobre preferencias, observar el indicador de escritura (`isProcessing`), recibir la respuesta con `QuotationCards` y navegar al detalle de la cotización.

### Tests for User Story 1
- [X] T005 [P] [US1] Crear tests para el hook `useAssistantChat` en `src/hooks/useAssistantChat.test.ts` (envío exitoso, incorporación optimista de mensajes, almacenamiento en memoria sin localStorage y bloqueo de doble envío).
- [X] T006 [P] [US1] Crear tests para el componente `QuotationCard` en `src/components/assistant/QuotationCard.test.tsx` (renderizado de profesional, monto, días, rating, badge de documentación y acción de navegación).
- [X] T007 [P] [US1] Crear tests para el componente `TypingIndicator` en `src/components/assistant/TypingIndicator.test.tsx` (accesibilidad y animación visual).
- [X] T008 [P] [US1] Crear tests para el componente `ChatInput` en `src/components/assistant/ChatInput.test.tsx` (validación de campos no vacíos/espacios, envío por botón, tecla Enter y salto de línea con Shift+Enter).
- [X] T009 [P] [US1] Crear tests para el componente `ChatMessage` en `src/components/assistant/ChatMessage.test.tsx` (burbujas diferenciadas user/assistant y renderizado condicional de `QuotationCards`).

### Implementation for User Story 1
- [X] T010 [US1] Implementar custom hook `useAssistantChat` en `src/hooks/useAssistantChat.ts` (Step 3: historial en memoria local únicamente, `sendMessage`, flags `isProcessing`, acumulación de `conversationHistory` para el payload y llamada a `assistantChatService`).
- [X] T011 [P] [US1] Implementar componente `QuotationCard` en `src/components/assistant/QuotationCard.tsx` (Step 4: tarjeta resumida con profesional, monto formateado, tiempo en días, calificación con estrella, badge `hasDocumentation` y botón "Ver detalle de cotización" navegando mediante `clientQuotationDetailPath`).
- [X] T012 [P] [US1] Implementar componente `TypingIndicator` en `src/components/assistant/TypingIndicator.tsx` (Step 6: indicador de 3 puntos con animación `animate-bounce` y tokens visuales `brand-*`).
- [X] T013 [P] [US1] Implementar componente `ChatInput` en `src/components/assistant/ChatInput.tsx` (Step 7: textarea con auto-trim, envío por click o Enter sin Shift, Shift+Enter para salto de línea y deshabilitación durante `isProcessing`).
- [X] T014 [US1] Implementar componente `ChatMessage` en `src/components/assistant/ChatMessage.tsx` (Step 5: renderizado de mensaje con estilos `brand-*` según rol, e incrustación de lista de `QuotationCard` si están presentes en la respuesta).

**Checkpoint**: En este punto, los bloques atómicos conversacionales y el hook de orquestación de mensajes y tarjetas funcionan de manera independiente y verificada.

---

## Phase 4: User Story 2 - Resiliencia, control de errores y recuperación en el chat (Priority: P2)

**Goal**: Manejar fallos de conectividad, respuestas de error de backend (ej. 500/503), bloqueo de doble envío y reintento del último mensaje fallido sin pérdida de historial.

**Independent Test**: Simular error 503 o fallo de red en la llamada del asistente, verificar la notificación de error en el chat y el estado del mensaje como fallido, y ejecutar la acción "Reintentar" comprobando que se despache el mismo mensaje manteniendo el historial previo.

### Tests for User Story 2
- [X] T015 [P] [US2] Extender tests en `src/hooks/useAssistantChat.test.ts` verificando el flujo de fallo de red/503, marcado de estado de mensaje en `'error'`, y ejecución de `retryLastMessage()` conservando el historial previo.
- [X] T016 [P] [US2] Extender tests en `src/components/assistant/ChatMessage.test.tsx` verificando la visualización del estado `'error'` y disparo del callback de reintento.

### Implementation for User Story 2
- [X] T017 [US2] Implementar en `src/hooks/useAssistantChat.ts` la función `retryLastMessage()`, captura de errores de red o códigos HTTP (400, 500, 503) y persistencia del texto fallido para reintento inmediato sin duplicar envíos.
- [X] T018 [US2] Conectar en `src/components/assistant/ChatMessage.tsx` la alerta visual de mensaje no entregado con botón interactivo de "Reintentar".

**Checkpoint**: El chat es completamente resiliente ante fallas de backend y red, permitiendo reintentar sin romper el contexto conversacional.

---

## Phase 5: User Story 3 - Restricción de acceso, widget contenedor y ciclo de vida (Priority: P3)

**Goal**: Orquestar el chat en un widget flotante accesible (`AssistantChatWidget`), controlar el acceso mediante `AssistantChatTrigger` solo para rol `CLIENT` con cotizaciones, y resetear el historial en memoria al cerrar.

**Independent Test**: Abrir la página de detalle con rol profesional o sin cotizaciones y verificar que el trigger no se muestra. Iniciar sesión como cliente con cotizaciones, abrir el widget, interactuar, cerrarlo y reabrirlo verificando que el historial se reinició.

### Tests for User Story 3
- [X] T019 [P] [US3] Crear tests unitarios para `AssistantChatWidget` en `src/components/assistant/AssistantChatWidget.test.tsx` (apertura, renderizado de mensajes y typing indicator, banner de error global y ejecución de `resetChat()` al cerrar).
- [X] T020 [P] [US3] Crear tests unitarios para `AssistantChatTrigger` en `src/components/assistant/AssistantChatTrigger.test.tsx` (ocultamiento si el rol no es `CLIENT`, si no está autenticado o si `quotationsCount <= 0`, visibilidad y click handler cuando cumple condiciones).

### Implementation for User Story 3
- [X] T021 [US3] Implementar componente contenedor `AssistantChatWidget` en `src/components/assistant/AssistantChatWidget.tsx` (Step 8: ventana flotante responsive con scroll automático, header con título y botón de cerrar, cuerpo con lista de mensajes, `TypingIndicator`, feedback de error y footer con `ChatInput`; invoca `resetChat()` al desmontar o cerrar).
- [X] T022 [US3] Implementar componente `AssistantChatTrigger` en `src/components/assistant/AssistantChatTrigger.tsx` (Step 9: botón flotante/contextual con icono de Lucide `Sparkles`/`Bot`, verificado contra `useAuth()` para rol `CLIENT` y prop `quotationsCount > 0`).
- [X] T023 [US3] Integrar `AssistantChatTrigger` y `AssistantChatWidget` en `src/pages/ClientSolicitudDetailPage.tsx` (Step 10: integrar en el detalle de solicitud del cliente con paso de `requestId` y `quotationsCount`).
- [X] T024 [P] [US3] Integrar `AssistantChatTrigger` y `AssistantChatWidget` en `src/pages/ClientQuotationsPage.tsx` (Step 10: integrar en la cabecera/listado de cotizaciones recibidas con paso de `requestId` y `quotationsCount`).

**Checkpoint**: El asistente está plenamente integrado en las vistas de solicitud de cliente, restringido por roles y con ciclo de vida limpio.

---

## Phase 6: Polish, Integration Tests & Cross-Cutting Verification

**Purpose**: Verificación cruzada, integración y aseguramiento de calidad del frontend.

- [X] T025 Actualizar tests existentes de páginas en `src/pages/ClientSolicitudDetailPage.test.tsx` y `src/pages/ClientQuotationsPage.test.tsx` asegurando que la integración del asistente no degrade los flujos existentes y valide la presencia condicional del trigger.
- [X] T026 [P] Ejecutar verificación de linteo de código con `npm run lint` y corregir cualquier discrepancia de estilo.
- [X] T027 [P] Ejecutar comprobación estricta de tipos con `npm run typecheck` (`tsc --noEmit`).
- [X] T028 Ejecutar suite completa de tests de la feature con `npm run test` y validar los criterios definidos en `specs/39-chatbot-asistente-cotizaciones/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies
1. **Setup (Phase 1 / Step 1)**: Base inmutable de tipos. Sin dependencias.
2. **Foundational (Phase 2 / Step 2)**: Servicio API y mock. Depende de Phase 1.
3. **User Story 1 (Phase 3 / Steps 3-7)**: Depende de Phase 1 y 2. Desarrolla el core conversacional y tarjetas de cotización.
4. **User Story 2 (Phase 4)**: Depende de US1. Incorpora reintento de mensajes y resiliencia ante errores.
5. **User Story 3 (Phase 5 / Steps 8-10)**: Depende de US1 y US2. Implementa el widget contenedor, el trigger condicional y su inserción en las vistas.
6. **Polish & Verification (Phase 6)**: Depende de todas las fases anteriores.

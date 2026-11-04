---

description: "Task list for US 16 chat frontend"
---

# Tasks: US 16 — Chat en Tiempo Real entre Cliente y Profesional (Frontend)

**Input**: Design documents from `/specs/16-chat-tiempo-real/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/chat-frontend-contract.md, quickstart.md

**Tests**: Incluidos por convención del repositorio (Vitest + RTL) y porque `plan.md` y `quickstart.md` definen la matriz de verificación. Escribir los tests antes de la implementación y confirmar que fallan.

**Organization**: Tareas agrupadas por historia de usuario para implementación y prueba independiente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias incompletas)
- **[Story]**: Historia de usuario a la que pertenece (US1–US4)
- Rutas de archivo exactas en cada descripción

## Path Conventions

Proyecto único (SPA React): `src/` en la raíz del repositorio. Tests junto al archivo probado (`*.test.ts`, `*.test.tsx`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparar la estructura y verificar el punto de partida.

- [x] T001 Crear el directorio `src/components/chat/` y confirmar que las rutas `CHAT_PATH` / `chatConversationPath` en `src/constants/routes.ts` y la ruta protegida `/chat` en `src/App.tsx` ya existen sin cambios.
- [x] T002 [P] Verificar la línea base ejecutando `npm run typecheck` y `npm run test src/pages/ChatPage.test.tsx` en la raíz del repositorio y registrar en el PR los resultados previos a los cambios.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: DTOs, validación, servicio y hook compartidos por todas las historias.

**⚠️ CRITICAL**: Ninguna historia puede implementarse hasta completar esta fase.

- [x] T003 Extender `src/types/chat.ts`: agregar `MessageType = 'TEXT' | 'IMAGE'`; `ChatAttachment { imageUrl: string (no vacía); contentType: 'image/jpeg' | 'image/png'; sizeBytes: number entero 1..5242880; originalFilename: string | null }`; en `ChatMessage` agregar `type: MessageType` y `attachment: ChatAttachment | null` con la invariante `type === 'IMAGE' ⇔ attachment !== null y content === null`; en `ConversationSummary` agregar `lastMessageType: MessageType | null`; ampliar `ChatErrorCode` con `FORBIDDEN`, `CHAT_READ_ONLY`, `IMAGE_TOO_LARGE`, `UNSUPPORTED_IMAGE` y sus mensajes por defecto; actualizar `isChatAttachment`, `isChatMessage`, `isConversationSummary`.
- [x] T004 [P] Crear `src/utils/chatValidation.ts` con `CHAT_MAX_IMAGE_BYTES = 5 * 1024 * 1024` (5242880), `CHAT_ALLOWED_EXTENSIONS = ['jpg','jpeg','png']`, `CHAT_ALLOWED_MIME_TYPES = ['image/jpeg','image/png']`, `validateChatImage(file)` (`EMPTY_FILE` si `size <= 0`; `INVALID_FORMAT` si extensión o MIME informado no permitido; `FILE_TOO_LARGE` si `size > 5242880`) y `formatFileSize(bytes)`.
- [x] T005 Extender `src/services/chatService.ts`: agregar `sendImage(conversationId, file)` con `validateChatImage` previo y `POST /api/v1/chat/conversations/{id}/messages/images` multipart campo `file`, `headers: { 'Content-Type': 'multipart/form-data' }`, `timeout: 60000`; mapear 400→`VALIDATION_ERROR`, 401→`UNAUTHORIZED`, 403→`FORBIDDEN`, 404→`NOT_FOUND`, 409→`CHAT_READ_ONLY`, 413→`IMAGE_TOO_LARGE`, 415→`UNSUPPORTED_IMAGE`, 5xx→`SERVER_ERROR`, sin respuesta→`NETWORK_ERROR`; priorizar el `message` del backend; seleccionar `chatService` real/mock según `import.meta.env.VITE_ENABLE_MOCK_API === 'true'`.
- [x] T006 [P] Crear `src/services/chatService.mock.ts`: estado en memoria de conversaciones y mensajes; `sendMessage`/`sendImage` con `id` incremental, `mine: true` y `createdAt` ISO; `URL.createObjectURL(file)` como `imageUrl`; simular `CHAT_READ_ONLY` (409) para conversaciones marcadas como finalizadas y `IMAGE_TOO_LARGE`/`UNSUPPORTED_IMAGE` como defensa en profundidad.
- [x] T007 Actualizar `src/hooks/useChat.ts`: merge de mensajes por `id` al refrescar (sin duplicados), conservar polling de 5 s en thread y 30 s en bandeja, agregar `sendImage`, `isUploading` y `readOnly` (se activa con `CHAT_READ_ONLY` y desactiva los envíos), manteniendo `send`, `sendError`, `reload`.
- [x] T008 [P] Actualizar fixtures y mocks de tests existentes para los nuevos campos obligatorios (`type: 'TEXT'`, `attachment: null`, `lastMessageType: null`) en `src/pages/ChatPage.test.tsx` y `src/pages/ClientQuotationsAcceptance.test.tsx`.

**Checkpoint**: Tipos, validación, servicio y hook listos; las historias pueden implementarse.

---

## Phase 3: User Story 1 — Conversar por texto con la contraparte contratada (Priority: P1) 🎯 MVP

**Goal**: Bandeja y thread con envío/recepción de texto (1–2000 caracteres), orden cronológico, autoría diferenciada y refresco automático.

**Independent Test**: Con una cotización aceptada, abrir `/chat?conversation=1`, enviar un texto y verificar que aparece con autor y hora, que un mensaje vacío no se envía y que la contraparte lo ve en ≤ 5 s.

### Tests for User Story 1

- [x] T009 [P] [US1] Crear `src/services/chatService.test.ts` cubriendo `listConversations` (200/401), `listMessages` (200/404), `sendMessage` (200, 400 vacío, 400 > 2000, 409, error de red) y el mensaje de backend prioritario.
- [x] T010 [P] [US1] Crear `src/hooks/useChat.test.ts` cubriendo carga inicial, polling, `send` con éxito/fallo y merge sin duplicados.
- [x] T011 [P] [US1] Actualizar `src/pages/ChatPage.test.tsx` cubriendo listado, estado vacío, error con "Reintentar", apertura por query param, envío de texto y bloqueo de mensajes vacíos.

### Implementation for User Story 1

- [x] T012 [P] [US1] Crear `src/components/chat/ChatMessageBubble.tsx` con alineación por `mine`, `whitespace-pre-line`, hora con `Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' })` y `data-testid="chat-message"`.
- [x] T013 [P] [US1] Crear `src/components/chat/ChatConversationList.tsx` con estados loading/error+reintento/vacío/lista, enlaces a `chatConversationPath(id)`, `data-testid="chat-conversation-item"` y vista previa de `lastMessagePreview`.
- [x] T014 [US1] Crear `src/components/chat/ChatComposer.tsx` con input `aria-label="Nuevo mensaje"`, `maxLength=2000`, envío deshabilitado si el texto está vacío o `isSending`, y conservación del borrador cuando `onSendText` retorna `false`; botón `data-testid="send-chat-message"`.
- [x] T015 [US1] Refactorizar `src/pages/ChatPage.tsx` para usar `ChatConversationList`, `ChatMessageBubble` y `ChatComposer`, manteniendo rutas, `DashboardLayout`, scroll al final y `data-testid` existentes.

**Checkpoint**: Chat de texto completo y testeable de forma independiente (MVP).

---

## Phase 4: User Story 2 — Enviar fotos de la falla al profesional (Priority: P2)

**Goal**: Envío de imágenes `.jpg`/`.jpeg`/`.png` de hasta 5 MB (5242880 bytes), con validación previa, miniatura y lightbox.

**Independent Test**: Adjuntar un `.jpg` de 3 MB y verlo en ambas sesiones; rechazar un `.gif`, un archivo de 6 MB y un archivo vacío con mensajes claros; ampliar y cerrar la imagen con Escape.

### Tests for User Story 2

- [x] T016 [P] [US2] Crear `src/utils/chatValidation.test.ts` cubriendo archivo válido, vacío, extensión/MIME inválido, exactamente 5242880 bytes (válido) y 5242881 bytes (rechazado), y `formatFileSize`.
- [x] T017 [P] [US2] Ampliar `src/services/chatService.test.ts` con `sendImage`: multipart al endpoint `/messages/images`, 413→`IMAGE_TOO_LARGE`, 415→`UNSUPPORTED_IMAGE`, 409→`CHAT_READ_ONLY` y rechazo local sin petición.
- [x] T018 [P] [US2] Ampliar `src/pages/ChatPage.test.tsx` con render de imagen (`chat-message-image`), apertura/cierre del lightbox (`chat-image-dialog`, Escape), error de validación local y estado de subida.
- [x] T019 [P] [US2] Crear `src/services/chatService.mock.test.ts` verificando selección por `VITE_ENABLE_MOCK_API` y envío de imagen en mock.

### Implementation for User Story 2

- [x] T020 [P] [US2] Crear `src/components/chat/ChatImageLightbox.tsx` con `role="dialog"`, `aria-modal="true"`, `aria-label="Imagen del chat"`, cierre por botón/fondo/Escape y devolución de foco; imagen con `toMediaSrc` y nombre original si existe.
- [x] T021 [US2] Extender `src/components/chat/ChatMessageBubble.tsx` para `type === 'IMAGE'`: `<img src={toMediaSrc(attachment.imageUrl)} loading="lazy" alt="Imagen enviada por …">` como botón (`data-testid="chat-message-image"`) que abre el lightbox.
- [x] T022 [US2] Extender `src/components/chat/ChatComposer.tsx` con `input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png"` (`data-testid="chat-image-input"`), botón adjuntar (`chat-attach-image`), `validateChatImage` antes de llamar a `onSendImage`, `role="alert"` con el mensaje y estado `aria-busy` mientras sube.
- [x] T023 [US2] Integrar en `src/pages/ChatPage.tsx` el estado del lightbox y `onSendImage` provisto por `useChatMessages`.

**Checkpoint**: Texto + imágenes funcionando de forma independiente.

---

## Phase 5: User Story 3 — Compartir indicaciones de ubicación (Priority: P2)

**Goal**: Indicaciones como texto libre/dirección con enlaces a mapas clickeables que se abren en pestaña nueva sin perder la conversación.

**Independent Test**: Enviar "Av. Corrientes 1234, piso 3, depto B" y un enlace de mapa; verificar multilínea preservada y enlace `target="_blank" rel="noopener noreferrer"`.

### Tests for User Story 3

- [x] T024 [P] [US3] Ampliar `src/pages/ChatPage.test.tsx` con un mensaje multilínea y un enlace `https://maps.google.com/...`, verificando que el `<a>` tiene `target="_blank"` y `rel="noopener noreferrer"`, y que un texto sin URL no genera enlaces.

### Implementation for User Story 3

- [x] T025 [US3] Extender `src/components/chat/ChatMessageBubble.tsx` para detectar URLs `http(s)://…` y renderizarlas como `<a target="_blank" rel="noopener noreferrer">` sin usar `dangerouslySetInnerHTML`.

**Checkpoint**: Indicaciones de ubicación usables y verificables de forma independiente.

---

## Phase 6: User Story 4 — Acceder al chat solo cuando corresponde y revisar historial (Priority: P3)

**Goal**: Descubrimiento en navegación, control de acceso, historial completo y modo solo lectura al finalizar/cancelar la contratación.

**Independent Test**: Un usuario sin cotizaciones aceptadas ve estado vacío; un tercero recibe "La conversación no existe o no participás de ella."; en un trabajo finalizado se lee el historial pero el composer está deshabilitado con aviso.

### Tests for User Story 4

- [x] T026 [P] [US4] Ampliar `src/components/layout/DashboardLayout.test.tsx` verificando que el ítem "Chats" aparece para `CLIENT` y `PROFESSIONAL`, navega a `/chat` y se marca activo en esa ruta.
- [x] T027 [P] [US4] Ampliar `src/pages/ChatPage.test.tsx` con: 404 de conversación ajena, estado vacío sin cotizaciones y paso a solo lectura tras 409 (aviso `chat-read-only-notice` y controles deshabilitados).
- [x] T028 [P] [US4] Ampliar `src/hooks/useChat.test.ts` verificando que `readOnly` pasa a `true` con `CHAT_READ_ONLY` y que no se vuelve a llamar al servicio al intentar enviar.
- [x] T029 [P] [US4] Ampliar `src/services/chatService.mock.test.ts` con el escenario de conversación finalizada que responde 409.

### Implementation for User Story 4

- [x] T030 [US4] Agregar en `src/components/layout/DashboardLayout.tsx` el enlace "Chats" (`MessageCircle`) a `CHAT_PATH` visible para ambos roles, con estado activo cuando `location.pathname.startsWith(CHAT_PATH)`.
- [x] T031 [US4] Implementar en `src/pages/ChatPage.tsx` y `src/components/chat/ChatComposer.tsx` el modo solo lectura: deshabilitar texto y adjunto, mostrar el aviso con `data-testid="chat-read-only-notice"` y conservar el historial.
- [x] T032 [US4] Verificar y ajustar (si hace falta) los accesos existentes desde `src/components/solicitudes/ClientQuotationCard.tsx` y `src/components/solicitudes/QuotationSentIndicator.tsx` hacia `chatConversationPath`, sin duplicar lógica.

**Checkpoint**: Las cuatro historias funcionan de forma independiente.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T033 [P] Revisar accesibilidad: foco del lightbox, `aria-live="polite"` para mensajes nuevos, etiquetas de los controles y cierre con Escape.
- [x] T034 [P] Revisar fidelidad visual (Principio VI): tokens `brand-*`, `font-heading`, `rounded-card`, estados hover/disabled/focus en `src/components/chat/*` y `src/pages/ChatPage.tsx`.
- [x] T035 Ejecutar la validación de `specs/16-chat-tiempo-real/quickstart.md` en modo mock y registrar resultados.
- [x] T036 Ejecutar `npm run typecheck`, `npm run lint` y `npm run test` completos en la raíz del repositorio y corregir cualquier regresión.
- [x] T037 [P] Actualizar `README.md` con el flujo de chat (texto, imágenes, solo lectura) y la variable `VITE_ENABLE_MOCK_API` aplicada al chat.

## Phase 8: Adaptación a wireframes y presencia (US 16 — iteración de diseño)

- [x] T038 Backend: migración `V121__user_last_seen.sql`, campo `lastSeenAt` en `User`, `updateLastSeenAt` en `UserRepository`.
- [x] T039 Backend: `counterpartOnline` en `ConversationSummaryDTO` (derivado de las conexiones SSE activas) y `POST /api/v1/chat/presence` (`ChatPresenceController`, 204) como endpoint de compatibilidad.
- [x] T040 Backend: tests de presencia (`ChatConversationServiceImplTest`, `ChatPresenceControllerSecurityTest`) y contrato `chat-api.yaml` actualizado.
- [x] T041 Frontend: `counterpartOnline` en tipos/mocks y `sendPresencePing` en `IChatService`.
- [x] T042 Frontend: `usePresenceHeartbeat` (30 s) montado en `DashboardLayout` y chip "En línea"/"Desconectado" en `ChatThreadHeader`.
- [x] T043 Frontend: rediseño de `ChatPage` a dos paneles, `ChatAvatar`, `ChatConversationList` y burbujas según wireframes.
- [x] T044 Frontend: `ChatComposer` con panel de adjuntos multiselección (N mensajes, errores por fila) y panel de ubicación.
- [x] T045 Frontend: estado "chat no disponible" en "Presupuestos recibidos" y botón Chat bloqueado (`client-quotation-chat-locked`).
- [x] T046 Tests de la iteración (adjuntos múltiples, ubicación, presencia, panel bloqueado) y validación `typecheck` + `lint` + `test` + `build`.

## Phase 9: Tiempo real con SSE y notificaciones (US 16 — iteración de tiempo real)

> Reemplaza el polling y el heartbeat de la Fase 8. La entrega sigue siendo REST; el servidor notifica por SSE.

- [x] T047 Backend: `ChatStreamService`/`ChatStreamServiceImpl` con registro en memoria de `SseEmitter`, heartbeat cada 20 s y broadcast de presencia al conectar/desconectar.
- [x] T048 Backend: `GET /api/v1/chat/stream` (`ChatStreamController`, `text/event-stream`) y JWT por query param `token` en `JwtAuthenticationFilter`.
- [x] T049 Backend: notificaciones `CHAT_MESSAGE` (`V123__chat_notifications.sql`, `conversation_id`, `NotificationRepository`, `NotificationMapper`, `NotificationInboxServiceImpl`) con una pendiente por conversación.
- [x] T050 Backend: `ChatSendResult` y push SSE de `chat-message`/`notification` al enviar; `notifications-read` al abrir el historial. Tests de stream, seguridad, filtro JWT y notificaciones.
- [x] T051 Frontend: `src/services/chatStream.ts` (singleton `EventSource`, backoff, guards de eventos) y `useChatStreamStatus`.
- [x] T052 Frontend: `RealtimeChatBridge` y aviso de reconexión en `DashboardLayout`; `useChat` sin polling con resync al reconectar.
- [x] T053 Frontend: `useNotifications` por SSE, deduplicación por conversación, marcaje de lectura y toasts in-app (`RealtimeToasts`).
- [x] T054 Frontend: campana con ícono `MessageCircle` y navegación a `/chat?conversation=id`; `ChatPage` publica conversación activa y `chat-opened`.
- [x] T055 Frontend: eliminar `usePresenceHeartbeat` y `sendPresencePing` (la presencia surge de la conexión SSE).
- [x] T056 Infra/docs: `nginx.conf`/`nginx.conf.template` con `location = /api/v1/chat/stream` (sin access log ni buffering), README y contrato actualizados.
- [x] T057 Tests y validación final: `chatStream.test.ts`, `useChat.test.ts`, `useNotifications.test.ts`, `RealtimeToasts.test.tsx`, `NotificationBell.test.tsx`, `DashboardLayout.test.tsx`; `typecheck` + `lint` + `test` + `build`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup y BLOQUEA todas las historias.
- **User Stories (Phase 3+)**: dependen de Foundational; pueden ir en paralelo entre sí si se respeta el orden de archivos compartidos.
- **Polish (Phase 7)**: depende de las historias implementadas.

### User Story Dependencies

- **US1 (P1)**: única dependencia de Foundational. Es el MVP.
- **US2 (P2)**: depende de Foundational y reutiliza `ChatMessageBubble`/`ChatComposer` de US1 (T012/T014).
- **US3 (P2)**: depende de Foundational y extiende `ChatMessageBubble` de US1 (T012).
- **US4 (P3)**: depende de Foundational y de `ChatPage`/`ChatComposer` de US1 (T014/T015); reutiliza `readOnly` de T007.

### Within Each User Story

- Tests antes de implementación (deben fallar).
- Componentes hoja antes que la página.
- Servicio/hook antes de la integración en la página.

### Parallel Opportunities

- T002, T004, T006, T008 en Foundational (archivos distintos).
- US1: T009, T010, T011 (tests) y T012, T013 (componentes hoja) en paralelo.
- US2: T016–T019 (tests) en paralelo; T020 (lightbox) en paralelo con T021/T022.
- US3: T024 mientras se implementa T025.
- US4: T026–T029 (tests) en paralelo.
- Polish: T033, T034, T037 en paralelo.

---

## Parallel Example: User Story 1

```bash
# Tests en paralelo
Task: "Crear src/services/chatService.test.ts (US1)"
Task: "Crear src/hooks/useChat.test.ts (US1)"
Task: "Actualizar src/pages/ChatPage.test.tsx (US1)"

# Componentes hoja en paralelo
Task: "Crear src/components/chat/ChatMessageBubble.tsx"
Task: "Crear src/components/chat/ChatConversationList.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "Crear src/utils/chatValidation.test.ts"
Task: "Ampliar src/services/chatService.test.ts con sendImage"
Task: "Ampliar src/pages/ChatPage.test.tsx con imágenes"
Task: "Crear src/services/chatService.mock.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Fase 1 (Setup).
2. Completar Fase 2 (Foundational).
3. Completar Fase 3 (US1: texto).
4. **STOP and VALIDATE**: `npm run test src/pages/ChatPage.test.tsx` + prueba manual de texto.
5. Demo del MVP.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. US1 → chat de texto (MVP).
3. US2 → fotos de la falla.
4. US3 → indicaciones de ubicación.
5. US4 → navegación, acceso y solo lectura.
6. Polish → accesibilidad, fidelidad visual y validación completa.

### Parallel Team Strategy

1. El equipo completa Setup + Foundational.
2. Luego: Dev A → US1; al terminar US1, Dev B → US2 y Dev C → US3; Dev D → US4 (coordinando los archivos compartidos `ChatPage.tsx` y `ChatMessageBubble.tsx`).

---

## Notes

- `[P]` = archivos distintos y sin dependencias incompletas.
- Los tests deben fallar antes de implementar.
- No introducir `any` ni URLs hardcodeadas (Principios II y IV).
- Validación cliente obligatoria de imágenes antes del POST (Principio III).
- Verificar `npm run typecheck` y `npm run lint` al cerrar cada historia.

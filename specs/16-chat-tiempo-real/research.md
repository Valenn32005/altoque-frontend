# Research: US 16 — Chat en Tiempo Real entre Cliente y Profesional (Frontend)

## Contexto

El frontend ya implementa un chat de solo texto (US 9) con bandeja, thread por `?conversation=:id` y polling (5 s en thread, 30 s en bandeja). El backend ya implementó US 16 (`ChatController`, `ChatConversationServiceImpl`, `ChatRules`) y publicó el contrato en `Backend_AlToque/specs/016-chat-tiempo-real/contracts/chat-api.yaml`. Este documento resuelve las decisiones de diseño del frontend.

---

## Decision 1: Mecanismo de "tiempo real"

- **Decisión**: mantener polling REST sobre el historial y la bandeja, con los intervalos actuales (5 s / 30 s) y pausa de solapamiento ya implementada (`isLoadingRef`).
- **Rationale**: el backend no expone WebSocket ni SSE; su contrato declara explícitamente entrega por polling. Reutilizar el mecanismo existente cumple SC-001 (≤ 5 s) sin dependencias nuevas.
- **Alternativas consideradas**: WebSocket/STOMP o SSE (requerirían cambios de backend, fuera de alcance); long-polling (complejidad innecesaria para 1:1).

## Decision 2: Transporte de imágenes

- **Decisión**: `POST /api/v1/chat/conversations/{id}/messages/images` con `multipart/form-data`, campo `file`, usando `apiClient` con `headers: { 'Content-Type': 'multipart/form-data' }` y `timeout: 60000`, igual que `portfolioService.addPhoto`.
- **Rationale**: es el endpoint y formato exactos del backend; el patrón ya existe en el repo y evita problemas de serialización.
- **Alternativas consideradas**: enviar base64 en el JSON de texto (no soportado por el backend y aumenta ~33 % el payload); subir primero a un storage y enviar URL (no existe endpoint).

## Decision 3: Validación cliente de imágenes

- **Decisión**: crear `src/utils/chatValidation.ts` con `validateChatImage(file)` que valida: archivo no vacío, extensión en `['jpg','jpeg','png']`, MIME `image/jpeg`/`image/png` (si viene informado) y `size <= 5 * 1024 * 1024`. Reutiliza las constantes `IMAGE_FILE_EXTENSIONS` y helpers de `src/utils/fileUpload.ts`.
- **Rationale**: Principio III de la constitución; feedback inmediato y evita peticiones inválidas. La validación de contenido real (magic bytes) queda en el backend (`ImageValidationService`), cuyo 415 se mapea a un mensaje claro.
- **Alternativas consideradas**: reutilizar `validatePortfolioFile` (acopla el chat al dominio de portfolio y su mensaje de límite por cantidad); validar solo en el servidor (peor UX y tráfico innecesario).

## Decision 4: Mapeo de errores del chat

- **Decisión**: ampliar `ChatErrorCode` con `CHAT_READ_ONLY` (409), `IMAGE_TOO_LARGE` (413), `UNSUPPORTED_IMAGE` (415) y `FORBIDDEN` (403). Mantener 404 como `NOT_FOUND` para no revelar la existencia de conversaciones ajenas (el backend responde 404 a terceros).
- **Rationale**: el usuario debe distinguir "chat de solo lectura" de "imagen demasiado grande" o "formato inválido"; los mensajes provienen del backend (`GlobalExceptionHandler`) y se muestran tal cual cuando están presentes.
- **Alternativas consideradas**: un único error genérico (incumple SC-004 y FR-006); mapear 409 a error de red (confunde al usuario).

## Decision 5: Detección del modo solo lectura

- **Decisión**: el contrato no expone el estado de escritura de la conversación, por lo que el hook `useChatMessages` marca `readOnly = true` al recibir un 409 (`CHAT_READ_ONLY`) en un envío. El composer se deshabilita y muestra un aviso persistente durante la sesión de la página. Un nuevo intento tras recargar vuelve a recibir 409 (idempotente) y reactiva el aviso.
- **Rationale**: cumple FR-015/FR-014 sin requerir cambios de backend ni peticiones adicionales por rol. El historial sigue disponible porque `GET` no valida escritura.
- **Alternativas consideradas**: inferir el estado desde el detalle de la solicitud (endpoints distintos por rol, acoplamiento y llamadas extra); agregar `writable` al DTO (cambio de backend fuera de alcance).

## Decision 6: Modelo de tipos y paridad DTO

- **Decisión**: extender `src/types/chat.ts`:
  - `type MessageType = 'TEXT' | 'IMAGE'`.
  - `ChatAttachment { imageUrl, contentType: 'image/jpeg' | 'image/png', sizeBytes, originalFilename: string | null }`.
  - `ChatMessage` suma `type: MessageType` y `attachment: ChatAttachment | null` (paridad con `ConversationMessageDTO`).
  - `ConversationSummary` suma `lastMessageType: MessageType | null` (paridad con `ConversationSummaryDTO`).
  - Actualizar `isChatMessage` e `isConversationSummary` para validar los campos nuevos (tolerando `type` ausente como `TEXT` para no romper fixtures viejas, pero exigiendo coherencia `IMAGE ⇔ attachment`).
- **Rationale**: Principio II; el backend ya devuelve estos campos. La tolerancia evita romper los tests existentes de US 9 que no los declaraban.
- **Alternativas consideradas**: un tipo unión discriminado `TextMessage | ImageMessage` (más estricto pero obliga a refactorizar todo el consumo actual); dejar `type` opcional en la interfaz (debilita la paridad DTO).

## Decision 7: Renderizado de imágenes y enlaces

- **Decisión**: burbuja de imagen con `<img>` que usa `toMediaSrc(attachment.imageUrl)`, `alt` descriptivo (`Imagen enviada por …`), `loading="lazy"` y botón para abrir un lightbox accesible (patrón de `PortfolioPhotosDialog`: `role="dialog"`, cierre con Escape, foco devuelto). Los textos se renderizan detectando URLs con una expresión regular y convirtiéndolas en `<a target="_blank" rel="noopener noreferrer">`.
- **Rationale**: cumple FR-007/FR-009 y la normalización de media ya resuelta para localhost/proxy y despliegues. Evita `dangerouslySetInnerHTML` (seguridad).
- **Alternativas consideradas**: renderizar el texto crudo (los links no serían clickeables, incumple FR-009); usar una librería de markdown (dependencia nueva innecesaria).

## Decision 8: Navegación y acceso

- **Decisión**: agregar el ítem "Chats" (`MessageCircle`) en la barra lateral de `DashboardLayout` visible para ambos roles, con estado activo cuando `pathname` empieza con `/chat`. Se conservan los accesos ya existentes desde `ClientQuotationCard` y `QuotationSentIndicator` (cotizaciones aceptadas). La ruta `/chat` sigue protegida con `ProtectedRoute allowedRoles={['CLIENT','PROFESSIONAL']}`.
- **Rationale**: cumple FR-011/FR-012/FR-018 y reutiliza el control de acceso existente. Los enlaces desde cotizaciones ya usan `chatConversationPath`.
- **Alternativas consideradas**: nueva ruta anidada `/chat/:id` (rompe enlaces y tests existentes basados en query param); acceso solo desde cotizaciones (descubribilidad pobre).

## Decision 9: Mock y pruebas

- **Decisión**: crear `chatService.mock.ts` en memoria (conversaciones, mensajes de texto e imagen, y simulación de 409 al enviar a una conversación "cerrada") y seleccionarlo con `import.meta.env.VITE_ENABLE_MOCK_API === 'true'`, como el resto de los servicios. Tests:
  - `chatService.test.ts`: listado, historial, texto, imagen multipart, mapeo 400/401/403/404/409/413/415/red, selección real/mock.
  - `useChat.test.ts`: polling, merge sin duplicados, `sendImage`, `readOnly` tras 409, conservación de borrador.
  - `ChatPage.test.tsx`: render de texto/imagen, lightbox, link clickeable, validación de formato/tamaño, estado solo lectura, estados vacío/error/loading.
  - `DashboardLayout.test.tsx`: ítem Chats visible por rol y activo.
- **Rationale**: mantiene el patrón del repo (servicio real + mock + tests de paridad) y permite validación manual sin backend.
- **Alternativas consideradas**: no agregar mock (el repo ya usa `VITE_ENABLE_MOCK_API` en la mayoría de los servicios); tests solo de página (dejaría sin cubrir el mapeo HTTP, crítico para SC-004).

---

## Resumen de resolución

No quedan `NEEDS CLARIFICATION`. Todas las decisiones se alinean con la constitución, con el contrato REST del backend y con los patrones existentes del repositorio.

# Service & UI Contracts: US 16 — Chat en Tiempo Real (Frontend)

## 1. REST API consumida (`src/services/chatService.ts`)

Base: `CHAT_BASE_PATH = '/api/v1/chat/conversations'` (a través de `apiClient`, con `Authorization: Bearer <token>` y `VITE_API_BASE_URL`).

```typescript
export interface IChatService {
  listConversations(): Promise<readonly ConversationSummary[]>;

  listMessages(conversationId: number): Promise<readonly ChatMessage[]>;

  sendMessage(conversationId: number, content: string): Promise<ChatMessage>;

  sendImage(conversationId: number, file: File): Promise<ChatMessage>;
}
```

| Método | Endpoint | Body | Respuesta |
| --- | --- | --- | --- |
| `listConversations` | `GET /api/v1/chat/conversations` | — | `ConversationSummary[]` |
| `listMessages` | `GET /api/v1/chat/conversations/{id}/messages` | — | `ChatMessage[]` (ascendente; marca leídos) |
| `sendMessage` | `POST /api/v1/chat/conversations/{id}/messages` | `{ content: string }` (trim, 1–2000) | `ChatMessage` (`type=TEXT`) |
| `sendImage` | `POST /api/v1/chat/conversations/{id}/messages/images` | `multipart/form-data` con `file` | `ChatMessage` (`type=IMAGE`, `attachment`) |

### 1.1 Validaciones previas en el servicio

- `conversationId`: entero seguro > 0; si no → `ChatApiError('VALIDATION_ERROR')`.
- `content`: trim; vacío → `VALIDATION_ERROR`; > 2000 → `VALIDATION_ERROR`.
- `file`: delega en `validateChatImage`; inválida → `ChatApiError` con el código correspondiente (`VALIDATION_ERROR` para archivo vacío/formato, `IMAGE_TOO_LARGE` para tamaño). No se realiza la petición.
- `sendImage` usa `headers: { 'Content-Type': 'multipart/form-data' }` y `timeout: 60000`.

### 1.2 Mapeo de respuestas HTTP

| Status | Escenario | `ChatErrorCode` | Mensaje mostrado |
| --- | --- | --- | --- |
| 200 | OK | — | — |
| 400 | Texto vacío/largo o multipart inválido | `VALIDATION_ERROR` | `message` del backend o default |
| 401 | Token ausente/expirado | `UNAUTHORIZED` | "Tu sesión ha expirado…" |
| 403 | Sin permisos | `FORBIDDEN` | `message` del backend o default |
| 404 | Conversación inexistente o ajena | `NOT_FOUND` | "La conversación no existe o no participás de ella." |
| 409 | Contratación finalizada/cancelada | `CHAT_READ_ONLY` | `message` del backend o default |
| 413 | Imagen > 5 MB | `IMAGE_TOO_LARGE` | `message` del backend o default |
| 415 | Formato/contenido real no permitido | `UNSUPPORTED_IMAGE` | `message` del backend o default |
| 5xx | Error del servidor | `SERVER_ERROR` | default |
| sin respuesta | Red caída | `NETWORK_ERROR` | "No se pudo conectar con el servidor." |

**Regla**: si la respuesta trae un `message` no vacío, ese texto prevalece sobre el default (paridad con el `GlobalExceptionHandler`).

### 1.3 Selección real/mock

```typescript
export const chatService: IChatService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? chatMockService
    : chatRealService;
```

### 1.4 Canal SSE (`src/services/chatStream.ts`)

- `connectChatStream()` abre `EventSource` contra `${VITE_API_BASE_URL}/api/v1/chat/stream?token=<jwt>` (el navegador no permite headers en SSE); `disconnectChatStream()` cierra el canal y detiene las reconexiones.
- Eventos recibidos: `chat-message` (`ChatMessage`), `notification` (`AppNotification`), `notifications-read` (`{ conversationId }`) y `presence` (`{ userId, online }`). El heartbeat del servidor llega como comentario `ping`.
- `subscribeChatStream(listener)` devuelve la función de baja. El evento `connected` incluye `reconnected` para que `useChat`/`useNotifications` resincronicen por REST tras una caída.
- Reconexión con backoff exponencial (1 s → 30 s). No hay polling de respaldo.

## 2. Contrato del mock (`src/services/chatService.mock.ts`)

- Mantiene estado en memoria: conversaciones, mensajes y un flag de escritura por conversación.
- `sendMessage`/`sendImage` retornan mensajes con `id` incremental, `mine: true` y `createdAt` ISO actual.
- Simula `409 CHAT_READ_ONLY` cuando la conversación mock está marcada como finalizada.
- Simula `413 IMAGE_TOO_LARGE` y `415 UNSUPPORTED_IMAGE` si el archivo no pasa la validación (defensa en profundidad, aunque el servicio ya valide).
- `sendImage` usa `URL.createObjectURL(file)` para el `imageUrl` del mock.

## 3. Contratos de UI

### 3.0 `ConversationSummary`

Se agrega `counterpartOnline: boolean`, actualizado por los eventos `presence` del canal SSE, para el chip de presencia.

### 3.0b Adjuntos múltiples y ubicación

- `ChatComposer` permite seleccionar varias imágenes (`multiple`). Cada imagen válida se envía como un mensaje propio (N llamadas secuenciales a `sendImage`); los archivos inválidos se muestran en su fila con el motivo (formato o tamaño).
- El panel "Compartir ubicación" envía texto libre/dirección/link mediante `sendMessage`.

### 3.1 `ChatPage` (ruta `/chat` y `/chat?conversation=:id`)

- Sin `conversation` → bandeja (`ChatConversationList`); en desktop se muestra además el panel vacío "Elegí una conversación".
- Con `conversation` numérico → thread con cabecera (`ChatThreadHeader`: contraparte, servicio y presencia).
- Layout de dos paneles en desktop (lista 420 px | hilo) y panel único en mobile (`fullBleed` en `DashboardLayout`).
- Elementos con `data-testid` conservados: `chat-conversation-item`, `chat-message`, `send-chat-message`.
- Nuevos `data-testid`: `chat-message-image`, `chat-image-dialog`, `chat-attach-image`, `chat-image-input`, `chat-read-only-notice`, `chat-presence`, `chat-attachment-panel`, `chat-attachment-file`, `chat-location-toggle`, `chat-location-panel`, `chat-location-input`, `chat-location-send`, `chat-location-cancel`.

### 3.2 `ChatConversationList`

| Estado | Render |
| --- | --- |
| loading | texto "Cargando conversaciones..." |
| error | `role="alert"` + botón "Reintentar" |
| vacío | "Todavía no tenés conversaciones" + explicación |
| con datos | lista de enlaces a `chatConversationPath(id)` con contraparte, trabajo, hora y vista previa; si `lastMessageType === 'IMAGE'` se antepone un icono de imagen |

### 3.3 `ChatMessageBubble`

- `message.mine === true` → alineado a la derecha, fondo `bg-brand-green`, texto blanco.
- `message.mine === false` → alineado a la izquierda, fondo `bg-slate-100`.
- Texto: respeta saltos de línea (`whitespace-pre-line`) y convierte URLs `http(s)://…` en enlaces `target="_blank" rel="noopener noreferrer"`.
- Imagen: `<img src={toMediaSrc(attachment.imageUrl)} loading="lazy" alt="Imagen enviada por {contraparte/propio}" />` dentro de un botón que abre el lightbox.
- Hora: `Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' })`.

### 3.4 `ChatImageLightbox`

- `role="dialog"`, `aria-modal="true"`, `aria-label="Imagen del chat"`.
- Cierre con botón, click en el fondo y tecla `Escape`; devuelve el foco al disparador.
- Muestra la imagen a tamaño completo y el nombre original si existe.

### 3.5 `ChatComposer`

- Textarea/input de texto con `aria-label="Nuevo mensaje"`, `maxLength=2000`.
- Botón adjuntar (`Paperclip`) con `input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png"`.
- Validación local al seleccionar: muestra `role="alert"` con el mensaje de `validateChatImage` y no llama al servicio.
- Mientras sube: botón "Enviando imagen..." deshabilitado y `aria-busy="true"`.
- `readOnly === true`: ambos controles deshabilitados y aviso visible (`chat-read-only-notice`): "La contratación finalizó o fue cancelada: el chat es de solo lectura."
- Si `send`/`sendImage` retorna `false`: conserva borrador/archivo y muestra `sendError`.

### 3.6 Navegación

- `DashboardLayout` agrega `<Link to={CHAT_PATH} aria-label="Chats" title="Chats">` con icono `MessageCircle`, visible para `CLIENT` y `PROFESSIONAL`, resaltado cuando `location.pathname.startsWith(CHAT_PATH)`.
- Se mantienen los enlaces existentes desde `ClientQuotationCard` y `QuotationSentIndicator` hacia `chatConversationPath(conversationId)`.
- `NotificationBell` muestra `CHAT_MESSAGE` con icono `MessageCircle` y navega a `chatConversationPath(conversationId)`; `RealtimeToasts` (`data-testid="realtime-toast"`) permite abrir la conversación desde el toast.

## 4. Matriz de pruebas (contrato de verificación)

| Artefacto | Casos mínimos |
| --- | --- |
| `chatService.test.ts` | listado OK/404/401; historial; texto OK/400/409; imagen multipart OK/413/415; red; selección mock |
| `chatStream.test.ts` | URL con token, parsing de eventos, payload inválido, reconexión con backoff, cierre manual |
| `useChat.test.ts` | carga REST, merge sin duplicados, `sendImage`, `readOnly` tras 409, eventos SSE y resync al reconectar |
| `useNotifications.test.ts` | carga, notificación entrante + toast, deduplicación por conversación, lectura activa/`chat-opened`, resync |
| `RealtimeToasts.test.tsx` | render, auto-cierre, descarte y navegación |
| `ChatPage.test.tsx` | lista, vacío, error+reintento, envío texto, render imagen, lightbox, link, validación formato/tamaño, solo lectura |
| `DashboardLayout.test.tsx` | ítem Chats visible/activo por rol |

# Data Model: US 16 — Chat en Tiempo Real entre Cliente y Profesional (Frontend)

> Modelo de datos del frontend (DTOs y estado de UI). Fuente de verdad del contrato: `Backend_AlToque/specs/016-chat-tiempo-real/contracts/chat-api.yaml`.

## 1. DTOs (`src/types/chat.ts`)

### MessageType

```typescript
export type MessageType = 'TEXT' | 'IMAGE';
```

- `TEXT`: mensaje de texto (incluye indicaciones de ubicación y enlaces a mapas).
- `IMAGE`: mensaje con una imagen adjunta; `content` es `null`.

### ChatAttachment

```typescript
export interface ChatAttachment {
  readonly imageUrl: string;            // URL pública /media/{storageKey}
  readonly contentType: 'image/jpeg' | 'image/png';
  readonly sizeBytes: number;           // 1..5242880
  readonly originalFilename: string | null;
}
```

**Reglas**: `sizeBytes` entero positivo ≤ 5 242 880; `imageUrl` no vacía; `contentType` solo JPEG o PNG.

### ChatMessage (extendido)

```typescript
export interface ChatMessage {
  readonly id: number;
  readonly conversationId: number;
  readonly senderUserId: number | null;
  readonly mine: boolean;
  readonly type: MessageType;
  readonly content: string | null;      // null cuando type === 'IMAGE'
  readonly attachment: ChatAttachment | null; // presente solo cuando type === 'IMAGE'
  readonly readAt: string | null;
  readonly createdAt: string;
}
```

**Invariantes**:
- `type === 'IMAGE'` ⇔ `attachment !== null` y `content === null`.
- `type === 'TEXT'` ⇒ `content` string no vacío y `attachment === null`.

### ConversationSummary (extendido)

```typescript
export interface ConversationSummary {
  readonly id: number;
  readonly serviceRequestId: number;
  readonly serviceRequestTitle: string;
  readonly counterpartUserId: number | null;
  readonly counterpartName: string;
  readonly myRole: 'CLIENT' | 'PROFESSIONAL';
  readonly lastMessageType: MessageType | null;
  readonly lastMessagePreview: string | null; // "[Imagen]" cuando el último es imagen
  readonly lastMessageAt: string | null;
  readonly createdAt: string;
}
```

### Errores del chat (extendido)

```typescript
export type ChatErrorCode =
  | 'VALIDATION_ERROR'  // 400
  | 'UNAUTHORIZED'      // 401
  | 'FORBIDDEN'         // 403
  | 'NOT_FOUND'         // 404 (incluye conversaciones ajenas)
  | 'CHAT_READ_ONLY'    // 409
  | 'IMAGE_TOO_LARGE'   // 413
  | 'UNSUPPORTED_IMAGE' // 415
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';
```

**Mensajes por defecto** (se reemplazan por el `message` del backend cuando exista):

| Código | Mensaje |
| --- | --- |
| `CHAT_READ_ONLY` | La contratación finalizó o fue cancelada: el chat es de solo lectura. |
| `IMAGE_TOO_LARGE` | La imagen supera el tamaño máximo permitido de 5 MB. |
| `UNSUPPORTED_IMAGE` | Formato no permitido. Solo se aceptan imágenes .jpg, .jpeg o .png. |
| `FORBIDDEN` | No tenés permisos para acceder a esta conversación. |

### Type guards

- `isChatAttachment(value)`: valida `imageUrl` string no vacía, `contentType` en `image/jpeg|image/png`, `sizeBytes` entero en rango y `originalFilename` string|null.
- `isChatMessage(value)`: valida campos base, `type` en `TEXT|IMAGE`, coherencia `content`/`attachment` (tolerando `type` ausente como `TEXT`).
- `isConversationSummary(value)`: valida campos base y `lastMessageType` null o `TEXT|IMAGE` (tolerando ausencia como `null`).

## 2. Modelo de validación de imágenes (`src/utils/chatValidation.ts`)

```typescript
export const CHAT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const CHAT_ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
export const CHAT_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export type ChatImageValidationCode =
  | 'EMPTY_FILE'
  | 'INVALID_FORMAT'
  | 'FILE_TOO_LARGE';

export interface ChatImageValidationResult {
  readonly valid: boolean;
  readonly code?: ChatImageValidationCode;
  readonly message?: string;
}

export function validateChatImage(file: File): ChatImageValidationResult;
export function formatFileSize(bytes: number): string; // "3,4 MB"
```

**Reglas**:
1. `file.size <= 0` → `EMPTY_FILE` ("Seleccioná una imagen válida.").
2. Extensión (última parte del nombre, minúsculas) no en `jpg|jpeg|png`, o MIME informado no en `image/jpeg|image/png` → `INVALID_FORMAT`.
3. `file.size > 5 MB` → `FILE_TOO_LARGE`.
4. En otro caso `{ valid: true }`.

## 3. Estado de UI

### `useChatConversations`

| Campo | Tipo | Regla |
| --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'success' \| 'error'` | `loading` en la primera carga; `error` si falla |
| `conversations` | `readonly ConversationSummary[]` | orden provisto por backend (actividad reciente) |
| `error` | `ChatUiError \| null` | mensaje visible con reintento |
| `reload` | `() => void` | recarga manual |

### `useChatMessages`

| Campo | Tipo | Regla |
| --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'success' \| 'error'` | `idle` si `conversationId === null` |
| `messages` | `readonly ChatMessage[]` | orden cronológico ascendente; merge por `id` al refrescar |
| `error` | `ChatUiError \| null` | error de carga |
| `sendError` | `ChatUiError \| null` | error del último envío |
| `isSending` | `boolean` | envío de texto en curso |
| `isUploading` | `boolean` | envío de imagen en curso |
| `readOnly` | `boolean` | `true` tras recibir `CHAT_READ_ONLY` (409) |
| `send` | `(content: string) => Promise<boolean>` | `false` si falla; conserva borrador |
| `sendImage` | `(file: File) => Promise<boolean>` | valida, sube y agrega el mensaje |
| `reload` | `() => void` | recarga manual |

### `ChatComposer` (props)

| Prop | Tipo | Regla |
| --- | --- | --- |
| `isSending` | `boolean` | deshabilita envío |
| `isUploading` | `boolean` | deshabilita adjuntar |
| `readOnly` | `boolean` | oculta/deshabilita controles y muestra aviso |
| `onSendText` | `(content: string) => Promise<boolean>` | limpia el borrador solo si retorna `true` |
| `onSendImage` | `(file: File) => Promise<boolean>` | limpia la selección solo si retorna `true` |
| `validationError` | `string \| null` | mensaje local de validación |

## 4. Transiciones de estado de la conversación (vista)

```text
[sin selección] --seleccionar--> [cargando] --éxito--> [activa]
[activa] --enviar texto/imagen--> [enviando] --éxito--> [activa]
[enviando] --409--> [solo lectura] (historial visible, composer deshabilitado)
[cargando] --error--> [error] --reintentar--> [cargando]
[activa] --polling cada 5 s--> [activa] (mensajes nuevos sin recargar)
```

**Nota**: `readOnly` es estado de página; al recargar se reinicia y se vuelve a confirmar con el próximo intento de envío (409 idempotente).

## 5. Relaciones

```text
ConversationSummary (1) ──── (N) ChatMessage
ChatMessage (0..1) ──── (1) ChatAttachment
ChatMessage.type = IMAGE  ⇒  attachment requerido
```

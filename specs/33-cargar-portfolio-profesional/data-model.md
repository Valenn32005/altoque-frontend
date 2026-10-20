# Data Model: Gestión y Carga de Portfolio del Profesional (US-33)

**Feature**: `33-cargar-portfolio-profesional` | **Date**: 2026-10-19 | **Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

---

## 1. Entidades del dominio

### 1.1 `PortfolioItem`

Se reutiliza de `src/types/professional.ts` con un único cambio: `title` pasa de `string` a `string | null`.

| Campo | Tipo | Obligatorio | Reglas |
| :--- | :--- | :---: | :--- |
| `id` | `string` (UUID) | Sí | UUID válido. Inmutable. |
| `title` | `string \| null` | Sí (nullable) | Máximo 200 caracteres. `null`/vacío = sin título. |
| `description` | `string \| null` (opcional) | No | Máximo 200 caracteres. `null`/ausente/vacío = sin descripción. |
| `imageUrl` | `string` | Sí | URL absoluta provista por el backend o `URL.createObjectURL` en el mock. |
| `displayOrder` | `number` | Sí | Entero base 0; orden ascendente. |

```ts
export interface PortfolioItem {
  readonly id: string;
  readonly title: string | null;
  readonly description?: string | null;
  readonly imageUrl: string;
  readonly displayOrder: number;
}
```

### 1.2 `PortfolioGallery`

Vista derivada, calculada en el hook. No se persiste.

```ts
export interface PortfolioGalleryState {
  readonly items: readonly PortfolioItem[];
  readonly count: number;
  readonly maxItems: number;
  readonly isFull: boolean;
}
```

Reglas:

- `items` ordenados por `displayOrder` ascendente, base 0.
- `count = items.length`, entre 0 y 5.
- `maxItems = 5`.
- `isFull = count >= 5`.

---

## 2. Tipos de request

Definidos en `src/types/portfolio.ts`.

### 2.1 `CreatePortfolioItemRequest`

```ts
export interface CreatePortfolioItemRequest {
  readonly file: File;
  readonly title?: string | null;
  readonly description?: string | null;
}
```

Reglas:

- `file` obligatorio y no vacío.
- Extensión `jpg`, `jpeg` o `png`.
- MIME `image/jpeg` o `image/png` cuando esté presente.
- Tamaño `<= 5 MB`.
- `title`/`description` opcionales, `<= 200` caracteres.
- Solo si `count < 5`.

### 2.2 `UpdatePortfolioItemRequest`

```ts
export interface UpdatePortfolioItemRequest {
  /** null = no cambiar; "" = borrar; string = reemplazar */
  readonly title: string | null;
  readonly description: string | null;
}
```

Semántica:

| Valor | Significado |
| :--- | :--- |
| `null` | No modificar el campo. |
| `""` | Borrar el texto. |
| `"texto"` | Reemplazar por el texto normalizado. |

Construcción desde la UI:

1. Normalizar el borrador con `trim()`.
2. Comparar con el valor original normalizado.
3. Sin cambios → `null`.
4. Quedó vacío → `""`.
5. Cambió → texto normalizado.
6. Si ambos son `null`, no se hace request.

### 2.3 `ReorderPortfolioRequest`

```ts
export interface ReorderPortfolioRequest {
  readonly itemIds: readonly string[];
}
```

Reglas:

- Debe contener **todos** los IDs actuales, sin duplicados ni omisiones.
- El orden del array es el nuevo orden (índice 0 = primera posición).
- Cada ID debe ser un UUID válido.

---

## 3. Error normalizado

### 3.1 `PortfolioApiError`

Definido en `src/types/portfolio.ts`.

```ts
export type PortfolioErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'LIMIT_REACHED'
  | 'FILE_TOO_LARGE'
  | 'INVALID_FORMAT'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class PortfolioApiError extends Error {
  readonly statusCode?: number;
  readonly code: PortfolioErrorCode;
  readonly isNetworkError: boolean;
}
```

Mapeo desde HTTP:

| HTTP | `code` | Mensaje |
| :---: | :--- | :--- |
| `400` | `VALIDATION_ERROR` | `response.data.message` o genérico. |
| `401` | `UNAUTHORIZED` | `response.data.message` o "Sesión no válida. Iniciá sesión nuevamente." **Sin redirect.** |
| `403` | `FORBIDDEN` | `response.data.message` o "Esta sección es exclusiva para profesionales." |
| `404` | `NOT_FOUND` | `response.data.message` o "El recurso solicitado no existe." |
| `409` | `LIMIT_REACHED` | `response.data.message` o "Ya alcanzaste el límite de 5 fotos." |
| `413` | `FILE_TOO_LARGE` | `response.data.message` o "El archivo supera los 5 MB." |
| `415` | `INVALID_FORMAT` | `response.data.message` o "Formato no válido. Solo JPG, JPEG o PNG." |
| Sin response | `NETWORK_ERROR` | "No se pudo conectar con el servidor." |
| `5xx` | `SERVER_ERROR` | `response.data.message` o "Ocurrió un error en el servidor." |
| Otro | `UNKNOWN` | "Ocurrió un error inesperado." |

### 3.2 `PortfolioUiError`

```ts
export interface PortfolioUiError {
  readonly code: PortfolioErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}
```

---

## 4. Operaciones y estados

### 4.1 `PortfolioOperation`

```ts
export type PortfolioOperation =
  | { readonly type: 'upload' }
  | { readonly type: 'update'; readonly itemId: string }
  | { readonly type: 'delete'; readonly itemId: string }
  | { readonly type: 'reorder' };
```

### 4.2 `UseMyPortfolioResult`

```ts
export interface UseMyPortfolioResult {
  readonly items: readonly PortfolioItem[];
  readonly isLoading: boolean;
  readonly error: PortfolioUiError | null;
  readonly operation: PortfolioOperation | null;
  readonly refetch: () => Promise<void>;
  readonly addItem: (input: CreatePortfolioItemRequest) => Promise<boolean>;
  readonly updateItem: (
    id: string,
    payload: UpdatePortfolioItemRequest,
  ) => Promise<boolean>;
  readonly deleteItem: (id: string) => Promise<boolean>;
  readonly reorderItems: (orderedIds: readonly string[]) => Promise<boolean>;
  readonly clearError: () => void;
}
```

---

## 5. Contrato del servicio

```ts
export interface IPortfolioService {
  list(): Promise<readonly PortfolioItem[]>;
  create(input: CreatePortfolioItemRequest): Promise<PortfolioItem>;
  update(id: string, payload: UpdatePortfolioItemRequest): Promise<PortfolioItem>;
  remove(id: string): Promise<void>;
  reorder(itemIds: readonly string[]): Promise<readonly PortfolioItem[]>;
}
```

Endpoints:

| Método | Ruta | Request | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/professionals/me/portfolio` | — | `200` `PortfolioItem[]` |
| `POST` | `/api/v1/professionals/me/portfolio` | `multipart/form-data`: `file`, `title?`, `description?` | `201` `PortfolioItem` |
| `PATCH` | `/api/v1/professionals/me/portfolio/{id}` | `{ title, description }` | `200` `PortfolioItem` |
| `DELETE` | `/api/v1/professionals/me/portfolio/{id}` | — | `204` |
| `PUT` | `/api/v1/professionals/me/portfolio/order` | `{ itemIds: string[] }` | `200` `PortfolioItem[]` |

`create` fija `Content-Type: multipart/form-data` en esa llamada y timeout de 60 s.

---

## 6. Validaciones de cliente

`src/utils/portfolioValidation.ts`:

```ts
export const MAX_PORTFOLIO_ITEMS = 5;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 200;
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export interface PortfolioValidationResult {
  readonly valid: boolean;
  readonly code?:
    | 'EMPTY_FILE'
    | 'INVALID_FORMAT'
    | 'FILE_TOO_LARGE'
    | 'LIMIT_REACHED'
    | 'TEXT_TOO_LONG'
    | 'INVALID_ID'
    | 'INVALID_REORDER';
  readonly message?: string;
}

export function validatePortfolioFile(
  file: File,
  currentCount: number,
): PortfolioValidationResult;

export function validatePortfolioText(value: string): PortfolioValidationResult;

export function normalizePortfolioText(value: string): string | null;

export function validateReorder(
  ids: readonly string[],
  currentIds: readonly string[],
): PortfolioValidationResult;
```

| Validación | Regla | Código | Mensaje |
| :--- | :--- | :--- | :--- |
| Archivo presente | `file.size > 0` | `EMPTY_FILE` | "Seleccioná un archivo de imagen." |
| Extensión | `jpg`, `jpeg`, `png` | `INVALID_FORMAT` | "Formato no válido. Solo se admiten JPG, JPEG o PNG." |
| MIME | `image/jpeg` o `image/png` si existe | `INVALID_FORMAT` | Mismo mensaje. |
| Tamaño | `<= 5 MB` | `FILE_TOO_LARGE` | "El archivo supera el tamaño máximo permitido de 5 MB." |
| Cupo | `currentCount < 5` | `LIMIT_REACHED` | "Ya alcanzaste el límite de 5 fotos." |
| Textos | `<= 200` tras `trim()` | `TEXT_TOO_LONG` | "No puede superar los 200 caracteres." |
| UUID | `isValidUuid(id)` | `INVALID_ID` | "El identificador de la foto no es válido." |
| Reorder | IDs únicos e iguales al set actual | `INVALID_REORDER` | "El orden enviado no coincide con las fotos actuales." |

`validateReorder(ids, currentIds)` valida IDs UUID, ausencia de duplicados, misma longitud y mismo conjunto. Acepta dos listas vacías; cualquier desajuste devuelve `INVALID_REORDER` y un ID mal formado devuelve `INVALID_ID`.

---

## 7. Estados de UI

### 7.1 Carga inicial

```text
idle
  └─ list() → loading
       ├─ 200 → ready
       ├─ 401 → error (mensaje de sesión no válida, sin redirect)
       ├─ 403 → error (permisos insuficientes)
       ├─ 404 → error (perfil no encontrado)
       └─ red/5xx → error (reintentar)
```

### 7.2 Alta

```text
ready ──seleccionar archivo válido──> preview
preview ──confirmar──> uploading
uploading ├─ 201 → ready (agregar item)
          ├─ 400/413/415 → preview (error)
          ├─ 401 → error (sin redirect)
          ├─ 409 → ready (error + refetch)
          └─ red/5xx → preview (error)
```

### 7.3 Edición

```text
ready ──editar──> editing
editing ├─ guardar sin cambios → ready (cerrar)
        ├─ guardar → saving
        │    ├─ 200 → ready (reemplazar item)
        │    ├─ 400 → editing (error)
        │    ├─ 401 → error (sin redirect)
        │    └─ red/5xx → editing (error)
        └─ cancelar → ready
```

### 7.4 Eliminación

```text
ready ──eliminar──> confirming
confirming ├─ cancelar → ready
           └─ confirmar → deleting
                ├─ 204 → ready (quitar item; si count = 0 → empty)
                ├─ 401 → error (sin redirect)
                ├─ 404 → error + refetch
                └─ red/5xx → error (item permanece)
```

### 7.5 Reordenamiento

```text
ready ──mover──> reordering
reordering ├─ aplicar orden optimista
           ├─ 200 → ready (usar lista devuelta por PUT /order)
           ├─ 400 → ready (rollback + error)
           ├─ 401 → error (sin redirect; rollback)
           └─ red/5xx → ready (rollback + error)
```

---

## 8. Relaciones

```text
ProfessionalProfile (US-31)
└── portfolio: readonly PortfolioItem[]   // vista pública, tolera title null

PortfolioGallery (US-33)
└── items: readonly PortfolioItem[]       // vista de gestión, mismo DTO
```

No hay entidades persistidas nuevas. El mock mantiene una colección en memoria con la misma forma que `PortfolioItem[]`.

---

## 9. Invariantes

1. `items.length` nunca supera 5.
2. `displayOrder` es único, empieza en 0 y define el orden visible.
3. Un item siempre tiene `id` e `imageUrl` válidos.
4. `title` y `description` nunca se renderizan como `"null"`.
5. `PATCH` con `null` no modifica; con `""` borra.
6. `PUT /order` incluye exactamente todos los IDs actuales.
7. Ante error de reorder, la UI vuelve al orden previo.
8. Un `401` muestra el mensaje de sesión no válida y no navega.
9. El botón de subida no dispara dos requests concurrentes.
10. Ante `409` se re-sincroniza el listado con el servidor.

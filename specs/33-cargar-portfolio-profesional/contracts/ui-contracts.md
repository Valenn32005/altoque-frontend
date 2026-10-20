# UI & Service Contracts: Gestión y Carga de Portfolio (US-33)

Este documento define los contratos TypeScript entre servicios, hook, componentes y página. Respeta la Constitución de AlToque y las decisiones técnicas del plan.

**Plan**: [plan.md](../plan.md) | **Data model**: [data-model.md](../data-model.md) | **OpenAPI**: [backend-portfolio-api.yaml](./backend-portfolio-api.yaml)

---

## 1. Tipos compartidos

### 1.1 `src/types/professional.ts` (modificación)

```ts
export interface PortfolioItem {
  readonly id: string;
  readonly title: string | null;
  readonly description?: string | null;
  readonly imageUrl: string;
  readonly displayOrder: number;
}
```

### 1.2 `src/types/portfolio.ts`

```ts
import type { PortfolioItem } from './professional';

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

export interface CreatePortfolioItemRequest {
  readonly file: File;
  readonly title?: string | null;
  readonly description?: string | null;
}

export interface UpdatePortfolioItemRequest {
  /** null = no cambiar; "" = borrar; string = reemplazar */
  readonly title: string | null;
  readonly description: string | null;
}

export interface ReorderPortfolioRequest {
  readonly itemIds: readonly string[];
}

export interface PortfolioUiError {
  readonly code: PortfolioErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}

export type PortfolioOperation =
  | { readonly type: 'upload' }
  | { readonly type: 'update'; readonly itemId: string }
  | { readonly type: 'delete'; readonly itemId: string }
  | { readonly type: 'reorder' };
```

---

## 2. Servicio: `src/services/portfolioService.ts`

```ts
import type { PortfolioItem } from '../types/professional';
import type {
  CreatePortfolioItemRequest,
  ReorderPortfolioRequest,
  UpdatePortfolioItemRequest,
} from '../types/portfolio';

export interface IPortfolioService {
  list(): Promise<readonly PortfolioItem[]>;
  create(input: CreatePortfolioItemRequest): Promise<PortfolioItem>;
  update(id: string, payload: UpdatePortfolioItemRequest): Promise<PortfolioItem>;
  remove(id: string): Promise<void>;
  reorder(itemIds: readonly string[]): Promise<readonly PortfolioItem[]>;
}

export const portfolioServiceReal: IPortfolioService;
export const portfolioService: IPortfolioService;
```

### 2.1 Endpoints

| Método | Ruta | Notas |
| :--- | :--- | :--- |
| `GET` | `/api/v1/professionals/me/portfolio` | Lista ordenada por `displayOrder` base 0. |
| `POST` | `/api/v1/professionals/me/portfolio` | `FormData`: `file`, `title?`, `description?`. Header `multipart/form-data`. Timeout 60 s. |
| `PATCH` | `/api/v1/professionals/me/portfolio/{id}` | `UpdatePortfolioItemRequest`. |
| `DELETE` | `/api/v1/professionals/me/portfolio/{id}` | `204`, sin body. |
| `PUT` | `/api/v1/professionals/me/portfolio/order` | `{ itemIds }` con todos los IDs. Devuelve la lista reordenada. |

### 2.2 Reglas de implementación

- Usar exclusivamente `apiClient`.
- `create`:
  - Armar `FormData`.
  - Fijar `headers: { 'Content-Type': 'multipart/form-data' }` en esa llamada.
  - Timeout de 60 s.
- `update`/`remove`/`reorder`: validar IDs con `isValidUuid`.
- Normalizar errores a `PortfolioApiError`:
  - `axios.isAxiosError`.
  - `response.data.message` con type guard, sin `any`.
  - `statusCode`, `code`, `isNetworkError`.
- El token lo resuelve `apiClient` con `getAuthToken()` y el interceptor.
- Un `401` se mapea a mensaje de sesión no válida; el servicio no navega.

### 2.3 Selección real/mock

```ts
export const portfolioService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? portfolioMockService
    : portfolioServiceReal;
```

`portfolioService.mock.ts` implementa la misma interfaz y no importa `portfolioService.ts` para evitar ciclos.

---

## 3. Mock: `src/services/portfolioService.mock.ts`

```ts
export interface IPortfolioMockService extends IPortfolioService {
  reset(): void;
}

export const portfolioMockService: IPortfolioMockService;
```

- Estado inicial: 3 fotos, una con `title: null`.
- `list`: copia ordenada por `displayOrder` base 0.
- `create`: valida cupo, formato, tamaño y textos; usa `URL.createObjectURL(file)` para `imageUrl`.
- `update`: `null` no cambia; `""` borra; texto se normaliza.
- `remove`: elimina y recompacta `displayOrder` desde 0.
- `reorder`: exige el conjunto completo de IDs y devuelve la lista reordenada con `displayOrder` desde 0.
- Errores: `PortfolioApiError` con `statusCode` y `code` correspondientes (`400`/`VALIDATION_ERROR`, `404`/`NOT_FOUND`, `409`/`LIMIT_REACHED`, `413`/`FILE_TOO_LARGE`, `415`/`INVALID_FORMAT`).
- `reset()` vuelve al estado inicial para tests.
- No exige token; los `401`/`403` se prueban inyectando errores en el servicio real/hook.

---

## 4. Hook: `src/hooks/useMyPortfolio.ts`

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

export function useMyPortfolio(): UseMyPortfolioResult;
```

Comportamiento:

- Carga inicial con `list()`.
- Ordena por `displayOrder` base 0.
- `addItem`: usa la respuesta 201 para agregar.
- `updateItem`: reemplaza con la respuesta 200.
- `deleteItem`: quita el item; si queda vacío, la página muestra el empty state.
- `reorderItems`:
  - Snapshot del orden anterior.
  - Actualización optimista.
  - Llama a `reorder()` y usa la lista devuelta por `PUT /order`.
  - En error, rollback + `error`.
- `401`: setea `PortfolioUiError` con mensaje de sesión no válida, sin navegación.
- `409`: setea error y ejecuta `refetch()`.
- `clearError` limpia el error.
- Evita actualizaciones después del desmontaje con un flag `isMounted` o secuencia de request.

---

## 5. Página: `src/pages/MyPortfolioPage.tsx`

```ts
export function MyPortfolioPage(): JSX.Element;
```

Responsabilidades:

- Usar `useMyPortfolio()`.
- Mostrar breadcrumb, título "Mi Portfolio" y descripción.
- Componer `PortfolioCounter`, `PortfolioUploadForm`, galería de `PortfolioPhotoCard`, `PortfolioEmptyState`, `PortfolioLoadingState`, `PortfolioErrorMessage` y `DeleteConfirmationDialog`.
- No redirigir en 401: mostrar el mensaje.
- Ruta en `src/App.tsx`:

```tsx
<Route path="/mi-portfolio" element={<MyPortfolioPage />} />
```

- El acceso es solo por URL directa `/mi-portfolio`; no se modifica `HomePage` ni `Header`.
- Crear un `inputRef` y pasarlo a `PortfolioUploadForm`; conectar `PortfolioEmptyState.onUploadClick` con `inputRef.current?.focus()`.

---

## 6. Componentes y props

Todos reutilizan `components/ui/Button` y tokens `brand-*`, `rounded-card`/`rounded-mark`.

### 6.1 `PortfolioCounter`

```ts
export interface PortfolioCounterProps {
  readonly count: number;
  readonly maxItems?: number; // default 5
}
```

Muestra `X/5` y, si `count >= maxItems`, "Límite de 5 fotos alcanzado".

### 6.2 `PortfolioUploadForm`

```ts
export interface PortfolioUploadFormProps {
  readonly currentCount: number;
  readonly isUploading: boolean;
  readonly onUpload: (input: CreatePortfolioItemRequest) => Promise<boolean>;
  readonly onError: (message: string) => void;
  readonly inputRef?: React.RefObject<HTMLInputElement | null>;
}
```

Responsabilidades:

- Input `type="file"` con `accept=".jpg,.jpeg,.png,image/jpeg,image/png"`.
- Asignar `inputRef` al input (o usar `forwardRef`) para permitir el foco desde `PortfolioEmptyState`.
- Preview con `URL.createObjectURL`; cleanup con `URL.revokeObjectURL`.
- Validación con `validatePortfolioFile`.
- Título y descripción con `maxLength={200}` y contador `n/200`.
- Botón con `isLoading`, deshabilitado si no hay archivo, hay error, está subiendo o `currentCount >= 5`.
- Limpiar el formulario después de un alta exitosa.

### 6.3 `PortfolioPhotoCard`

```ts
export interface PortfolioPhotoCardProps {
  readonly item: PortfolioItem;
  readonly canMoveLeft: boolean;
  readonly canMoveRight: boolean;
  readonly isBusy: boolean;
  readonly onMoveLeft: (itemId: string) => void;
  readonly onMoveRight: (itemId: string) => void;
  readonly onUpdate: (
    itemId: string,
    payload: UpdatePortfolioItemRequest,
  ) => Promise<boolean>;
  readonly onDeleteRequest: (item: PortfolioItem) => void;
}
```

Responsabilidades:

- Imagen, título y descripción con fallback para `null`/vacío.
- Modo edición inline con contadores y guardado.
- Botones "Mover izquierda"/"Mover derecha" con `ChevronLeft`/`ChevronRight`.
- Deshabilitar mover en extremos y durante `isBusy`.
- Botón "Eliminar" que dispara `onDeleteRequest`.

### 6.4 `DeleteConfirmationDialog`

```ts
export interface DeleteConfirmationDialogProps {
  readonly item: PortfolioItem;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}
```

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
- Foco inicial en "Cancelar"; cierre con Escape; restauración de foco.
- Cancelar no modifica nada; confirmar llama a `deleteItem`.

### 6.5 `PortfolioEmptyState`

```ts
export interface PortfolioEmptyStateProps {
  readonly onUploadClick: () => void;
}
```

- Mensaje "Todavía no cargaste fotos de tus trabajos".
- CTA "Subir mi primera foto".

### 6.6 `PortfolioErrorMessage`

```ts
export interface PortfolioErrorMessageProps {
  readonly error: PortfolioUiError | null;
  readonly onRetry?: () => void;
}
```

- `role="alert"`.
- Muestra `error.message`, incluido el 401 de sesión no válida.
- Si hay `onRetry`, muestra "Reintentar".

### 6.7 `PortfolioLoadingState`

```ts
export interface PortfolioLoadingStateProps {
  readonly className?: string;
}
```

- Skeleton con `animate-pulse` para header, contador y tarjetas.

---

## 7. Utilidades de validación

```ts
export const MAX_PORTFOLIO_ITEMS = 5;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 200;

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

---

## 8. Matriz de errores UI

| `code` | Dónde se muestra | Acción |
| :--- | :--- | :--- |
| `UNAUTHORIZED` | `PortfolioErrorMessage` | Mensaje de sesión no válida, **sin redirect**. |
| `FORBIDDEN` | `PortfolioErrorMessage` | Mensaje de permisos insuficientes. |
| `NOT_FOUND` | `PortfolioErrorMessage` | Mensaje y `refetch` si es operación de item. |
| `LIMIT_REACHED` | `PortfolioErrorMessage` | Mensaje y `refetch`. |
| `FILE_TOO_LARGE` | `PortfolioUploadForm` | Mensaje inline; limpiar archivo. |
| `INVALID_FORMAT` | `PortfolioUploadForm` | Mensaje inline; limpiar archivo. |
| `VALIDATION_ERROR` | Formulario / error message | Mensaje del backend. |
| `NETWORK_ERROR` | `PortfolioErrorMessage` | Mensaje y reintento. |
| `SERVER_ERROR` | `PortfolioErrorMessage` | Mensaje y reintento. |
| `UNKNOWN` | `PortfolioErrorMessage` | Mensaje genérico. |

---

## 9. Accesibilidad

- Inputs con `<label>` y `aria-describedby` para errores/contadores.
- Botones con texto visible ("Mover izquierda", "Mover derecha", "Eliminar").
- Modal con foco inicial, Escape y restauración de foco.
- `role="alert"` para errores.
- `alt` con fallback para títulos nulos.
- Estado de carga con `aria-busy` y texto "Subiendo...".

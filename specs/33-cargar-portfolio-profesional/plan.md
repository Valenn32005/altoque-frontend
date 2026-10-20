# Implementation Plan: Gestión y Carga de Portfolio del Profesional (US-33)

**Branch**: `feature/us-33-cargar-portfolio-profesional` | **Date**: 2026-10-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/33-cargar-portfolio-profesional/spec.md` y decisiones técnicas del usuario para el frontend actual.

## Summary

Implementar la sección **"Mi Portfolio"** del profesional en la SPA de AlToque, con galería de hasta 5 fotos, contador `X/5`, carga con previsualización y validaciones, edición de textos, eliminación con confirmación y reordenamiento mediante botones de mover izquierda/derecha.

La solución se integra al stack existente (**React 19, TypeScript estricto, Vite, Tailwind 3, Axios, React Router 7, Lucide React, Vitest + Testing Library**) sin agregar dependencias. Se implementan dos servicios intercambiables:

- `portfolioService` real sobre `apiClient`.
- `portfolioService.mock` en memoria, seleccionado con `VITE_ENABLE_MOCK_API`.

Se reutiliza `PortfolioItem` de `src/types/professional.ts` cambiando `title` a `string | null`, y se adapta `PortfolioGallery` para tolerar títulos nulos en el perfil público (US-31). La ruta nueva es `/mi-portfolio`.

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022 / Node.js 18+ o 20+ LTS

**Primary Dependencies**:
- React 19.3
- React Router DOM 7.18
- Axios 1.20 (cliente centralizado en `src/services/apiClient.ts`)
- Tailwind CSS 3.4
- Lucide React 1.59
- Vitest 5 + React Testing Library 16 + jsdom 29

**Build Tool / Bundler**: Vite 8

**Package Manager**: npm

**Storage**:
- Sin persistencia adicional para el servicio real.
- Mock en memoria (se reinicia al recargar).
- Token existente leído con `getAuthToken()` desde `src/services/apiClient.ts`; `apiClient` lo adjunta como `Authorization: Bearer`.

**Target Platform**: Navegadores web modernos, responsive desde 360 px.

**Project Type**: Single Page Application (SPA).

**Performance Goals**:
- Previsualización inmediata de la imagen seleccionada.
- Reordenamiento con actualización optimista y uso de la lista devuelta por `PUT /order`.
- Subida de una foto de hasta 5 MB sin bloquear la UI.
- Cero requests duplicadas por doble clic.

**Constraints**:
- No agregar dependencias: **sin MSW**, **sin librerías de drag & drop**, **sin librerías de toasts**.
- Máximo 5 fotos; JPG/JPEG/PNG; máximo 5 MB; título/descripción de hasta 200 caracteres.
- Validaciones de cliente antes de enviar.
- Sin `any`.
- Sin llamadas `axios`/`fetch` dentro de componentes.
- El token se lee con `getAuthToken()` existente.
- Un `401` muestra el mensaje de sesión no válida **sin redirigir**.
- La subida usa `FormData` y fija `Content-Type: multipart/form-data` en esa llamada, porque `apiClient` tiene `application/json` por defecto y Axios convertiría el `FormData` a JSON.
- `vite.config.ts` debe proxyear `/api` y `/media` a `http://localhost:8080`.
- La ruta nueva es `/mi-portfolio`.
- Tests colocalizados, un archivo por pieza.
- Debe pasar `npm run typecheck` y `npm run build`.

**Scale/Scope**: Una sección autenticada de gestión de portfolio, una ruta nueva, un mock de servicio y una regresión acotada sobre la galería pública existente.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | PASSED | Los componentes de `src/components/portfolio/` y `src/pages/MyPortfolioPage.tsx` solo renderizan y capturan eventos. La red vive en `src/services/portfolioService.ts` y `src/services/portfolioService.mock.ts`; el estado asíncrono en `src/hooks/useMyPortfolio.ts`. |
| **II. Strict Type Safety & Backend DTO Parity** | PASSED | `src/types/portfolio.ts` define `PortfolioApiError` y los tipos de request; `PortfolioItem` se reutiliza desde `src/types/professional.ts` con `title: string | null`. Sin `any`. |
| **III. Client-Side Form & State Validation** | PASSED | `src/utils/portfolioValidation.ts` valida tipo, tamaño, cupo y longitud antes de llamar al servicio. El hook valida el cupo antes de agregar. |
| **IV. Environment-Driven Configuration** | PASSED | `VITE_API_BASE_URL` y `VITE_ENABLE_MOCK_API` se consumen desde `import.meta.env`; no se hardcodean URLs de API. El proxy de Vite apunta a `http://localhost:8080` solo en desarrollo. |
| **V. Developer Experience & Local Readiness** | PASSED | `quickstart.md` documenta el mock, el proxy, los comandos y los escenarios. `npm run typecheck` y `npm run build` son parte del cierre. |

**Post-design re-check**: PASSED. No hay violaciones. La ausencia de dependencias nuevas y el mock en memoria son decisiones explícitas del alcance.

## Project Structure

### Documentation (this feature)

```text
specs/33-cargar-portfolio-profesional/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── contracts/
    ├── backend-portfolio-api.yaml
    └── ui-contracts.md
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── profile/
│   │   └── PortfolioGallery.tsx              # MODIFICAR: tolerancia a title null (US-31)
│   └── portfolio/
│       ├── PortfolioUploadForm.tsx           # Formulario con preview y contadores
│       ├── PortfolioPhotoCard.tsx            # Tarjeta con edición inline y mover izquierda/derecha
│       ├── DeleteConfirmationDialog.tsx      # Confirmación de borrado
│       ├── PortfolioEmptyState.tsx           # Estado vacío
│       ├── PortfolioErrorMessage.tsx         # Mensajes de error, incluido 401
│       ├── PortfolioLoadingState.tsx         # Estado de carga
│       └── PortfolioCounter.tsx              # Contador X/5
├── hooks/
│   └── useMyPortfolio.ts                     # Lista, carga, error y operaciones
├── pages/
│   └── MyPortfolioPage.tsx                   # Página /mi-portfolio
├── services/
│   ├── apiClient.ts                          # Existente; se reutiliza
│   ├── portfolioService.ts                   # Interfaz + implementación real + selección mock
│   └── portfolioService.mock.ts              # Implementación en memoria
├── types/
│   ├── professional.ts                       # MODIFICAR: title nullable
│   └── portfolio.ts                          # PortfolioApiError y tipos de request
├── utils/
│   └── portfolioValidation.ts                # Tipo, tamaño, cupo y 200 caracteres
├── App.tsx                                   # MODIFICAR: ruta /mi-portfolio
├── test/setup.ts                             # MODIFICAR: stubs de object URLs
└── vite.config.ts                            # MODIFICAR: proxy /api y /media
```

**Tests colocalizados**:

```text
src/
├── types/portfolio.test.ts
├── utils/portfolioValidation.test.ts
├── services/portfolioService.test.ts
├── services/portfolioService.mock.test.ts
├── hooks/useMyPortfolio.test.ts
├── components/portfolio/PortfolioUploadForm.test.tsx
├── components/portfolio/PortfolioPhotoCard.test.tsx
├── components/portfolio/DeleteConfirmationDialog.test.tsx
├── components/portfolio/PortfolioEmptyState.test.tsx
├── components/portfolio/PortfolioErrorMessage.test.tsx
├── components/portfolio/PortfolioLoadingState.test.tsx
├── components/portfolio/PortfolioCounter.test.tsx
├── components/profile/PortfolioGallery.test.tsx   # MODIFICAR
├── pages/MyPortfolioPage.test.tsx
└── App.test.tsx                                     # MODIFICAR
```

**Structure Decision**: Se mantiene la arquitectura por capas existente. La feature se encapsula en `src/components/portfolio/`, una página, un hook, un servicio real, un servicio mock, un módulo de tipos y un utilitario de validación. No se agregan dependencias ni se reemplaza `apiClient`.

## Design Decisions

### 1. Tipos y errores

`src/types/portfolio.ts` contiene:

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

`src/types/professional.ts` cambia:

```ts
export interface PortfolioItem {
  readonly id: string;
  readonly title: string | null;
  readonly description?: string | null;
  readonly imageUrl: string;
  readonly displayOrder: number;
}
```

### 2. Servicio real

`src/services/portfolioService.ts`:

```ts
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

- Base: `/api/v1/professionals/me/portfolio`.
- `list`: `apiClient.get<PortfolioItem[]>(BASE)`.
- `create`:
  - Arma `FormData` con `file`, `title` y `description` cuando corresponda.
  - Llama `apiClient.post<PortfolioItem>(BASE, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })`.
  - El header explícito es obligatorio porque `apiClient` fija `application/json` por defecto y Axios convertiría el `FormData` a JSON.
- `update`: `apiClient.patch<PortfolioItem>(`${BASE}/${id}`, payload)`.
- `remove`: `apiClient.delete<void>(`${BASE}/${id}`)`.
- `reorder`: `apiClient.put<PortfolioItem[]>(`${BASE}/order`, { itemIds })`.
- Validar IDs con `isValidUuid` antes de PATCH/DELETE y en reorder.
- Mapear errores de Axios a `PortfolioApiError` con `statusCode`, `code` según la tabla de `data-model.md`, `isNetworkError` y `message`:
  - `response.data.message` tiene prioridad.
  - `400`: `VALIDATION_ERROR`.
  - `401`: `UNAUTHORIZED`, mensaje "Sesión no válida. Iniciá sesión nuevamente."; sin redirect.
  - `403`: `FORBIDDEN`, mensaje de permisos insuficientes.
  - `404`: `NOT_FOUND`.
  - `409`: `LIMIT_REACHED`, cupo lleno.
  - `413`: `FILE_TOO_LARGE`, archivo mayor a 5 MB.
  - `415`: `INVALID_FORMAT`, formato inválido.
  - Sin `response`: `NETWORK_ERROR`, `isNetworkError: true`.
  - `5xx`: `SERVER_ERROR`.
  - Otro: `UNKNOWN`.
- El token no se maneja en el servicio: `apiClient` ya lo obtiene con `getAuthToken()` y lo adjunta en el interceptor.

### 3. Selección real/mock

- `portfolioService` se exporta como:
  ```ts
  export const portfolioService =
    import.meta.env.VITE_ENABLE_MOCK_API === 'true'
      ? portfolioMockService
      : portfolioServiceReal;
  ```
- `portfolioServiceReal` queda exportado para tests y para uso explícito.
- `VITE_ENABLE_MOCK_API` ya está tipado en `src/vite-env.d.ts`.
- No se usa MSW ni interceptores de red.

### 4. Mock en memoria

`src/services/portfolioService.mock.ts` implementa `IPortfolioService` sin red:

- Estado inicial: 3 fotos, una con `title: null`.
- `list`: devuelve copia ordenada por `displayOrder`.
- `create`:
  - Valida cupo, formato, tamaño y textos con `portfolioValidation.ts`.
  - Genera `imageUrl` con `URL.createObjectURL(file)`.
  - Agrega al final con `displayOrder` base 0 (`0`, `1`, `2`, ...).
- `update`:
  - `null` no cambia el campo.
  - `""` borra el texto (lo deja `null`).
  - Texto se guarda normalizado.
- `remove`: elimina y recompacta `displayOrder` desde 0.
- `reorder`:
  - Exige exactamente el conjunto completo de IDs actuales.
  - Devuelve la lista reordenada con `displayOrder` actualizado desde 0.
- Errores: lanza `PortfolioApiError` con `statusCode` y `code` correspondientes (`400`/`VALIDATION_ERROR`, `404`/`NOT_FOUND`, `409`/`LIMIT_REACHED`, `413`/`FILE_TOO_LARGE`, `415`/`INVALID_FORMAT`).
- Expone `reset()` para tests.
- No exige token para no bloquear el desarrollo local; los `401`/`403` se validan en tests del servicio real y del hook inyectando errores.

### 5. Hook

`src/hooks/useMyPortfolio.ts` sigue el estilo de `useProfessionalProfile`:

```ts
export interface UseMyPortfolioResult {
  readonly items: readonly PortfolioItem[];
  readonly isLoading: boolean;
  readonly error: PortfolioUiError | null;
  readonly operation: PortfolioOperation | null;
  readonly refetch: () => Promise<void>;
  readonly addItem: (input: CreatePortfolioItemRequest) => Promise<boolean>;
  readonly updateItem: (id: string, payload: UpdatePortfolioItemRequest) => Promise<boolean>;
  readonly deleteItem: (id: string) => Promise<boolean>;
  readonly reorderItems: (orderedIds: readonly string[]) => Promise<boolean>;
  readonly clearError: () => void;
}
```

Comportamiento:

- `useEffect` inicial llama `list()`.
- Ordena por `displayOrder` base 0.
- `addItem`: valida cupo antes de llamar; usa la respuesta para agregar.
- `updateItem`: reemplaza el item con la respuesta.
- `deleteItem`: quita el item; si la lista queda vacía, la página muestra el empty state.
- `reorderItems`:
  - Guarda snapshot del orden anterior.
  - Aplica el nuevo orden de forma optimista.
  - Llama a `reorder()` y **usa la lista devuelta por `PUT /order`**.
  - Si falla, restaura el snapshot y setea error.
- `401`: setea error con mensaje de sesión no válida, sin navegación.
- `409`: setea error y ejecuta `refetch()`.
- Evita actualizaciones después del desmontaje con un flag `isMounted` o una secuencia de request.

### 6. Validaciones de cliente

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

Reglas:

- Rechazar archivo vacío.
- Extensión `jpg`, `jpeg`, `png` (case-insensitive).
- MIME `image/jpeg` o `image/png` cuando esté presente.
- Tamaño `<= 5 MB`.
- Cupo `currentCount < 5`.
- Textos `<= 200` tras `trim()`.
- `normalizePortfolioText` devuelve `null` si el texto queda vacío.
- `validateReorder(ids, currentIds)` rechaza IDs inválidos (`INVALID_ID`), duplicados, longitudes distintas o conjuntos distintos (`INVALID_REORDER`). Acepta dos listas vacías.

### 7. Componentes

Todos usan Tailwind con tokens `brand-*`, `rounded-card`/`rounded-mark` y reutilizan `components/ui/Button`.

- **`PortfolioCounter`**: muestra `X/5` y aviso "Límite de 5 fotos alcanzado".
- **`PortfolioUploadForm`**:
  - `input type="file"` con `accept=".jpg,.jpeg,.png,image/jpeg,image/png"`.
  - Preview con `URL.createObjectURL`; cleanup con `URL.revokeObjectURL`.
  - Validación inmediata con `validatePortfolioFile`.
  - Título y descripción opcionales con `maxLength={200}` y contador `n/200`.
  - Botón de subida con `isLoading`, deshabilitado si no hay archivo, hay error, está subiendo o el cupo está lleno.
  - Mensajes de validación inline.
  - Expone `inputRef` (o `forwardRef`) para que la página pueda enfocar el input desde el empty state.
- **`PortfolioPhotoCard`**:
  - Imagen, título y descripción con fallback para `null`/vacío.
  - Modo edición inline con contadores y guardado.
  - Botones "Mover izquierda" y "Mover derecha" (`ChevronLeft` / `ChevronRight` de lucide-react), deshabilitados en los extremos y durante la operación.
  - Botón "Eliminar" que abre `DeleteConfirmationDialog`.
- **`DeleteConfirmationDialog`**:
  - `role="dialog"`, `aria-modal="true"`, título y descripción.
  - Foco inicial en "Cancelar", cierre con Escape, restauración de foco.
  - Cancelar no modifica nada; confirmar llama a `deleteItem`.
- **`PortfolioEmptyState`**: mensaje e invitación a subir la primera foto; el CTA se conecta con el `inputRef` del formulario desde la página.
- **`PortfolioErrorMessage`**: `role="alert"`; muestra el mensaje del error, incluido el 401 de sesión no válida.
- **`PortfolioLoadingState`**: skeleton simple con `animate-pulse`.
- **`MyPortfolioPage`**: composición de breadcrumb, título, contador, upload, galería, empty/loading/error, y diálogo de borrado. Crea el `inputRef`, lo pasa a `PortfolioUploadForm` y hace que el CTA de `PortfolioEmptyState` enfoque ese input. No redirige en 401.

### 8. Ruta y acceso

- `src/App.tsx`: agregar `<Route path="/mi-portfolio" element={<MyPortfolioPage />} />`.
- El acceso es solo por URL directa `/mi-portfolio`; no se modifica `HomePage` ni `Header`.
- No se crea página de login.

### 9. Regresión US-31

`src/components/profile/PortfolioGallery.tsx`:

- Calcular `displayTitle = item.title?.trim() || null`.
- Renderizar el título solo si `displayTitle` existe.
- `alt` de la imagen: `displayTitle ?? 'Trabajo del portfolio'`.
- `aria-label` del botón: `Ver proyecto ${displayTitle ?? 'sin título'}`.
- Encabezado del modal: `displayTitle ?? 'Trabajo del portfolio'`.
- No renderizar la cadena `"null"`.

Actualizar `PortfolioGallery.test.tsx` con casos `title: null`, `title: ''` y `title: '   '`.

### 10. Proxy de desarrollo

`vite.config.ts`:

```ts
server: {
  port: 4173,
  proxy: {
    '/api': {
      target: 'http://localhost:8080',
      changeOrigin: true,
    },
    '/media': {
      target: 'http://localhost:8080',
      changeOrigin: true,
    },
  },
},
```

El proxy se usa cuando las requests son relativas. Si `VITE_API_BASE_URL` apunta directo a `http://localhost:8080`, el navegador no pasa por el proxy; documentar ambas opciones en `quickstart.md`.

### 11. Tests

Un archivo por pieza:

- `types/portfolio.test.ts`: construcción de `PortfolioApiError`.
- `utils/portfolioValidation.test.ts`: tipo, MIME, tamaño, cupo, 200 caracteres, normalización y reorder.
- `services/portfolioService.test.ts`:
  - URLs y payloads de list/create/update/remove/reorder.
  - **Test explícito del header `Content-Type: multipart/form-data` en `create`** y que se envíe `FormData`.
  - Mapeo de errores 400/401/403/404/409/413/415 y red.
- `services/portfolioService.mock.test.ts`: reglas de cupo, formato, tamaño, textos, `null` vs `""`, reorder completo, `displayOrder` base 0 y `reset`.
- `hooks/useMyPortfolio.test.ts`: carga, add, update, delete, reorder optimista, lista devuelta por PUT, rollback, 401 sin redirect, 409 + refetch.
- `components/portfolio/*.test.tsx`: un archivo por componente, con RTL.
- `pages/MyPortfolioPage.test.tsx`: integración de estados y operaciones.
- `PortfolioGallery.test.tsx`: regresión de títulos nulos.
- `App.test.tsx`: ruta `/mi-portfolio`.

En `src/test/setup.ts` se agregan stubs de `URL.createObjectURL` y `URL.revokeObjectURL` para jsdom. En los tests que verifiquen limpieza se usan espías locales.

### 12. Verificación

- `npm test`
- `npm run typecheck`
- `npm run build`

`npm run build` ejecuta `tsc && vite build`; debe finalizar sin errores.

## Risks & Mitigations

| Riesgo | Impacto | Mitigación |
| :--- | :--- | :--- |
| `apiClient` fija `Content-Type: application/json`. | Axios podría serializar el `FormData` como JSON. | Fijar `Content-Type: multipart/form-data` en la llamada de `create` y testearlo explícitamente. |
| Header multipart sin boundary. | El backend podría rechazar el archivo. | Axios/browser agrega el boundary al detectar `FormData`; el test verifica header y `FormData`. |
| `PortfolioItem.title` cambia a nullable. | Regresión en US-31 y tests existentes. | Actualizar `PortfolioGallery` con fallbacks y tests de `null`/`''`. |
| Sin token o token inválido. | 401 en operaciones. | Mostrar mensaje de sesión no válida sin redirigir, según la decisión del usuario. |
| Mock y servicio real divergen. | Desarrollo verde y backend rojo. | Compartir tipos y validaciones; tests paralelos de ambos. |
| `URL.createObjectURL` no existe en jsdom. | Tests de preview fallan. | Stubs globales en `src/test/setup.ts`. |
| Reorder con IDs incompletos. | 400 del backend. | El hook envía todos los IDs; el mock valida el conjunto completo. |
| Proxy no usado por `VITE_API_BASE_URL` absoluto. | Requests directas al backend. | Documentar que el proxy aplica a rutas relativas. |
| Doble submit. | Fotos duplicadas. | Botón deshabilitado + `operation` en curso + test de doble clic. |

## Out of Scope

- Agregar MSW, librerías de drag & drop o librerías de toasts.
- Implementar login, registro o redirección automática en 401.
- Edición completa del perfil profesional.
- Cambios en el backend.
- Subida simultánea de varias fotos.
- Persistencia del mock entre recargas.

## Complexity Tracking

> No se registran violaciones ni desvíos a los principios constitucionales. La selección real/mock y el header multipart explícito son decisiones de implementación alineadas con el stack existente.

# UI & Service Contracts: Panel de solicitudes para el profesional (US-4A)

**Feature**: `04A-panel-solicitudes-profesional` | **Date**: 2026-10-25
**Plan**: [plan.md](../plan.md) | **Data model**: [data-model.md](../data-model.md) | **Spec**: [spec.md](../spec.md)

Este documento fija los tipos TypeScript y las firmas que comparten servicios, hooks, componentes y páginas. Es la referencia para implementar y para escribir los tests. No incluye código de implementación.

Reglas transversales: sin dependencias nuevas, sin `any`, imports relativos, tipos `readonly` cuando el dato no se muta.

---

## 1. Tipos de dominio — `src/types/professionalSolicitud.ts`

```ts
import type { ApiErrorResponse } from './clientProfile';

/* ------------------------------------------------------------------ *
 * 1. Estados
 * ------------------------------------------------------------------ */

export type ProfessionalServiceRequestStatus = 'OPEN' | 'IN_QUOTATION';

/* ------------------------------------------------------------------ *
 * 2. Fotos
 * ------------------------------------------------------------------ */

export interface ProfessionalServiceRequestPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

/* ------------------------------------------------------------------ *
 * 3. Listado
 * ------------------------------------------------------------------ */

export interface ProfessionalServiceRequestSummary {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly distanceKm: number;
  readonly status: ProfessionalServiceRequestStatus;
  /** ISO-8601 informado por el backend. */
  readonly createdAt: string;
}

/* ------------------------------------------------------------------ *
 * 4. Detalle
 * ------------------------------------------------------------------ */

export interface ProfessionalServiceRequestDetail
  extends ProfessionalServiceRequestSummary {
  /**
   * Presente por paridad con el DTO del backend.
   * PROHIBIDO renderizarlo o usarlo en lógica de UI.
   */
  readonly clientId: number;
  readonly availability: string;
  readonly photos: readonly ProfessionalServiceRequestPhoto[];
}

/* ------------------------------------------------------------------ *
 * 5. Paginación
 * ------------------------------------------------------------------ */

export interface ServiceRequestPage<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
}

export type ProfessionalServiceRequestPage =
  ServiceRequestPage<ProfessionalServiceRequestSummary>;

/* ------------------------------------------------------------------ *
 * 6. Errores
 * ------------------------------------------------------------------ */

export type ProfessionalSolicitudErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'COVERAGE_NOT_CONFIGURED'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class ProfessionalSolicitudApiError extends Error {
  readonly code: ProfessionalSolicitudErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
  readonly apiError?: ApiErrorResponse;

  constructor(
    message: string,
    code: ProfessionalSolicitudErrorCode,
    statusCode?: number,
    isNetworkError?: boolean,
    apiError?: ApiErrorResponse,
  );
}

export interface ProfessionalSolicitudUiError {
  readonly code: ProfessionalSolicitudErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}
```

### 1.1 Mensajes de respaldo

```ts
export const PROFESSIONAL_SOLICITUD_ERROR_MESSAGES: Record<
  ProfessionalSolicitudErrorCode,
  string
> = {
  VALIDATION_ERROR: 'Error en la solicitud. Revisá los parámetros e intentá nuevamente.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso para ver estas solicitudes.',
  NOT_FOUND: 'La solicitud solicitada no está disponible.',
  COVERAGE_NOT_CONFIGURED:
    'Configurá tu zona y tu radio de cobertura para ver solicitudes compatibles.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};
```

Regla: el `message` del backend siempre gana si es un string no vacío.

---

## 2. Contrato del servicio — `src/services/professionalSolicitudService.ts`

```ts
export const PROFESSIONAL_REQUESTS_PAGE_SIZE = 20;

export interface IProfessionalSolicitudService {
  /**
   * @param page base 0
   * @param size 1..50
   * @throws ProfessionalSolicitudApiError
   */
  list(page: number, size: number): Promise<ProfessionalServiceRequestPage>;

  /**
   * @param id entero positivo
   * @throws ProfessionalSolicitudApiError
   */
  getById(id: number): Promise<ProfessionalServiceRequestDetail>;
}

/** Implementación real sobre apiClient (solo para tests y para el selector). */
export const professionalSolicitudRealService: IProfessionalSolicitudService;

/** Instancia activa según VITE_ENABLE_MOCK_API. */
export const professionalSolicitudService: IProfessionalSolicitudService;
```

### 2.1 Implementación real

| Operación | Request |
|---|---|
| `list` | `apiClient.get<ProfessionalServiceRequestPage>('/api/v1/professionals/me/service-requests', { params: { page, size } })` |
| `getById` | `apiClient.get<ProfessionalServiceRequestDetail>('/api/v1/professionals/me/service-requests/{id}')` |

- No se envía `Authorization` manualmente: lo agrega el interceptor de `apiClient`.
- No se envía `sort`, `tradeCode`, `status` ni ningún filtro: el backend define el conjunto y el orden.
- `getById` valida `Number.isSafeInteger(id) && id > 0` antes de llamar y lanza `VALIDATION_ERROR` si no cumple. La UI igual valida la ruta para no mostrar un error de red ante `/solicitudes/abc`.

### 2.2 Selección

```ts
export const professionalSolicitudService: IProfessionalSolicitudService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? professionalSolicitudMockService
    : professionalSolicitudRealService;
```

La comparación es exacta con `'true'`; cualquier otro valor usa el servicio real (mismo criterio que `portfolioService`).

---

## 3. Contrato del mock — `src/services/professionalSolicitudService.mock.ts`

```ts
export interface IProfessionalSolicitudMockService
  extends IProfessionalSolicitudService {
  /** Restaura los datos sembrados y limpia el escenario de sessionStorage. */
  reset(): void;
}

export const professionalSolicitudMockService: IProfessionalSolicitudMockService;
```

### 3.1 Escenarios

```ts
export type ProfessionalSolicitudMockScenario =
  | 'multi-page'
  | 'empty'
  | 'out-of-range'
  | 'network-error'
  | 'forbidden'
  | 'coverage'
  | 'expired-session'
  | 'detail-not-found';
```

### 3.2 `src/utils/professionalSolicitudMockScenario.ts`

```ts
export const PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_KEY =
  'al_toque_us4a_mock_scenario';

export const DEFAULT_PROFESSIONAL_SOLICITUD_MOCK_SCENARIO:
  ProfessionalSolicitudMockScenario = 'multi-page';

export interface ProfessionalSolicitudMockScenarioOption {
  readonly value: ProfessionalSolicitudMockScenario;
  readonly label: string;
}

export const PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS:
  readonly ProfessionalSolicitudMockScenarioOption[];

/** Nunca lanza: si sessionStorage falla o el valor es inválido, devuelve el default. */
export function getProfessionalSolicitudMockScenario():
  ProfessionalSolicitudMockScenario;

/** Nunca lanza. */
export function setProfessionalSolicitudMockScenario(
  scenario: ProfessionalSolicitudMockScenario,
): void;

export function clearProfessionalSolicitudMockScenario(): void;
```

Opciones y etiquetas:

| `value` | `label` |
|---|---|
| `multi-page` | “Varias páginas” |
| `empty` | “Vacío” |
| `out-of-range` | “Página fuera de rango” |
| `network-error` | “Error de red” |
| `forbidden` | “403” |
| `coverage` | “409” |
| `expired-session` | “Sesión vencida” |
| `detail-not-found` | “Detalle no disponible” |

Contrato de comportamiento:

| Escenario | `list(page, size)` | `getById(id)` |
|---|---|---|
| `multi-page` | Página real sobre 25 elementos | Datos; id 1/2/3 con fotos, sin fotos y foto rota |
| `empty` | `content: []`, `totalElements: 0`, `totalPages: 0`, `hasNext: false` | Datos |
| `out-of-range` | Página 0: datos normales; página ≥ 1: `content: []`, `totalElements: 25`, `totalPages: 2`, `hasNext: false` (determinista, sin contadores) | Datos |
| `network-error` | `NETWORK_ERROR` (`isNetworkError: true`) | `NETWORK_ERROR` |
| `forbidden` | `FORBIDDEN`, `statusCode: 403` | `FORBIDDEN`, `statusCode: 403` |
| `coverage` | `COVERAGE_NOT_CONFIGURED`, `statusCode: 409` | Idem |
| `expired-session` | `UNAUTHORIZED`, `statusCode: 401`; luego restablece el escenario a `multi-page` | Idem |
| `detail-not-found` | Página real | `NOT_FOUND`, `statusCode: 404` |

`expired-session` es de un solo uso: antes de rechazar con 401, el mock persiste `'multi-page'` con `setProfessionalSolicitudMockScenario('multi-page')`. El test del mock debe verificar que, tras el 401, el getter devuelve `'multi-page'` y que la llamada siguiente resuelve datos normales. Ningún otro escenario modifica el valor guardado.

Validación de parámetros del mock:

```ts
// list
if (!Number.isInteger(page) || page < 0) → VALIDATION_ERROR / 400
if (!Number.isInteger(size) || size < 1 || size > 50) → VALIDATION_ERROR / 400

// getById
if (!Number.isSafeInteger(id) || id <= 0) → VALIDATION_ERROR / 400
if (id no existe en el seed) → NOT_FOUND / 404
```

Página fuera de rango: `page >= totalPages` devuelve `content: []`, conserva `totalElements`/`totalPages` y `hasNext: false`.

---

## 4. Utilidades de formato — `src/utils/solicitudFormat.ts`

```ts
/** `2.4 → "2,4 km"`, `3 → "3,0 km"`. No usa Intl. */
export function formatDistanceKm(distanceKm: number): string;

/** `2026-10-24T12:00:00Z → "24/10/2026"` en zona local. */
export function formatSolicitudDate(isoDate: string): string;

/** Solo ids positivos, enteros y seguros; el resto devuelve null. */
export function parseSolicitudRouteId(raw: string | undefined): number | null;

/** Fallback de textos de la tarjeta y el detalle. */
export function getSolicitudTitle(title: string): string;
export function getSolicitudDescription(description: string): string;
export function getSolicitudTradeName(tradeName: string | null): string;
export function getSolicitudLocation(serviceLocation: string): string;
export function getSolicitudAvailability(availability: string): string;
```

Contrato de fallbacks:

| Función | Entrada vacía | Salida |
|---|---|---|
| `getSolicitudTitle` | `''` o espacios | “Sin título” |
| `getSolicitudDescription` | `''` o espacios | “Sin descripción” |
| `getSolicitudTradeName` | `null`, `''` o espacios | “Oficio no especificado” |
| `getSolicitudLocation` | `''` o espacios | “Zona no especificada” |
| `getSolicitudAvailability` | `''` o espacios | “Disponibilidad no especificada” |

---

## 5. Rutas — `src/constants/routes.ts` (ampliación) y `src/App.tsx`

```ts
export const PROFESSIONAL_SOLICITUDES_PATH = '/solicitudes';
export const professionalSolicitudDetailPath = (id: number): string =>
  `/solicitudes/${id}`;
```

`DASHBOARD_PATH` se conserva sin cambios.

### 5.1 Tabla de rutas

| Ruta | Guard | Componente | Rol |
|---|---|---|---|
| `/solicitudes` | `ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}` | `SolicitudesIndexPage` | Ambos |
| `/solicitudes/nueva` | `ProtectedRoute allowedRoles={['CLIENT']}` | `NewSolicitudPage` (sin cambios) | Cliente |
| `/solicitudes/:id/editar` | `ProtectedRoute allowedRoles={['CLIENT']}` | `EditSolicitudPage` (sin cambios) | Cliente |
| `/solicitudes/:id` | `ProtectedRoute allowedRoles={['PROFESSIONAL']}` | `ProfessionalSolicitudDetailPage` | Profesional |

Orden de declaración obligatorio: `nueva`, `:id/editar`, índice, `:id`.

### 5.2 `SolicitudesIndexPage`

```ts
// src/pages/SolicitudesIndexPage.tsx
export function SolicitudesIndexPage(): JSX.Element;
```

- `user?.role === 'PROFESSIONAL'` → `<ProfessionalSolicitudesPage />`.
- Cualquier otro rol autenticado → `<MisSolicitudesPage />`.
- No hace requests propios.
- No renderiza layout: cada página hija lo aporta.

---

## 6. Contrato del hook de listado — `src/hooks/useProfessionalSolicitudes.ts`

```ts
export type ProfessionalSolicitudesStatus =
  | 'loading'
  | 'success'
  | 'error'
  | 'unauthorized';

export interface UseProfessionalSolicitudesResult {
  readonly status: ProfessionalSolicitudesStatus;
  readonly requests: readonly ProfessionalServiceRequestSummary[];
  readonly error: ProfessionalSolicitudUiError | null;
  /** Página base 0 confirmada por la respuesta. */
  readonly page: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  /** true mientras hay una request de página en curso. */
  readonly isLoading: boolean;
  readonly goToPage: (page: number) => void;
  /** Fuerza page=0 aunque la página vigente ya sea 0. */
  readonly goToFirstPage: () => void;
  /** Reintenta la página vigente. */
  readonly retry: () => void;
  /** Recarga la página vigente (usado al cambiar de escenario). */
  readonly refetch: () => void;
}

export function useProfessionalSolicitudes(): UseProfessionalSolicitudesResult;
```

### 6.1 Garantías

| Garantía | Implementación esperada |
|---|---|
| Carga inicial en `page = 0` | `useEffect` al montar |
| Respuestas obsoletas descartadas | `requestIdRef` monotónico + `isMountedRef` |
| Página mostrada = página confirmada | `setPage(response.page)` |
| Total y paginación coherentes | Se copian `totalElements`, `totalPages`, `hasNext` de la respuesta |
| 401 cierra sesión una vez | `logout()` con guard `hasHandledUnauthorizedRef`; estado `unauthorized` |
| Sin reintento ante 401 | La UI no muestra “Reintentar” en `unauthorized` |
| Sin orden en cliente | No se llama `sort`/`reverse` sobre `content` |
| Sin `any` | Errores tratados con `instanceof ProfessionalSolicitudApiError` y `unknown` |

### 6.2 Firma de `goToPage`

- Ignora `page < 0`.
- Ignora `page >= totalPages` cuando `totalPages > 0`.
- Ignora la página vigente si ya hay una request en curso para ella.
- Solicita con `size = PROFESSIONAL_REQUESTS_PAGE_SIZE`.

### 6.3 Firma de `goToFirstPage`

- Siempre solicita `page = 0`, aunque `page` ya sea 0.
- Descarta respuestas previas mediante el mismo `requestIdRef`.
- Se usa exclusivamente en el CTA “Ir a la primera página” del estado fuera de rango.

---

## 7. Contrato del hook de detalle — `src/hooks/useProfessionalSolicitudDetail.ts`

```ts
export type ProfessionalSolicitudDetailStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'not-found'
  | 'error'
  | 'unauthorized';

export interface UseProfessionalSolicitudDetailResult {
  readonly status: ProfessionalSolicitudDetailStatus;
  readonly solicitud: ProfessionalServiceRequestDetail | null;
  readonly error: ProfessionalSolicitudUiError | null;
  readonly retry: () => void;
}

export function useProfessionalSolicitudDetail(
  id: number | null,
): UseProfessionalSolicitudDetailResult;
```

### 7.1 Garantías

| Garantía | Implementación esperada |
|---|---|
| `id === null` no llama al backend | Estado `idle`; `retry` no-op |
| `404` → `not-found` | Mensaje “La solicitud ya no está disponible”; sin reintento |
| `400`/`403`/`409`/`500`/red → `error` | Se muestra `error.message`; “Reintentar” para 400, 500 y red |
| `401` → cierre de sesión | `logout()` una vez; estado `unauthorized` |
| Reintento solo manual | `retry` vuelve a pedir el mismo id |
| Cambio de `id` | Reinicia el estado y descarta la respuesta anterior con `requestIdRef` |

---

## 8. Contratos de componentes

Todos en `src/components/solicitudes/`, con exports nombrados y props `readonly`.

### 8.1 `ProfessionalSolicitudCard.tsx`

```ts
export interface ProfessionalSolicitudCardProps {
  readonly solicitud: ProfessionalServiceRequestSummary;
}

export function ProfessionalSolicitudCard(
  props: ProfessionalSolicitudCardProps,
): JSX.Element;
```

Renderiza:

- `tradeName` (fallback “Oficio no especificado”).
- `title` (fallback “Sin título”).
- `description` recortada a 2 líneas con `line-clamp-2`; el texto completo no se trunca en el dato.
- `serviceLocation` (fallback “Zona no especificada”).
- `formatDistanceKm(distanceKm)`.
- `formatSolicitudDate(createdAt)`.
- `<SolicitudStatusBadge status={solicitud.status} />`.
- `<Link to={professionalSolicitudDetailPath(solicitud.id)} aria-label={`Ver detalle de ${getSolicitudTitle(solicitud.title)}`}>Ver detalle</Link>`.

Prohibido: `clientId`, contacto, dirección exacta, precio, urgencia, foto del cliente.

### 8.2 `SolicitudPagination.tsx`

```ts
export interface SolicitudPaginationProps {
  /** Página base 0 confirmada. */
  readonly page: number;
  readonly totalPages: number;
  readonly totalElements: number;
  readonly hasNext: boolean;
  readonly disabled: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export function SolicitudPagination(
  props: SolicitudPaginationProps,
): JSX.Element;
```

- Indicador: `Página {page + 1} de {totalPages}`.
- Total: `{totalElements} solicitudes`.
- “Página anterior” `disabled={disabled || page <= 0}`.
- “Página siguiente” `disabled={disabled || !hasNext}`.
- `aria-label` de la región: “Paginación de solicitudes”.
- No se renderiza si `totalPages <= 1`; la decisión la toma la página.

### 8.3 `SolicitudListSkeleton.tsx`

```ts
export interface SolicitudListSkeletonProps {
  readonly count?: number; // default 4
}

export function SolicitudListSkeleton(
  props?: SolicitudListSkeletonProps,
): JSX.Element;
```

- `role="status"`, `aria-busy="true"`, `aria-label="Cargando solicitudes"`.
- Texto `sr-only` “Cargando solicitudes…”.
- Tarjetas `animate-pulse` con la misma grilla que el listado.

### 8.4 `SolicitudZoneEmptyState.tsx`

```ts
export interface SolicitudZoneEmptyStateProps {
  readonly className?: string;
}

export function SolicitudZoneEmptyState(
  props?: SolicitudZoneEmptyStateProps,
): JSX.Element;
```

- Título: “Por ahora no hay solicitudes en tu zona”.
- Texto: “Cuando un Cliente publique un pedido compatible con tus oficios y tu radio, lo vas a ver acá.”
- Sin CTA, sin filtros, sin “ampliar radio”.

### 8.5 `SolicitudOutOfRangeState.tsx`

```ts
export interface SolicitudOutOfRangeStateProps {
  readonly onGoToFirstPage: () => void;
}

export function SolicitudOutOfRangeState(
  props: SolicitudOutOfRangeStateProps,
): JSX.Element;
```

- Título: “No hay resultados en esta página”.
- `Button` “Ir a la primera página”.
- No usa el mensaje de zona vacía.

### 8.6 `SolicitudListErrorState.tsx`

```ts
export interface SolicitudListErrorStateProps {
  readonly error: ProfessionalSolicitudUiError;
  readonly onRetry: () => void;
  readonly isRetrying: boolean;
}

export function SolicitudListErrorState(
  props: SolicitudListErrorStateProps,
): JSX.Element;
```

- Contenedor `role="alert"`.
- Muestra `error.message`.
- `Button` “Reintentar” con `isLoading={isRetrying}` y `disabled={isRetrying}`.
- No se monta cuando `error.code === 'UNAUTHORIZED'` (la página ni siquiera llega a este estado).

### 8.7 `SolicitudPhotoGallery.tsx`

```ts
export interface SolicitudPhotoGalleryProps {
  readonly photos: readonly ProfessionalServiceRequestPhoto[];
  readonly solicitudTitle: string;
}

export function SolicitudPhotoGallery(
  props: SolicitudPhotoGalleryProps,
): JSX.Element;
```

- Ordena por `displayOrder` ascendente sobre una copia.
- `photos.length === 0` → “Esta solicitud no incluye fotos.”
- `alt` de cada imagen: `Foto {index + 1} de la solicitud: {getSolicitudTitle(solicitudTitle)}`.
- Error por imagen: reemplazo `role="img"` con `aria-label="No se pudo cargar la imagen"` y texto visible “No se pudo cargar la imagen.”
- El cambio de `imageUrl` resetea el error local.
- Grilla responsive: 1 columna en móvil, 2-3 en pantallas mayores.

### 8.8 `SolicitudDetailSkeleton.tsx`

```ts
export interface SolicitudDetailSkeletonProps {
  readonly className?: string;
}

export function SolicitudDetailSkeleton(
  props?: SolicitudDetailSkeletonProps,
): JSX.Element;
```

- `role="status"`, `aria-busy="true"`, `aria-label="Cargando solicitud"`.
- Bloques para encabezado, metadatos, descripción y galería.

### 8.9 `MockScenarioSelector.tsx`

```ts
export interface MockScenarioSelectorProps {
  readonly value: ProfessionalSolicitudMockScenario;
  readonly onChange: (scenario: ProfessionalSolicitudMockScenario) => void;
  readonly className?: string;
}

export function MockScenarioSelector(
  props: MockScenarioSelectorProps,
): JSX.Element;
```

- `<label>` visible “Escenario de desarrollo” asociado con `<select>`.
- Opciones desde `PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS`.
- Solo se monta si `import.meta.env.VITE_ENABLE_MOCK_API === 'true'`.
- Cambiar el valor persiste con `setProfessionalSolicitudMockScenario` y llama `onChange`.

---

## 9. Contratos de páginas

### 9.1 `src/pages/ProfessionalSolicitudesPage.tsx`

```ts
export function ProfessionalSolicitudesPage(): JSX.Element;
```

Composición:

```text
DashboardLayout (variant="professional", searchPlaceholder={null})
├── MockScenarioSelector            (solo si VITE_ENABLE_MOCK_API === 'true')
├── h1 "Solicitudes en tu zona"     (tabIndex={-1}, ref de scroll/foco)
├── subtítulo
├── estado loading  → SolicitudListSkeleton
├── estado error    → SolicitudListErrorState
├── estado unauthorized → null (ProtectedRoute redirige a /login)
├── estado success
│   ├── totalElements === 0            → SolicitudZoneEmptyState
│   ├── content.length === 0 && > 0    → SolicitudOutOfRangeState
│   └── tarjetas + SolicitudPagination
```

- Un solo `h1`.
- `MockScenarioSelector` siempre visible arriba del título cuando el mock está activo.
- El cambio de escenario llama `refetch()` y vuelve a la página vigente.
- “Ir a la primera página” usa `goToFirstPage()`, no `goToPage(0)`.
- No renderiza nada de contacto ni `clientId`.

### 9.2 `src/pages/ProfessionalSolicitudDetailPage.tsx`

```ts
export function ProfessionalSolicitudDetailPage(): JSX.Element;
```

Composición:

```text
DashboardLayout (variant="professional", searchPlaceholder={null})
├── Link "Volver al listado" → /solicitudes
├── MockScenarioSelector (solo si VITE_ENABLE_MOCK_API === 'true')
├── estado idle/not-found → "Solicitud no encontrada" o "La solicitud ya no está disponible"
├── estado loading        → SolicitudDetailSkeleton
├── estado error          → mensaje + Volver al listado (+ Reintentar si 400/500/red)
├── estado unauthorized   → null (ProtectedRoute redirige a /login)
└── estado success
    ├── h1 = title
    ├── metadatos: oficio, distancia, fecha, estado
    ├── sección "Descripción del problema"
    ├── sección "Horarios y zona" (zona y disponibilidad, sin duplicar en la cabecera)
    └── SolicitudPhotoGallery
```

- Usa `useParams<{ id: string }>()` y `parseSolicitudRouteId(params.id)`.
- Cambiar el escenario del mock llama `retry()` para volver a pedir el mismo id.
- No renderiza `clientId`, contacto, coordenadas, mapa, precio, urgencia, chat ni “Cotizar”.
- “Volver al listado” está presente en todos los estados, incluidos error y no encontrado.
- Un solo `h1` por pantalla.

---

## 10. Contrato de accesibilidad

| Elemento | Requisito |
|---|---|
| Página de listado | Un `h1` “Solicitudes en tu zona”; secciones con `h2` si aplica |
| Página de detalle | Un `h1` con el título; `h2` para “Descripción del problema” y “Horarios y zona” |
| Carga de listado | `role="status"`, `aria-busy="true"`, `aria-label="Cargando solicitudes"` |
| Carga de detalle | `role="status"`, `aria-busy="true"`, `aria-label="Cargando solicitud"` |
| Error | `role="alert"` en el contenedor del mensaje |
| Enlace de tarjeta | Nombre accesible “Ver detalle de {título}” |
| Paginación | `aria-label="Paginación de solicitudes"`; botones con texto visible |
| Imágenes | `alt` descriptivo; fallback `role="img"` con `aria-label` |
| Estado | Texto además de color (badge) |
| Foco | Visible en todos los controles; `h1` enfocable programáticamente (`tabIndex={-1}`) |
| Responsive | Sin scroll horizontal; controles con área táctil suficiente |

---

## 11. Matriz de imports permitidos

| Archivo | Puede importar |
|---|---|
| `src/pages/*` | `../components/...`, `../hooks/...`, `../constants/...`, `../types/...`, `../utils/...` (relativos) |
| `src/components/solicitudes/*` | `../ui/Button`, `./SolicitudStatusBadge`, `../../types/...`, `../../utils/...` |
| `src/hooks/*` | `../services/...`, `../types/...`, `./useAuth` |
| `src/services/*` | `./apiClient`, `./professionalSolicitudService.mock`, `../types/...`, `../utils/...` |
| `src/types/*` | otros `./types` y `./clientProfile` |

Prohibido en componentes: `axios`, `fetch`, `apiClient` directo, `sessionStorage` (salvo el selector y su utilidad), `any`.

---

## 12. Criterios de aceptación del contrato

1. `IProfessionalSolicitudService` es implementada por el servicio real y por el mock sin casts.
2. `professionalSolicitudService` es la única instancia que consumen los hooks.
3. Ningún componente conoce `VITE_ENABLE_MOCK_API` salvo para decidir si monta el selector.
4. Los hooks son los únicos que llaman a `logout()` ante 401.
5. Las páginas no ordenan solicitudes; solo la galería ordena fotos por `displayOrder`.
6. Todos los tipos de respuesta son `readonly` y no contienen `any`.
7. Los tests pueden importar `professionalSolicitudRealService` y `professionalSolicitudMockService` sin pasar por la selección de entorno.
8. El escenario `out-of-range` es determinista: página 0 con datos y página ≥ 1 vacía con `totalElements: 25`, sin contadores ni estado acumulado.
9. El escenario `expired-session` restablece `multi-page` en `sessionStorage` al emitir el 401; existe un test que lo verifica.
10. El tipo de foto se llama `ProfessionalServiceRequestPhoto` y no colisiona con `ServiceRequestPhoto` de `src/types/solicitud.ts`.

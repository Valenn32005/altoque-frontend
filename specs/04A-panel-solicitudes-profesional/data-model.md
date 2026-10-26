# Data Model: Panel de solicitudes para el profesional (US-4A)

**Feature**: `04A-panel-solicitudes-profesional` | **Date**: 2026-10-25
**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md) | **Contratos**: [contracts/ui-contracts.md](./contracts/ui-contracts.md)

El contrato del backend es la fuente de verdad. No se agregan campos ni endpoints para cubrir elementos del prototipo.

---

## 1. Entidades del dominio

### 1.1 `ProfessionalServiceRequestSummary`

Solicitud tal como llega al listado (`content[]`).

| Campo | Tipo | Obligatorio | Reglas / origen |
|---|---|:---:|---|
| `id` | `number` | Sí | Entero positivo. Identificador de la solicitud. |
| `title` | `string` | Sí | Título publicado por el cliente. Puede ser vacío; la UI usa “Sin título”. |
| `description` | `string` | Sí | Descripción completa. En la tarjeta se recorta visualmente a 2 líneas; el dato no se muta. |
| `tradeCode` | `string \| null` | Sí (nullable) | Código del oficio (`PLOMERIA`, etc.). No se muestra crudo. |
| `tradeName` | `string \| null` | Sí (nullable) | Nombre legible del oficio. Si falta, “Oficio no especificado”. |
| `serviceLocation` | `string` | Sí | Zona publicada (no dirección exacta). Si está vacía, “Zona no especificada”. |
| `distanceKm` | `number` | Sí | Distancia en kilómetros. Se formatea siempre con un decimal y coma. |
| `status` | `'OPEN' \| 'IN_QUOTATION'` | Sí | Estado legible: “Abierta” / “En cotización”. |
| `createdAt` | `string` (ISO-8601) | Sí | Fecha de publicación. Se muestra absoluta local es-AR. |

```ts
export type ProfessionalServiceRequestStatus = 'OPEN' | 'IN_QUOTATION';

export interface ProfessionalServiceRequestSummary {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly distanceKm: number;
  readonly status: ProfessionalServiceRequestStatus;
  readonly createdAt: string;
}
```

### 1.2 `ProfessionalServiceRequestDetail`

Todos los campos del resumen más los exclusivos del detalle.

| Campo | Tipo | Obligatorio | Reglas / origen |
|---|---|:---:|---|
| `clientId` | `number` | Sí | **No se muestra ni se usa en la UI.** Se conserva en el tipo por paridad con el DTO. |
| `availability` | `string` | Sí | Disponibilidad declarada. Si está vacía, “Disponibilidad no especificada”. |
| `photos` | `readonly ProfessionalServiceRequestPhoto[]` | Sí | Puede ser `[]`. Se ordena por `displayOrder` al renderizar. |

```ts
export interface ProfessionalServiceRequestDetail
  extends ProfessionalServiceRequestSummary {
  /** Presente por paridad con el DTO; prohibido mostrarlo o usarlo en UI. */
  readonly clientId: number;
  readonly availability: string;
  readonly photos: readonly ProfessionalServiceRequestPhoto[];
}
```

### 1.3 `ProfessionalServiceRequestPhoto`

| Campo | Tipo | Obligatorio | Reglas |
|---|---|:---:|---|
| `id` | `string` (UUID) | Sí | Identificador de la foto. |
| `imageUrl` | `string` | Sí | URL absoluta provista por el backend. Puede fallar al cargar. |
| `displayOrder` | `number` | Sí | Entero base 0; orden ascendente para la galería. |

```ts
export interface ProfessionalServiceRequestPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}
```

> El tipo se llama `ProfessionalServiceRequestPhoto` para no colisionar con `ServiceRequestPhoto` de `src/types/solicitud.ts`, que pertenece al módulo del cliente. La forma es idéntica y el contrato del backend es el mismo, pero mantener tipos separados evita un choque de nombres y que un cambio en US-17/18 altere esta pantalla.

### 1.4 `ServiceRequestPage<T>`

| Campo | Tipo | Reglas |
|---|---|---|
| `content` | `readonly T[]` | Puede ser `[]` con `totalElements > 0` (página fuera de rango). |
| `page` | `number` | Base 0. Es la página confirmada por el backend. |
| `size` | `number` | Tamaño aplicado por el backend (1-50). |
| `totalElements` | `number` | Total de solicitudes compatibles. |
| `totalPages` | `number` | `0` cuando no hay elementos. |
| `hasNext` | `boolean` | `false` en la última página. |

```ts
export interface ServiceRequestPage<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
}
```

> Es un tipo propio y no `PageResult<T>` de `src/types/search.ts` porque ese incluye `isLast`, que este contrato no devuelve. Evita depender de un tipo de otra feature y refleja exactamente el JSON.

### 1.5 `ApiErrorResponse`

Se reutiliza de `src/types/clientProfile.ts` (paridad con `ErrorResponseDTO`):

```ts
export interface ApiErrorResponse {
  readonly timestamp: string;
  readonly status: number;
  readonly error: string;
  readonly message: string;
  readonly path: string;
}
```

### 1.6 `ProfessionalSolicitudApiError`

```ts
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
}
```

Mapeo HTTP:

| HTTP | `code` | Mensaje que se muestra |
|---|---|---|
| 400 | `VALIDATION_ERROR` | `message` del backend o “Error en la solicitud. Revisá los parámetros.” |
| 401 | `UNAUTHORIZED` | Cierre de sesión; no se muestra mensaje genérico con reintento |
| 403 | `FORBIDDEN` | `message` del backend o “No tenés permiso para ver estas solicitudes.” |
| 404 | `NOT_FOUND` | `message` del backend; en detalle se usa el estado “no disponible” |
| 409 | `COVERAGE_NOT_CONFIGURED` | `message` del backend o mensaje accionable de cobertura |
| 500+ | `SERVER_ERROR` | `message` del backend o “Ocurrió un error en el servidor.” |
| Sin respuesta | `NETWORK_ERROR` | “No se pudo conectar con el servidor.” |

**Regla FR-020**: si el backend envía `message` no vacío, ese texto tiene prioridad sobre cualquier respaldo. Los respaldos solo aplican cuando falta, no es string o está en blanco.

### 1.7 `ProfessionalSolicitudUiError`

```ts
export interface ProfessionalSolicitudUiError {
  readonly code: ProfessionalSolicitudErrorCode;
  readonly message: string;
  readonly statusCode?: number;
}
```

Es la forma que consumen los componentes. No expone `Error` ni stack.

---

## 2. Reglas de presentación y validación

### 2.1 Distancia

`formatDistanceKm(distanceKm)`:

| Entrada | Salida |
|---|---|
| `2.4` | `2,4 km` |
| `3` | `3,0 km` |
| `0` | `0,0 km` |
| `2.45` | `2,5 km` |
| `NaN`, `Infinity`, negativo | `Distancia no disponible` |

Implementación: `distanceKm.toFixed(1).replace('.', ',') + ' km'`. Sin `Intl` para no depender de ICU.

### 2.2 Fecha

`formatSolicitudDate(createdAt)`:

| Entrada | Salida |
|---|---|
| `2026-10-24T12:00:00Z` | `24/10/2026` (en zona local, con fixtures al mediodía UTC) |
| `''`, `'no-es-fecha'` | `Fecha no disponible` |

`Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })`. Nunca fechas relativas.

### 2.3 Id de ruta

`parseSolicitudRouteId(raw)`:

| Entrada | Resultado | Efecto |
|---|---|---|
| `'1'` | `1` | Llama al backend |
| `'42'` | `42` | Llama al backend |
| `'007'` | `7` | Llama al backend |
| `'0'` | `null` | “Solicitud no encontrada”, sin request |
| `'-2'` | `null` | Idem |
| `'1.5'` | `null` | Idem |
| `'abc'` | `null` | Idem |
| `''`, `undefined` | `null` | Idem |

Regla: `/^\d+$/` + `Number.isSafeInteger(id)` + `id > 0`.

### 2.4 Estado

Se reutiliza `STATUS_LABELS` de `src/utils/solicitudStatus.ts`:

| Código | Etiqueta | Estilo (badge existente) |
|---|---|---|
| `OPEN` | “Abierta” | `bg-green-100 text-green-800` |
| `IN_QUOTATION` | “En cotización” | `bg-amber-100 text-amber-800` |

Nunca se muestra el código crudo (FR-006). No se muestran estados fuera de estos dos: el contrato del panel profesional solo devuelve solicitudes abiertas o en cotización.

### 2.5 Fallbacks de texto

| Campo | Si falta o está vacío |
|---|---|
| `title` | “Sin título” |
| `description` | “Sin descripción” |
| `tradeName` | “Oficio no especificado” |
| `serviceLocation` | “Zona no especificada” |
| `availability` | “Disponibilidad no especificada” |
| `createdAt` inválido | “Fecha no disponible” |

### 2.6 Datos prohibidos en la UI

Nunca se renderizan ni se usan para lógica de presentación:

- `clientId`
- nombre, foto, teléfono, correo o cualquier contacto del cliente
- dirección exacta (solo `serviceLocation`)
- coordenadas
- precio, urgencia, mapa, chat o notificaciones
- cualquier acción de cotización

El tipo de detalle **incluye** `clientId` por paridad, pero ningún componente lo lee. Un test debe verificar que el valor no aparece en el DOM.

### 2.7 Orden

- **Solicitudes**: se renderizan en el orden recibido. Prohibido `sort`, `reverse` o agrupación en el cliente (FR-009). El texto “Más cercanas primero” es descriptivo y no interactivo.
- **Fotos**: se ordenan por `displayOrder` ascendente sobre una copia (`[...photos].sort(...)`); no se muta el array de la respuesta.

---

## 3. Contrato HTTP

### 3.1 Listado

```http
GET /api/v1/professionals/me/service-requests?page={page}&size={size}
Authorization: Bearer <jwt>
```

- `page`: entero ≥ 0, base 0.
- `size`: entero 1-50. La UI usa 20 fijo (`PROFESSIONAL_REQUESTS_PAGE_SIZE`).
- Requiere rol `PROFESSIONAL`.

Respuesta `200`:

```json
{
  "content": [
    {
      "id": 1,
      "title": "Pérdida de agua en la cocina",
      "description": "Descripción completa de la solicitud",
      "tradeCode": "PLOMERIA",
      "tradeName": "Plomería",
      "serviceLocation": "Caballito",
      "distanceKm": 2.4,
      "status": "OPEN",
      "createdAt": "2026-10-24T12:00:00Z"
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 25,
  "totalPages": 2,
  "hasNext": true
}
```

### 3.2 Detalle

```http
GET /api/v1/professionals/me/service-requests/{id}
Authorization: Bearer <jwt>
```

Respuesta `200`: todos los campos del resumen más:

```json
{
  "clientId": 101,
  "availability": "Lunes a viernes, tarde",
  "photos": [
    {
      "id": "11111111-1111-4111-8111-aaaaaaaaaaaa",
      "imageUrl": "https://cdn.altoque.com/solicitudes/foto-1.jpg",
      "displayOrder": 0
    }
  ]
}
```

### 3.3 Errores

```json
{
  "timestamp": "2026-10-24T12:00:00Z",
  "status": 409,
  "error": "Conflict",
  "message": "Configurá tu zona y radio de cobertura para ver solicitudes.",
  "path": "/api/v1/professionals/me/service-requests"
}
```

Códigos: `400`, `401`, `403`, `404`, `409`, `500`. Ver §1.6.

---

## 4. Estados de UI

### 4.1 Listado (`useProfessionalSolicitudes`)

```ts
export type ProfessionalSolicitudesStatus =
  | 'loading'
  | 'success'
  | 'error'
  | 'unauthorized';
```

| Estado | Condición | Qué se renderiza |
|---|---|---|
| `loading` | Primera carga o cambio de página sin datos vigentes | Skeleton de tarjetas, `aria-busy="true"`, anuncio “Cargando solicitudes” |
| `success` + `totalElements === 0` | Respuesta vacía de zona | “Por ahora no hay solicitudes en tu zona” + explicación; sin paginación |
| `success` + `content: []` + `totalElements > 0` | Página fuera de rango | “No hay resultados en esta página” + “Ir a la primera página”; sin paginación |
| `success` + `content.length > 0` | Datos | Tarjetas + total + paginación |
| `error` | 400/403/404/409/500/red | Mensaje (prioriza `message`) + “Reintentar” |
| `unauthorized` | 401 | Nada persistente: se cierra sesión y `ProtectedRoute` redirige a `/login` |

Sub-estado de paginación: `isLoading` (página en curso). Se usa para deshabilitar “Reintentar” y los controles mientras hay request.

### 4.2 Detalle (`useProfessionalSolicitudDetail`)

```ts
export type ProfessionalSolicitudDetailStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'not-found'
  | 'error'
  | 'unauthorized';
```

| Estado | Condición | Qué se renderiza |
|---|---|---|
| `idle` | `id === null` (ruta inválida) | “Solicitud no encontrada” + “Volver al listado”, sin request |
| `loading` | Request en curso | Skeleton con `aria-busy="true"` y “Cargando solicitud” |
| `success` | 200 | Detalle completo + galería + “Volver al listado” |
| `not-found` | 404 | “La solicitud ya no está disponible” + “Volver al listado”; sin reintento |
| `error` | 400/403/409/500/red | `message` + “Volver al listado”; “Reintentar” para 400, 500 y error de red |
| `unauthorized` | 401 | Cierre de sesión y redirección |

### 4.3 Reglas de transición

- `idle → loading` solo si `id !== null`.
- `loading → success | not-found | error | unauthorized`.
- `error → loading` únicamente por acción explícita de “Reintentar”.
- `unauthorized` es terminal: no vuelve a `loading` en el mismo montaje.
- Ninguna transición dispara requests adicionales por efectos colaterales.

---

## 5. Estado del hook de listado

```ts
export interface UseProfessionalSolicitudesResult {
  readonly status: ProfessionalSolicitudesStatus;
  readonly requests: readonly ProfessionalServiceRequestSummary[];
  readonly error: ProfessionalSolicitudUiError | null;
  readonly page: number;          // base 0 confirmada por la respuesta
  readonly totalElements: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  readonly isLoading: boolean;    // true durante cualquier page request
  readonly goToPage: (page: number) => void;
  /** Fuerza page=0 aunque la página vigente ya sea 0 (usado por “Ir a la primera página”). */
  readonly goToFirstPage: () => void;
  readonly retry: () => void;
  readonly refetch: () => void;
}
```

- `page` inicial: `0`.
- `goToPage` ignora valores `< 0`, `>= totalPages` cuando `totalPages > 0` o iguales a la página vigente.
- `retry` vuelve a pedir la página vigente (no resetea a 0), salvo que el estado de error sea de la carga inicial (página 0).
- `goToFirstPage` fuerza `page=0` aunque la página vigente ya sea 0; es la acción de “Ir a la primera página” del estado fuera de rango.
- `refetch` reutiliza la página vigente y se usa tras cambiar el escenario del mock.

## 6. Estado del hook de detalle

```ts
export interface UseProfessionalSolicitudDetailResult {
  readonly status: ProfessionalSolicitudDetailStatus;
  readonly solicitud: ProfessionalServiceRequestDetail | null;
  readonly error: ProfessionalSolicitudUiError | null;
  readonly retry: () => void;
}
```

- `retry` solo tiene efecto en `error` (400, 500 o red). En `not-found` (404) no se ofrece reintento: solo “Volver al listado”.
- Si `id === null`, `retry` es no-op.

---

## 7. Datos sembrados del mock

### 7.1 Listado (`multi-page`)

25 solicitudes (`totalElements: 25`), `size` por defecto 20 → 2 páginas.

| Página | Ids | Mezcla |
|---|---|---|
| 0 | 1-20 | `OPEN` e `IN_QUOTATION`, zonas variadas, distancias enteras y decimales, fechas `T12:00:00Z` |
| 1 | 21-25 | 5 solicitudes, `hasNext: false` |

Casos especiales dentro del listado:

| Id | Caso | Uso |
|---|---|---|
| 1 | Detalle con 3 fotos, `displayOrder` 0, 1, 2 | Galería ordenada |
| 2 | Detalle con `photos: []` | Estado “sin fotos” |
| 3 | Detalle con una foto de URL inválida y una válida | Fallback por imagen |
| 4 | `title: ''` y `description: ''` | Fallbacks “Sin título” / “Sin descripción” |
| 5 | `tradeName: null` y `serviceLocation: ''` | Fallbacks de oficio/zona |

`distanceKm` incluye al menos `2.4`, `3`, `7.25` y `0.5`. `createdAt` incluye fechas de distintos meses, todas a las `12:00:00Z`.

### 7.2 Escenarios

| Escenario | `list` | `getById` |
|---|---|---|
| `multi-page` | Datos | Datos |
| `empty` | `totalElements: 0`, `totalPages: 0`, `content: []` | Datos (no bloquea el detalle) |
| `out-of-range` | Página 0: datos; página ≥ 1: `content: []`, `totalElements: 25`, `totalPages: 2`, `hasNext: false` (determinista, sin contadores) | Datos |
| `network-error` | Error de red | Error de red |
| `forbidden` | 403 + `message` | 403 + `message` |
| `coverage` | 409 + `message` | 409 + `message` |
| `expired-session` | 401 + `message`; luego restablece el escenario a `multi-page` | 401 + `message`; mismo reset |
| `detail-not-found` | Datos | 404 + `message` |

`expired-session` es de un solo uso: después de emitir el 401, el mock escribe `'multi-page'` en `sessionStorage` para que el desarrollador no quede bloqueado tras el cierre de sesión. La invocación siguiente devuelve datos normales. Un test del mock verifica el reset.

### 7.3 Paginación del mock

- `totalPages = Math.ceil(totalElements / size)`.
- `hasNext = page + 1 < totalPages`.
- `page >= totalPages` → `content: []`, `totalElements` y `totalPages` reales, `hasNext: false`.
- Excepción controlada: el escenario `out-of-range` fuerza el estado vacío en toda página ≥ 1, aunque `page < totalPages`; la página 0 devuelve datos.
- `page` inválido (`< 0`, no entero) → 400.
- `size` fuera de `[1, 50]` o no entero → 400.

---

## 8. Matriz de trazabilidad

| Requisito | Dónde se resuelve |
|---|---|
| FR-001/FR-003 | Ruta `/solicitudes` + `SolicitudesIndexPage` |
| FR-004 | `/solicitudes/:id` + `parseSolicitudRouteId` |
| FR-005/FR-006 | `ProfessionalSolicitudCard` + `SolicitudStatusBadge` |
| FR-007 | `formatDistanceKm` |
| FR-008 | `formatSolicitudDate` |
| FR-009 | Sin orden en el hook/página; test de no mutación |
| FR-010/FR-012 | `SolicitudPagination` + estado del hook |
| FR-011 | `requestIdRef` + scroll/foco |
| FR-013/FR-014/FR-033 | Estados del listado |
| FR-015 | Enlace “Ver detalle de {título}” |
| FR-016/FR-017 | Página de detalle + `SolicitudPhotoGallery` |
| FR-018 | Regla de no render de §2.6 + test |
| FR-019 | `parseSolicitudRouteId` + estado `idle` |
| FR-020/FR-021/FR-022 | `ProfessionalSolicitudApiError` + estados de error |
| FR-023/FR-024 | `DashboardLayout` profesional + `Button` + tokens |
| FR-025/FR-026 | Semántica, `aria-busy`, `role="alert"`, grid responsive |
| FR-027 | Servicio sobre `apiClient` |
| FR-028/FR-029 | Mock + escenarios + selector `sessionStorage`; `out-of-range` determinista |
| FR-030 | Sin dependencias, sin `any`, imports relativos |
| FR-031/FR-034/FR-035 | Tests colocados (ver research §10); 401 de un solo uso con reset a `multi-page` |
| FR-032 | Prototipos + tabla de diferencias de la spec |

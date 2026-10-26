# Tasks: Panel de solicitudes para el profesional (US-4A)

**Feature**: `04A-panel-solicitudes-profesional`  
**Branch**: `feature/us-4A-ver-solicitudes`  
**Input**: `specs/04A-panel-solicitudes-profesional/spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md` y `contracts/`  
**Target Output**: Listado `/solicitudes` y detalle `/solicitudes/:id` para el profesional, con paginación, estados, galería tolerante, servicio real, mock con 8 escenarios, rutas por rol y build de Docker sin mock.

**Reglas de ejecución**:

- Cada tarea es atómica y deja `npm run typecheck` y `npm test` pasando.
- Cada tarea incluye sus tests colocalizados; no se aceptan tests en carpetas separadas.
- Se ejecuta `npm run lint` en la línea base y en la verificación final; si una tarea introduce un archivo que el lint rechaza, se corrige dentro de esa misma tarea.
- No se agrega ninguna dependencia a `package.json`.
- No se usa `any`; los errores se tratan con `unknown` y type guards.
- Se usan imports relativos, como el resto del código.
- No se modifican `DashboardLayout`, `ProtectedRoute`, `AuthContext`, `LoginPage`, `Button`, `MisSolicitudesPage`, `NewSolicitudPage` ni `EditSolicitudPage`.
- `[P]` solo se aplica a tareas que tocan archivos distintos y no dependen entre sí.
- Las fechas de fixtures y del mock usan `T12:00:00Z`.

---

## Phase 1: Línea base

**Purpose**: Conocer el estado real de la rama antes de tocar código y separar fallas preexistentes de regresiones de esta historia.

**Checkpoint**: Los cuatro comandos tienen un resultado registrado; cualquier falla previa queda anotada y no bloquea el avance.

- [ ] T001 Ejecutar la línea base en la rama actualizada con `dev` y registrar el resultado sin modificar código.
  - **Archivos**: ninguno de código. Registrar el resultado en la nota de esta tarea o en el cuerpo del primer commit de la feature.
  - **Detalle**: Confirmar que la rama es `feature/us-4A-ver-solicitudes`; actualizarla con `dev` según la convención del repositorio (fetch + merge/rebase) sin descartar trabajo local. Verificar Node/npm y que `node_modules` corresponda al lockfile. Ejecutar `npm test`, `npm run typecheck`, `npm run lint` y `npm run build`. Anotar comando, código de salida y primer error relevante. Si algo falla desde antes, documentarlo y continuar; no corregir fallas ajenas a US-4A en esta tarea.
  - **Tests**: No aplica; es una medición de línea base.
  - **Criterio de aceptación**: Los cuatro resultados quedan registrados y se distingue claramente qué falla ya existía.
  - **Commit sugerido**: No aplica; no hay cambios de archivos.

---

## Phase 2: Contratos y servicio real

**Purpose**: Fijar los tipos, utilidades y la capa HTTP que consumirán hooks, componentes y páginas, con el mismo contrato del backend y sin acoplar la UI a Axios.

**Checkpoint**: Los tipos existen, las utilidades están cubiertas por tests y `professionalSolicitudRealService` mapea todos los errores relevantes.

- [ ] T002 Crear los tipos de dominio en `src/types/professionalSolicitud.ts`, las utilidades en `src/utils/solicitudFormat.ts` y el manejo de escenarios en `src/utils/professionalSolicitudMockScenario.ts`, con sus tests colocalizados.
  - **Archivos**:
    - `src/types/professionalSolicitud.ts`
    - `src/types/professionalSolicitud.test.ts`
    - `src/utils/solicitudFormat.ts`
    - `src/utils/solicitudFormat.test.ts`
    - `src/utils/professionalSolicitudMockScenario.ts`
    - `src/utils/professionalSolicitudMockScenario.test.ts`
  - **Detalle**:
    - Definir `ProfessionalServiceRequestStatus = 'OPEN' | 'IN_QUOTATION'`.
    - Definir `ProfessionalServiceRequestPhoto` con `id: string`, `imageUrl: string` y `displayOrder: number`; **no** llamarlo `ServiceRequestPhoto` para no chocar con `src/types/solicitud.ts`.
    - Definir `ProfessionalServiceRequestSummary` con `id`, `title`, `description`, `tradeCode: string | null`, `tradeName: string | null`, `serviceLocation`, `distanceKm`, `status` y `createdAt`.
    - Definir `ProfessionalServiceRequestDetail extends ProfessionalServiceRequestSummary` con `clientId: number`, `availability: string` y `photos: readonly ProfessionalServiceRequestPhoto[]`. `clientId` existe por paridad con el DTO, pero no se renderiza ni se usa en lógica de UI.
    - Definir `ServiceRequestPage<T>` y `ProfessionalServiceRequestPage` con `content`, `page`, `size`, `totalElements`, `totalPages` y `hasNext`.
    - Definir `ProfessionalSolicitudErrorCode`, `ProfessionalSolicitudApiError` (`code`, `statusCode?`, `isNetworkError`, `apiError?`) y `ProfessionalSolicitudUiError`. Reutilizar `ApiErrorResponse` desde `src/types/clientProfile.ts`.
    - Exportar `PROFESSIONAL_SOLICITUD_ERROR_MESSAGES` con los textos de respaldo del contrato.
    - Implementar `formatDistanceKm` con `toFixed(1)` y reemplazo manual de `.` por `,` (`2.4 → "2,4 km"`, `3 → "3,0 km"`), sin `Intl`.
    - Implementar `formatSolicitudDate` con `Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })` y fallback `"Fecha no disponible"` para fechas inválidas.
    - Implementar `parseSolicitudRouteId` con regex `^\d+$`, `Number.isSafeInteger` y `> 0`; rechazar `undefined`, `''`, `abc`, `1.5`, `-2`, `0`, `1e3` y valores no seguros.
    - Implementar `getSolicitudTitle`, `getSolicitudDescription`, `getSolicitudTradeName`, `getSolicitudLocation` y `getSolicitudAvailability` con los fallbacks del contrato.
    - En `professionalSolicitudMockScenario.ts`, exportar la clave `al_toque_us4a_mock_scenario`, el escenario por defecto `'multi-page'`, las 8 opciones con sus etiquetas (“Varias páginas”, “Vacío”, “Página fuera de rango”, “Error de red”, “403”, “409”, “Sesión vencida”, “Detalle no disponible”) y `get`/`set`/`clear`. Las funciones nunca lanzan: si `sessionStorage` falla o el valor es desconocido, `get` devuelve `'multi-page'`.
  - **Tests**:
    - Distancia `2.4`, `3`, `0`, valores con más decimales, `NaN` e `Infinity`.
    - Fecha válida `2026-10-24T12:00:00Z`, fecha vacía, `null`/texto inválido y fechas de distintos meses; usar siempre `T12:00:00Z`.
    - Parseo de id: `abc`, `1.5`, `-2`, `0`, `1e3`, `undefined`, `1`, `42` y `007`.
    - Fallbacks de título, descripción, oficio, zona y disponibilidad.
    - Round-trip de `get`/`set`/`clear`; valor desconocido y `sessionStorage` no disponible.
    - Construcción e `instanceof` de `ProfessionalSolicitudApiError`.
  - **Commit sugerido**: `feat(solicitudes): add professional request types and utilities`

- [ ] T003 Implementar `IProfessionalSolicitudService`, el servicio real sobre `apiClient` y la selección mock/real por `VITE_ENABLE_MOCK_API`, con tests en `src/services/professionalSolicitudService.test.ts`.
  - **Archivos**:
    - `src/services/professionalSolicitudService.ts`
    - `src/services/professionalSolicitudService.test.ts`
    - `src/services/professionalSolicitudService.mock.ts` (solo esqueleto tipado en esta tarea)
  - **Detalle**:
    - Exportar `PROFESSIONAL_REQUESTS_PAGE_SIZE = 20`.
    - Definir `IProfessionalSolicitudService` con `list(page: number, size: number): Promise<ProfessionalServiceRequestPage>` y `getById(id: number): Promise<ProfessionalServiceRequestDetail>`.
    - Implementar `professionalSolicitudRealService` con `apiClient.get` a `/api/v1/professionals/me/service-requests` con `params: { page, size }` y a `/api/v1/professionals/me/service-requests/{id}`. No agregar `Authorization` manual, filtros ni `sort`.
    - `getById` valida `Number.isSafeInteger(id) && id > 0` antes de llamar y lanza `VALIDATION_ERROR` si no cumple.
    - Mapear errores Axios a `ProfessionalSolicitudApiError`: `400 → VALIDATION_ERROR`, `401 → UNAUTHORIZED`, `403 → FORBIDDEN`, `404 → NOT_FOUND`, `409 → COVERAGE_NOT_CONFIGURED`, `5xx → SERVER_ERROR`, sin response → `NETWORK_ERROR` con `isNetworkError: true`, otro → `UNKNOWN`. Priorizar `response.data.message` si es string no vacío; si falta, usar `PROFESSIONAL_SOLICITUD_ERROR_MESSAGES`. Adjuntar `apiError` cuando el cuerpo tenga la forma esperada.
    - Crear un esqueleto mínimo de `src/services/professionalSolicitudService.mock.ts` que implemente `IProfessionalSolicitudMockService` y `reset()`, solo para que el selector compile antes de T004. T004 reemplaza ese esqueleto por el mock completo.
    - El mock importa la interfaz con `import type { IProfessionalSolicitudService } from './professionalSolicitudService'` y los tipos con `import type`, para no generar un ciclo de módulos en tiempo de ejecución. El servicio real importa el mock en runtime; el mock no debe importar valores desde `professionalSolicitudService.ts`.
    - Exportar `professionalSolicitudRealService` y `professionalSolicitudService`; este último elige `professionalSolicitudMockService` cuando `import.meta.env.VITE_ENABLE_MOCK_API === 'true'` y, en cualquier otro caso, el servicio real.
  - **Tests**:
    - URL y `params` de `list`; URL de `getById`; ausencia de params no contratados.
    - `getById` con `0`, `-1`, `1.5` y `NaN` no llama a `apiClient`.
    - Mapeo de `400`, `401`, `403`, `404`, `409`, `500`, error de red y error desconocido, con `code`, `statusCode`, `isNetworkError`, `message` del backend y fallback.
    - `apiError` se propaga cuando existe.
    - Selección con `vi.stubEnv` + `vi.resetModules`: `'true'` → mock; `'false'`, `undefined` y `'TRUE'` → real. No cargar el mock completo en la suite del servicio real.
  - **Commit sugerido**: `feat(solicitudes): add professional requests api service`

---

## Phase 3: Mock en memoria

**Purpose**: Permitir el desarrollo y la demostración sin backend ni JWT, con paginación real, errores equivalentes al servicio real y escenarios seleccionables en caliente.

**Checkpoint**: El mock responde con 25 solicitudes, valida `page`/`size`, cubre los 8 escenarios y `reset()` deja un estado determinista.

- [ ] T004 Reemplazar el esqueleto por el mock completo en `src/services/professionalSolicitudService.mock.ts` y crear `src/services/professionalSolicitudService.mock.test.ts`.
  - **Archivos**:
    - `src/services/professionalSolicitudService.mock.ts`
    - `src/services/professionalSolicitudService.mock.test.ts`
  - **Detalle**:
    - Implementar `IProfessionalSolicitudMockService` en memoria, sin red, con `reset()` que restaura el seed y limpia la clave de escenario. Importar `IProfessionalSolicitudService` y los tipos con `import type` para no crear un ciclo de módulos en runtime.
    - Sembrar 25 solicitudes con ids `1..25`: página 0 = ids 1–20, página 1 = ids 21–25. Mezclar `OPEN` e `IN_QUOTATION`, zonas variadas, distancias `2.4`, `3`, `7.25` y `0.5`, y fechas de distintos meses a las `T12:00:00Z`.
    - Casos especiales: id 1 con 3 fotos y `displayOrder` 0/1/2; id 2 con `photos: []`; id 3 con una URL inválida y una válida; id 4 con `title: ''` y `description: ''`; id 5 con `tradeName: null` y `serviceLocation: ''`.
    - Leer `getProfessionalSolicitudMockScenario()` en **cada** llamada de `list` y `getById`, no al importar el módulo.
    - Paginación real: validar `Number.isInteger(page) && page >= 0` y `Number.isInteger(size) && size >= 1 && size <= 50`; valores inválidos lanzan `VALIDATION_ERROR`/400. Calcular `totalElements`, `totalPages = Math.ceil(totalElements / size)` y `hasNext = page + 1 < totalPages`. Una `page >= totalPages` devuelve `content: []` conservando `totalElements` y `totalPages`, con `hasNext: false`.
    - Escenario `out-of-range`: determinista y sin contadores. Página 0 devuelve datos normales; toda página `>= 1` devuelve `content: []` con `totalElements: 25`, `totalPages: 2` y `hasNext: false`. No usar estado acumulado ni depender del número de invocaciones, para que `React.StrictMode` (efectos duplicados en desarrollo) no altere el resultado.
    - Escenario `expired-session` (de un solo uso): responde 401 `UNAUTHORIZED` con `message` a **todas** las llamadas que ocurran en el mismo instante, tanto en `list` como en `getById`. El restablecimiento a `'multi-page'` es diferido: programar `setTimeout(() => setProfessionalSolicitudMockScenario('multi-page'), 0)` y rechazar el 401 sin escribir el escenario de forma sincrónica. Así `React.StrictMode`, que ejecuta los efectos dos veces en desarrollo, no consume el 401 en una llamada descartada: ambas llamadas ven el escenario activo y, cuando corre el temporizador, el escenario vuelve a “Varias páginas”. No usar contadores.
    - Escenarios restantes: `multi-page` normal; `empty` con `totalElements: 0`, `totalPages: 0`, `content: []` y detalle normal; `network-error` con `NETWORK_ERROR` e `isNetworkError: true`; `forbidden` 403 `FORBIDDEN`; `coverage` 409 `COVERAGE_NOT_CONFIGURED`; `detail-not-found` con listado normal y `getById` 404 `NOT_FOUND`.
    - Ningún escenario distinto de `expired-session` modifica el escenario guardado.
  - **Tests**:
    - Paginación de 20/5, `totalElements`, `totalPages`, `hasNext` y página fuera de rango natural.
    - Validación de `page` (`-1`, `1.5`) y `size` (`0`, `51`, `10.5`) con 400.
    - Cada uno de los 8 escenarios en `list` y `getById`.
    - `out-of-range`: página 0 con datos; página 1 y página 2 vacías con 25/2/`hasNext: false`; invocar dos veces seguidas y luego pedir página 1 para comprobar que no hay contador ni estado acumulado.
    - `expired-session` con temporizadores simulados: `vi.useFakeTimers()`; dos llamadas seguidas a `list` sin avanzar el reloj rechazan con 401 y `message`; el getter sigue devolviendo `'expired-session'`; tras `vi.runAllTimers()` el getter devuelve `'multi-page'` y la llamada siguiente resuelve datos. Repetir el flujo para `getById`. Restaurar `vi.useRealTimers()` en `afterEach`.
    - Casos especiales del seed: 3 fotos, sin fotos, una URL inválida, fallbacks y `distanceKm`.
    - `reset()` restaura datos y escenario.
  - **Commit sugerido**: `feat(solicitudes): add in-memory mock with selectable scenarios`

---

## Phase 4: Hooks

**Purpose**: Encapsular carga, paginación, descarte de respuestas obsoletas y cierre de sesión para que las páginas no conozcan el servicio concreto.

**Checkpoint**: El listado y el detalle tienen hooks testeables con promesas controladas, sin timers reales.

- [ ] T005 [P] [US1] Implementar `src/hooks/useProfessionalSolicitudes.ts` y sus pruebas en `src/hooks/useProfessionalSolicitudes.test.ts`.
  - **Archivos**:
    - `src/hooks/useProfessionalSolicitudes.ts`
    - `src/hooks/useProfessionalSolicitudes.test.ts`
  - **Detalle**:
    - Exponer `status: 'loading' | 'success' | 'error' | 'unauthorized'`, `requests`, `error`, `page` (base 0 confirmada), `totalElements`, `totalPages`, `hasNext`, `isLoading`, `goToPage`, `goToFirstPage`, `retry` y `refetch`.
    - Cargar la página 0 al montar. Usar `requestIdRef` monotónico e `isMountedRef`; solo la última request aplica estado. La página mostrada sale de `response.page`, no del click.
    - `goToPage` ignora `page < 0`, ignora `page >= totalPages` cuando `totalPages > 0` e ignora la página vigente si ya hay una request en curso para ella. Solicita con `PROFESSIONAL_REQUESTS_PAGE_SIZE`.
    - `goToFirstPage` fuerza `page=0` aunque la página vigente ya sea 0; se usa en el CTA “Ir a la primera página”.
    - `retry` vuelve a pedir la página vigente; `refetch` recarga la página vigente y se usa al cambiar el escenario del mock.
    - Ante 401, llamar `logout()` una sola vez con un guard `hasHandledUnauthorizedRef`, dejar `status = 'unauthorized'` y no navegar. No mostrar reintento para 401.
    - No ordenar `content`; conservar el orden del backend.
  - **Tests**:
    - Carga inicial exitosa y estado `loading`.
    - Cambio de página y actualización de `page`, totales y `hasNext`.
    - Respuestas obsoletas: dos `list` con `Promise` resueltas fuera de orden; gana la última.
    - `goToFirstPage` desde página 1 y desde página 0 (siempre solicita 0).
    - `retry` y `refetch` vuelven a pedir la página vigente.
    - 401: `logout()` una vez aunque haya dos requests en vuelo, estado `unauthorized`, sin navegación ni reintento.
    - No mutación del array de solicitudes.
  - **Commit sugerido**: `feat(solicitudes): add professional requests list hook`

- [ ] T006 [P] [US2] Implementar `src/hooks/useProfessionalSolicitudDetail.ts` y sus pruebas en `src/hooks/useProfessionalSolicitudDetail.test.ts`.
  - **Archivos**:
    - `src/hooks/useProfessionalSolicitudDetail.ts`
    - `src/hooks/useProfessionalSolicitudDetail.test.ts`
  - **Detalle**:
    - Exponer `status: 'idle' | 'loading' | 'success' | 'not-found' | 'error' | 'unauthorized'`, `solicitud`, `error` y `retry`.
    - Si `id === null`, no llamar al backend y quedar en `idle`; `retry` es no-op.
    - Con `id` válido, cargar y pasar a `loading`; 404 → `not-found` con mensaje “La solicitud ya no está disponible” y sin reintento; 401 → `logout()` una vez, `unauthorized`, sin navegar; 400/403/409/500/red → `error` con `error.message`.
    - `retry` solo tiene efecto en `error` (400, 500 o red), no en `not-found`, `idle`, `success` ni `unauthorized`.
    - Cambio de `id`: reiniciar estado y descartar respuesta anterior con `requestIdRef`; `isMountedRef` evita actualizar tras desmontar.
  - **Tests**:
    - Carga exitosa y `loading`.
    - `id = null`: no se llama al servicio, estado `idle`, `retry` no-op.
    - 404 → `not-found`; 401 → `logout()` una vez y `unauthorized`; 500/red → `error` con reintento; 400/403/409 → `error`.
    - Cambio de id durante una carga: gana el último id.
    - Desmontaje sin actualización de estado.
  - **Commit sugerido**: `feat(solicitudes): add professional request detail hook`

---

## Phase 5: Componentes del listado

**Purpose**: Construir las piezas visuales del listado con accesibilidad, textos del contrato y estados diferenciados.

**Checkpoint**: Tarjeta, paginación, skeleton, vacío de zona, página fuera de rango y error están cubiertos por tests aislados.

- [ ] T007a [P] [US1] Implementar `ProfessionalSolicitudCard`, `SolicitudPagination` y los helpers de ruta, con tests colocalizados.
  - **Archivos**:
    - `src/components/solicitudes/ProfessionalSolicitudCard.tsx`
    - `src/components/solicitudes/ProfessionalSolicitudCard.test.tsx`
    - `src/components/solicitudes/SolicitudPagination.tsx`
    - `src/components/solicitudes/SolicitudPagination.test.tsx`
    - `src/constants/routes.ts`
  - **Detalle**:
    - `ProfessionalSolicitudCard`: props `readonly solicitud`; renderizar `tradeName` con fallback, `title`, descripción con `line-clamp-2`, zona, `formatDistanceKm`, `formatSolicitudDate`, `SolicitudStatusBadge` y `Link` a `professionalSolicitudDetailPath(solicitud.id)` con `aria-label` “Ver detalle de {título}”. Prohibido `clientId`, contacto, dirección exacta, precio, urgencia o foto del cliente.
    - `SolicitudPagination`: props `page`, `totalPages`, `hasNext`, `disabled`, `onPrevious`, `onNext`; región `aria-label="Paginación de solicitudes"`; indicador “Página {page + 1} de {totalPages}”; anterior deshabilitado con `page <= 0` o `disabled`; siguiente deshabilitado con `!hasNext` o `disabled`. **No recibe ni renderiza `totalElements`**: el total “N solicitudes” se renderiza en la página, fuera de este componente. Esto ajusta el contrato de §8.2 de `contracts/ui-contracts.md`.
    - En `src/constants/routes.ts`, agregar `PROFESSIONAL_SOLICITUDES_PATH = '/solicitudes'` y `professionalSolicitudDetailPath(id)`. T009a verifica y finaliza estas constantes al registrar las rutas.
    - Reutilizar `Button` y `SolicitudStatusBadge`; no duplicar estilos ni tokens.
  - **Tests**:
    - Tarjeta: todos los campos, badge “Abierta”/“En cotización”, enlace con nombre accesible, fallbacks y ausencia de datos prohibidos.
    - Paginación: indicador, ausencia del total “N solicitudes”, deshabilitados en primera/última página, `disabled` global y callbacks.
  - **Commit sugerido**: `feat(solicitudes): add request card and pagination`

- [ ] T007b [P] [US1] Implementar los componentes de estado del listado, con tests colocalizados.
  - **Archivos**:
    - `src/components/solicitudes/SolicitudListSkeleton.tsx`
    - `src/components/solicitudes/SolicitudListSkeleton.test.tsx`
    - `src/components/solicitudes/SolicitudZoneEmptyState.tsx`
    - `src/components/solicitudes/SolicitudZoneEmptyState.test.tsx`
    - `src/components/solicitudes/SolicitudOutOfRangeState.tsx`
    - `src/components/solicitudes/SolicitudOutOfRangeState.test.tsx`
    - `src/components/solicitudes/SolicitudListErrorState.tsx`
    - `src/components/solicitudes/SolicitudListErrorState.test.tsx`
  - **Detalle**:
    - `SolicitudListSkeleton`: `role="status"`, `aria-busy="true"`, `aria-label="Cargando solicitudes"`, texto `sr-only` “Cargando solicitudes…”, tarjetas `animate-pulse` con la grilla del listado.
    - `SolicitudZoneEmptyState`: título “Por ahora no hay solicitudes en tu zona” y texto “Cuando un Cliente publique un pedido compatible con tus oficios y tu radio, lo vas a ver acá.”; sin CTA ni filtros.
    - `SolicitudOutOfRangeState`: título “No hay resultados en esta página” y `Button` “Ir a la primera página” que invoca `onGoToFirstPage`; no usar el mensaje de zona vacía.
    - `SolicitudListErrorState`: `role="alert"`, `error.message`, `Button` “Reintentar” con `isLoading={isRetrying}` y `disabled={isRetrying}`; no se monta para 401.
    - Las dos variantes de vacío quedan separadas: zona (`totalElements === 0`) y página sin resultados (`content: []` con `totalElements > 0`). El total no se renderiza en estos componentes.
  - **Tests**:
    - Skeleton: `aria-busy`, `role`, etiqueta y cantidad de tarjetas.
    - Vacío de zona: textos y ausencia de CTA.
    - Fuera de rango: texto y callback.
    - Error: mensaje, `role="alert"`, reintento y estado `isRetrying`.
  - **Commit sugerido**: `feat(solicitudes): add list state components`

---

## Phase 6: Galería y selector de escenarios

**Purpose**: Tolerar fotos ausentes o rotas y exponer el cambio de escenario solo en desarrollo.

**Checkpoint**: La galería mantiene el layout con 0, 1 o varias fotos rotas; el selector muestra las 8 opciones y persiste la elección.

- [ ] T008 [P] [US2] Implementar `SolicitudPhotoGallery` y `MockScenarioSelector` con sus tests colocalizados.
  - **Archivos**:
    - `src/components/solicitudes/SolicitudPhotoGallery.tsx`
    - `src/components/solicitudes/SolicitudPhotoGallery.test.tsx`
    - `src/components/solicitudes/MockScenarioSelector.tsx`
    - `src/components/solicitudes/MockScenarioSelector.test.tsx`
  - **Detalle**:
    - Galería: props `photos` y `solicitudTitle`. Ordenar una copia por `displayOrder` ascendente sin mutar el array. Con `photos.length === 0`, mostrar “Esta solicitud no incluye fotos.” y no renderizar grid. Cada imagen usa `alt` “Foto {n} de la solicitud: {título}”, `loading="lazy"` y `decoding="async"`.
    - Error por imagen: reemplazar el `<img>` por un bloque `role="img"` con `aria-label="No se pudo cargar la imagen"` y texto visible “No se pudo cargar la imagen.”; el estado es local a cada foto y se resetea cuando cambia `imageUrl`.
    - Selector: `<label>` visible “Escenario de desarrollo” asociado a un `<select>`; opciones desde `PROFESSIONAL_SOLICITUD_MOCK_SCENARIO_OPTIONS` (8 opciones); props `value`, `onChange`, `className?`. Al cambiar, persistir con `setProfessionalSolicitudMockScenario` y llamar `onChange`.
    - El selector no se renderiza cuando `import.meta.env.VITE_ENABLE_MOCK_API !== 'true'`; las páginas también pueden condicionar el montaje.
  - **Tests**:
    - Galería con 3 fotos desordenadas: orden por `displayOrder` y `alt`.
    - `photos: []`: mensaje y ausencia de imágenes.
    - Una foto rota: fallback accesible y las demás visibles.
    - Todas rotas: todos los reemplazos y layout estable.
    - Cambio de `imageUrl`: reset del error.
    - Selector: 8 opciones, etiqueta, valor actual, cambio persistido y `onChange`.
    - Selector con mock apagado: no renderiza el control; con mock activo, sí.
  - **Commit sugerido**: `feat(solicitudes): add tolerant photo gallery and mock selector`

---

## Phase 7: Páginas, rutas e integración por rol

**Purpose**: Integrar hooks y componentes en las pantallas reales y registrar las rutas sin romper la experiencia del cliente.

**Checkpoint**: `/solicitudes` resuelve por rol; `/solicitudes/:id` es solo profesional; las rutas estáticas se declaran antes de `:id`; el cliente conserva sus pantallas.

**Orden de ejecución de la fase**: T009b → T009c → T009a. T009a integra y prueba las rutas una vez que existen las páginas; el sufijo indica el alcance, no el orden.

- [ ] T009a [US1] Integrar `SolicitudesIndexPage`, las rutas, `src/constants/routes.ts` y `src/App.test.tsx`. **Ejecutar después de T009b y T009c.**
  - **Archivos**:
    - `src/pages/SolicitudesIndexPage.tsx`
    - `src/pages/SolicitudesIndexPage.test.tsx`
    - `src/constants/routes.ts`
    - `src/App.tsx`
    - `src/App.test.tsx`
  - **Detalle**:
    - `SolicitudesIndexPage`: leer `user` de `useAuth`; `role === 'PROFESSIONAL'` → `ProfessionalSolicitudesPage`; cualquier otro rol autenticado → `MisSolicitudesPage`. No hace requests ni renderiza layout propio.
    - En `src/constants/routes.ts`, dejar `PROFESSIONAL_SOLICITUDES_PATH` y `professionalSolicitudDetailPath`; conservar `DASHBOARD_PATH`.
    - En `src/App.tsx`, registrar en este orden: `/solicitudes/nueva` (CLIENT), `/solicitudes/:id/editar` (CLIENT), `/solicitudes` (CLIENT y PROFESSIONAL, `SolicitudesIndexPage`), `/solicitudes/:id` (PROFESSIONAL, `ProfessionalSolicitudDetailPage`). No tocar `AppLayout` ni el `path="*"`.
    - No modificar `MisSolicitudesPage`, `NewSolicitudPage` ni `EditSolicitudPage`.
  - **Tests**:
    - `SolicitudesIndexPage`: CLIENT → “Mis solicitudes”; PROFESSIONAL → panel nuevo.
    - `App.test.tsx`: `/solicitudes` por rol; `/solicitudes/nueva` y `/solicitudes/:id/editar` siguen resolviendo para CLIENT; `/solicitudes/:id` para PROFESSIONAL y acceso denegado para CLIENT; sin sesión redirige a `/login`; `/solicitudes/abc` muestra “Solicitud no encontrada” sin request y no impide resolver las rutas estáticas.
  - **Commit sugerido**: `feat(solicitudes): expose professional requests routes`

- [ ] T009b [P] [US1] Implementar `ProfessionalSolicitudesPage` y su prueba en `src/pages/ProfessionalSolicitudesPage.test.tsx`.
  - **Archivos**:
    - `src/pages/ProfessionalSolicitudesPage.tsx`
    - `src/pages/ProfessionalSolicitudesPage.test.tsx`
  - **Detalle**:
    - `DashboardLayout` con `variant="professional"` y `searchPlaceholder={null}`. Montar `MockScenarioSelector` solo con mock activo y, al cambiar, llamar `refetch()`.
    - `h1` “Solicitudes en tu zona” con `tabIndex={-1}` y ref para scroll/foco al confirmar página. Subtítulo del prototipo.
    - Estados: `loading` → `SolicitudListSkeleton`; `error` → `SolicitudListErrorState`; `unauthorized` → `null` (redirige `ProtectedRoute`); `success` con `totalElements === 0` → `SolicitudZoneEmptyState`; `content.length === 0 && totalElements > 0` → `SolicitudOutOfRangeState` con `goToFirstPage`; datos → tarjetas.
    - **Total**: renderizar `{totalElements} solicitudes` en la página, **fuera de `SolicitudPagination`**, siempre que `totalElements > 0`. Con `totalElements === 0` no se muestra el total.
    - **Paginación**: montar `SolicitudPagination` solo cuando `totalPages > 1`. Con `totalPages <= 1` y `totalElements > 0`, ocultar la paginación pero **mantener el total visible**. En fuera de rango (`content: []` con `totalElements > 0`), mostrar el total y `SolicitudOutOfRangeState`, sin paginación.
    - Usar `scrollIntoView?.()`.
  - **Tests**:
    - Loading, vacío de zona (`totalElements === 0`, sin total), fuera de rango con CTA que llama `goToFirstPage`, error con reintento, éxito con tarjetas.
    - Total y paginación con 25 elementos y 2 páginas: “25 solicitudes” visible y paginación presente.
    - Total con 5 elementos y 1 página: mockear `useProfessionalSolicitudes` con `totalElements: 5` y `totalPages: 1`; “5 solicitudes” visible y paginación ausente.
    - Fuera de rango: “25 solicitudes” visible y paginación ausente.
    - Cambio de escenario con `refetch`, ausencia de contacto/`clientId`, un solo `h1`.
  - **Commit sugerido**: `feat(solicitudes): add professional requests list page`

- [ ] T009c [P] [US2] Implementar `ProfessionalSolicitudDetailPage`, `SolicitudDetailSkeleton` y sus pruebas colocalizadas.
  - **Archivos**:
    - `src/pages/ProfessionalSolicitudDetailPage.tsx`
    - `src/pages/ProfessionalSolicitudDetailPage.test.tsx`
    - `src/components/solicitudes/SolicitudDetailSkeleton.tsx`
    - `src/components/solicitudes/SolicitudDetailSkeleton.test.tsx`
  - **Detalle**:
    - `SolicitudDetailSkeleton`: `role="status"`, `aria-busy="true"`, `aria-label="Cargando solicitud"` y bloques para encabezado, metadatos, descripción y galería.
    - `ProfessionalSolicitudDetailPage`: `useParams<{ id: string }>()` + `parseSolicitudRouteId`. `DashboardLayout` profesional. “Volver al listado” a `/solicitudes` en todos los estados.
    - `MockScenarioSelector` con mock activo y, al cambiar, `retry()`.
    - Estados: `idle` → “Solicitud no encontrada”; `not-found` → “La solicitud ya no está disponible”; `loading` → `SolicitudDetailSkeleton`; `error` → mensaje + “Volver al listado” + “Reintentar” solo para 400/500/red; `unauthorized` → `null`; `success` → `h1` con el título, metadatos (oficio, zona, disponibilidad, distancia, fecha, estado), secciones “Descripción del problema” y “Ubicación y disponibilidad”, y `SolicitudPhotoGallery`.
    - Prohibido `clientId`, contacto, coordenadas, mapa, precio, urgencia, chat y “Cotizar”.
  - **Tests**:
    - Detalle: id inválido (`abc`, `1.5`, `-2`, `0`) sin request y con “Solicitud no encontrada”; 404; 401 sin reintento; error con reintento; éxito con todos los campos, galería, “Volver al listado” y ausencia de datos prohibidos; cambio de escenario con `retry`.
    - Skeleton: `role`, `aria-busy`, etiqueta y bloques visibles.
  - **Commit sugerido**: `feat(solicitudes): add professional request detail page`

---

## Phase 8: Imagen Docker

**Purpose**: Evitar que un build de producción active el mock por accidente y asegurar que secretos locales no entren a la imagen.

**Checkpoint**: El build de Docker usa `VITE_ENABLE_MOCK_API=false` por defecto y los archivos `.env` locales quedan fuera del contexto sin excluir `.env.production` a ciegas.

- [ ] T010 [P] Actualizar `Dockerfile` y `.dockerignore` para el build de producción.
  - **Archivos**:
    - `Dockerfile`
    - `.dockerignore`
  - **Detalle**:
    - En el stage `build`, agregar `ARG VITE_ENABLE_MOCK_API=false` y `ENV VITE_ENABLE_MOCK_API=$VITE_ENABLE_MOCK_API` antes de `RUN npm run build`, junto a las variables `VITE_API_BASE_URL` y `VITE_GOOGLE_CLIENT_ID` existentes. Así el mock queda desactivado por defecto y solo se activa si se pasa explícitamente el build arg.
    - Mantener el resto de los stages, `nginx.conf` y el `CMD` sin cambios.
    - En `.dockerignore`, para archivos de entorno, excluir **solo** `.env`, `.env.local` y `.env.*.local`; mantener las demás exclusiones (`node_modules`, `dist`, `.git`, etc.). No usar un patrón global `.env.*` y no excluir `.env.production` sin comprobar antes que no se usa en el build. Agregar un comentario en `.dockerignore` que documente que `.env.production` se conserva a propósito si el proyecto lo necesita.
    - No modificar `package.json`, `vite.config.ts` ni código fuente.
  - **Tests**: No aplica test unitario. Validar con `npm run build`; si hay Docker disponible, ejecutar `docker build -t altoque-front-us4a .` y comprobar que el build completa y que el contexto no incluye `.env`, `.env.local` ni `.env.*.local`. Si existe `.env.production`, verificar que sí entra al contexto y documentar la decisión en el cuerpo del commit.
  - **Commit sugerido**: `chore(docker): disable mock api in production builds`

---

## Phase 9: Verificación final

**Purpose**: Confirmar que la feature cumple los criterios de cierre, que los 8 escenarios se pueden recorrer a mano y que no hay regresiones.

**Checkpoint**: `npm test`, `npm run typecheck`, `npm run lint` y `npm run build` pasan; la prueba manual de los 8 escenarios queda registrada.

- [ ] T011 Ejecutar la verificación final y la prueba manual de los 8 escenarios con el mock.
  - **Archivos**: ninguno de código; registrar el resultado en la nota de la tarea.
  - **Detalle**:
    - Ejecutar `npm test`, `npm run typecheck`, `npm run lint` y `npm run build`; corregir cualquier error antes de cerrar.
    - Verificar que no se agregaron dependencias a `package.json`, que no hay `any` nuevos y que no se modificaron `DashboardLayout`, `ProtectedRoute`, `AuthContext`, `LoginPage`, `Button`, `MisSolicitudesPage`, `NewSolicitudPage` ni `EditSolicitudPage`.
    - Obtener una sesión profesional: usar una cuenta profesional real o inyectar la sesión de `quickstart.md` §3.1 en `localStorage` (`al_toque_session` con `role: 'PROFESSIONAL'`, `roles: ['PROFESSIONAL']` y un token no vacío) y recargar. No usar la sesión de cliente para esta prueba.
    - Con `VITE_ENABLE_MOCK_API=true` y la sesión profesional, recorrer: “Varias páginas”, “Vacío”, “Página fuera de rango”, “Error de red”, “403”, “409”, “Sesión vencida” y “Detalle no disponible”.
    - En “Página fuera de rango”: la página 0 muestra datos; al pasar a “Página siguiente” aparece “No hay resultados en esta página”; “Ir a la primera página” vuelve a datos. Repetir para confirmar que es determinista con `React.StrictMode`.
    - En “Sesión vencida”: con `React.StrictMode` activo (es el modo por defecto de `src/main.tsx`), verificar que las dos invocaciones de efectos reciben 401, que el cierre de sesión y la redirección al login ocurren una sola vez y que no hay bucle ni doble logout. Después de volver a iniciar sesión (el temporizador de 0 ms ya se habrá ejecutado), el selector ya está en “Varias páginas” y el listado carga datos, sin quedar bloqueado.
    - Verificar que `/solicitudes/nueva` y `/solicitudes/:id/editar` siguen funcionando para CLIENT y que `/solicitudes/:id` muestra acceso denegado para CLIENT.
  - **Tests**: Toda la suite y la prueba manual de los 8 escenarios.
  - **Criterio de aceptación**: Los cuatro comandos terminan con código 0 y la prueba manual no encuentra desvíos.
  - **Commit sugerido**: No aplica; es una tarea de verificación sin cambios de archivos.

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    P1["Phase 1: Línea base"] --> P2["Phase 2: Contratos y servicio real"]
    P2 --> P3["Phase 3: Mock en memoria"]
    P3 --> P4["Phase 4: Hooks"]
    P4 --> P5["Phase 5: Componentes del listado"]
    P4 --> P6["Phase 6: Galería y selector"]
    P5 --> P7["Phase 7: Páginas y rutas"]
    P6 --> P7
    P1 --> P8["Phase 8: Imagen Docker"]
    P7 --> P9["Phase 9: Verificación final"]
    P8 --> P9
```

### Dependencias concretas

- **T001**: sin dependencias.
- **T002**: requiere T001.
- **T003**: requiere T002; crea el esqueleto del mock solo para que el selector compile.
- **T004**: requiere T003 (interfaz y esqueleto) y T002 (tipos/utilidades de escenario).
- **T005**: requiere T004 (servicio seleccionado y escenarios).
- **T006**: requiere T004.
- **T007a**: requiere T002 (tipos, formatos y rutas); puede ejecutarse en paralelo con T007b y T008.
- **T007b**: requiere T002; puede ejecutarse en paralelo con T007a y T008.
- **T008**: requiere T002; puede ejecutarse en paralelo con T007a y T007b.
- **T009b**: requiere T005, T007a, T007b y T008; puede ejecutarse en paralelo con T009c.
- **T009c**: requiere T006, T007a y T008; puede ejecutarse en paralelo con T009b.
- **T009a**: requiere T009b y T009c; se ejecuta al final de la fase 7 para integrar y probar las rutas.
- **T010**: independiente de las fases de código; puede ejecutarse en paralelo después de T001.
- **T011**: requiere todas las fases anteriores.

### User Story Mapping

| Historia | Tareas principales |
| :--- | :--- |
| **US1** · Ver solicitudes compatibles | T002, T003, T004, T005, T007a, T007b, T009b, T009a |
| **US2** · Abrir el detalle | T006, T008, T009c, T009a |
| **US3** · Navegar entre páginas | T005, T007a, T009b, T009a |
| **US4** · Estados de carga, vacío, error y éxito | T004, T005, T007b, T009b, T009a |
| **US5** · Sesión y rol | T005, T006, T009a |

### Criterios de validación independiente

- **US1**: con 25 solicitudes, el listado muestra 20 tarjetas con todos los campos, el total “25 solicitudes” fuera de la paginación y sin datos del cliente.
- **US2**: desde una tarjeta se abre el detalle, se ven fotos ordenadas, “Volver al listado” y ningún dato prohibido.
- **US3**: “Página siguiente” solicita `page=1`, actualiza el indicador y “Página anterior” vuelve a `page=0`; con 5 elementos y 1 página, el total sigue visible aunque la paginación se oculte.
- **US4**: carga, vacío de zona, fuera de rango, error y éxito se distinguen con sus textos y acciones; el total se muestra siempre que `totalElements > 0`.
- **US5**: CLIENT conserva “Mis solicitudes”, PROFESSIONAL ve el panel y sin sesión redirige a `/login`; el 401 con `React.StrictMode` cierra sesión una vez.

---

## Parallel Opportunities

- **T005 y T006** tocan hooks distintos y pueden ejecutarse en paralelo después de T004.
- **T007a, T007b y T008** tocan componentes distintos y pueden ejecutarse en paralelo después de T002.
- **T009b y T009c** tocan páginas distintas y pueden ejecutarse en paralelo después de T005–T008.
- **T009a** integra rutas y tests y debe ejecutarse después de T009b y T009c, aunque su ID aparezca primero.
- **T010** toca solo `Dockerfile` y `.dockerignore`; puede ejecutarse en paralelo con las fases 2–7.
- **T003 y T004 no pueden paralelizarse**: T004 reemplaza el esqueleto creado por T003.
- No marcar como `[P]` tareas que modifiquen el mismo archivo o dependan de una tarea anterior de la misma cadena.

---

## Estrategia de commits atómicos

1. **Un commit por tarea** T002–T010, incluidas las subdivisiones T007a/T007b y T009a/T009b/T009c, con el mensaje sugerido en cada una.
2. Antes de cada commit ejecutar `npm run typecheck && npm test`. Si falla, corregir dentro de la misma tarea; no avanzar con la siguiente.
3. T001 y T011 no generan commit: solo registran resultados de verificación.
4. El orden de commits de la fase 7 es **T009b → T009c → T009a**, aunque el ID de integración sea T009a.
5. No mezclar en un mismo commit capas distintas (tipos, servicio, mock, hooks, UI, configuración).
6. Si una tarea requiere un ajuste menor en un archivo de una tarea anterior, incluirlo en la tarea actual y mencionarlo en el cuerpo del commit.
7. No commitear `node_modules/`, `dist/`, `.env` ni artefactos generados.
8. Mantener la rama `feature/us-4A-ver-solicitudes`.

---

## Notas

- **Sin dependencias nuevas**: no MSW, no librerías de paginación, fechas, estado global ni componentes. No modificar `package.json`.
- **Sin código duplicado**: reutilizar `DashboardLayout` con `variant="professional"` y `searchPlaceholder={null}`, `Button`, `SolicitudStatusBadge` y los tokens `brand-*`.
- **Sin tocar al cliente**: `MisSolicitudesPage`, `NewSolicitudPage` y `EditSolicitudPage` quedan intactos; `/solicitudes` solo cambia de pantalla según el rol.
- **Sin datos prohibidos**: la UI no renderiza `clientId`, nombre, foto, contacto, dirección exacta, coordenadas, precio, urgencia, mapa, chat ni cotización.
- **Foto**: el tipo se llama `ProfessionalServiceRequestPhoto`; no colisiona con `ServiceRequestPhoto` de `src/types/solicitud.ts`.
- **Mock**: la clave es `al_toque_us4a_mock_scenario`; el escenario se lee en cada llamada. `VITE_ENABLE_MOCK_API=true` selecciona el mock y muestra el selector. El mock importa la interfaz y los tipos con `import type` para no crear un ciclo de módulos en runtime.
- **Página fuera de rango**: determinista, sin contadores. Página 0 con datos; página ≥ 1 vacía con `totalElements: 25`, `totalPages: 2`, `hasNext: false`. `React.StrictMode` duplica efectos y no debe cambiar el resultado.
- **Sesión vencida**: de un solo uso y con reset diferido. Todas las llamadas del mismo instante reciben 401; el mock programa `setTimeout(..., 0)` para volver a `multi-page`, de modo que StrictMode no consume el 401 en una llamada descartada. El test usa temporizadores simulados: dos llamadas rechazan, se avanza el reloj y la siguiente devuelve datos.
- **401 de producto**: el hook llama `logout()` una vez; `ProtectedRoute` redirige; no se agrega interceptor global ni reintento. La prueba manual se hace con StrictMode activo.
- **Total**: “N solicitudes” se renderiza en la página, fuera de `SolicitudPagination`, siempre que `totalElements > 0`. Si `totalPages <= 1`, se oculta solo la paginación; el total sigue visible. Con `totalElements === 0` no se muestra el total.
- **Paginación**: `requestIdRef` + `isMountedRef`; la página mostrada es la confirmada por la respuesta; tamaño fijo 20. `SolicitudPagination` solo muestra indicador y controles, no el total.
- **Rutas**: declarar `/solicitudes/nueva` y `/solicitudes/:id/editar` antes de `/solicitudes/:id`; `/solicitudes` resuelve por rol; el id inválido se valida en la página, no en el router.
- **Accesibilidad**: un `h1` por pantalla, `aria-busy` en skeletons, `role="alert"` en errores, `alt` descriptivo, foco visible y `tabIndex={-1}` en el `h1` del listado.
- **Tests**: un archivo por pieza, colocalizado. Fechas a las `12:00:00Z`; `sessionStorage.clear()` en `beforeEach` de mock y selector; `vi.useFakeTimers()`/`vi.useRealTimers()` para el reset diferido de “Sesión vencida”; promesas controladas para respuestas obsoletas; `scrollIntoView?.()` por jsdom.
- **Docker**: el build usa `VITE_ENABLE_MOCK_API=false` por defecto. Para archivos de entorno, `.dockerignore` excluye solo `.env`, `.env.local` y `.env.*.local`; `.env.production` se conserva salvo que se compruebe que no se usa, y la decisión queda documentada en el archivo.
- **Cierre**: `npm test`, `npm run typecheck`, `npm run lint` y `npm run build` deben pasar sin errores.

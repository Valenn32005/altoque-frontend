# Research: Panel de solicitudes para el profesional (US-4A)

**Feature**: `04A-panel-solicitudes-profesional` | **Date**: 2026-10-25 | **Plan**: [plan.md](./plan.md)
**Spec**: [spec.md](./spec.md) | **Rama real**: `feature/us-4A-ver-solicitudes`

Este documento resuelve las decisiones técnicas del plan sobre el código existente. No se agregan dependencias, no se usa `any` y todos los imports son relativos, como en el resto del repositorio.

---

## 1. Resolución de `/solicitudes` por rol sin romper las rutas del cliente

### Decisión

Mantener **una sola ruta `/solicitudes`** con un componente discriminador por rol, y registrar el detalle profesional en `/solicitudes/:id` con `allowedRoles={['PROFESSIONAL']}`.

En `src/App.tsx`:

```tsx
<Route
  path="/solicitudes/nueva"
  element={
    <ProtectedRoute allowedRoles={['CLIENT']}>
      <NewSolicitudPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/solicitudes/:id/editar"
  element={
    <ProtectedRoute allowedRoles={['CLIENT']}>
      <EditSolicitudPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/solicitudes"
  element={
    <ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}>
      <SolicitudesIndexRoute />
    </ProtectedRoute>
  }
/>
<Route
  path="/solicitudes/:id"
  element={
    <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
      <ProfessionalSolicitudDetailPage />
    </ProtectedRoute>
  }
/>
```

`SolicitudesIndexRoute` es un componente mínimo en `src/pages/SolicitudesIndexPage.tsx`:

```tsx
export function SolicitudesIndexPage() {
  const { user } = useAuth();
  if (user?.role === 'PROFESSIONAL') {
    return <ProfessionalSolicitudesPage />;
  }
  return <MisSolicitudesPage />;
}
```

### Rationale

- La spec exige la ruta exacta `/solicitudes` para ambos roles (FR-001 y FR-003); crear `/solicitudes-profesional` rompería el contrato de navegación.
- `MisSolicitudesPage` y la nueva página profesional ya renderizan su propio `DashboardLayout`. El discriminador no duplica layout ni lógica: solo elige la página.
- `ProtectedRoute` resuelve los tres casos transversales sin código nuevo: sesión inicializándose (spinner), sin sesión (`Navigate to="/login" replace`) y rol no permitido (pantalla de acceso denegado existente). Un cliente que entre a `/solicitudes/:id` recibe exactamente esa pantalla, tal como pide el escenario 4 de US-5.
- `AppLayout` ya considera `/solicitudes*` dentro de la experiencia dashboard (`src/App.tsx`, líneas 157-168), por lo que no hay que tocar Header/Footer ni el layout público.

### Orden de rutas estáticas frente a `:id`

Se registran **antes** de `/solicitudes/:id`:

1. `/solicitudes/nueva`
2. `/solicitudes/:id/editar`
3. `/solicitudes`
4. `/solicitudes/:id`

React Router 7 puntúa rutas por especificidad y ya prioriza los segmentos estáticos, pero el orden explícito deja la intención documentada y evita que un futuro cambio a un matcher propio o a una ruta comodín capture `nueva` o `editar`. Además, `/solicitudes/:id/editar` tiene un segmento más que `/solicitudes/:id`, por lo que nunca colisiona; `/solicitudes/nueva` sí sería un valor válido de `:id` si se declarara primero, y por eso queda arriba.

No se toca el `path="*"` existente: un id no numérico **sí** matchea `/solicitudes/:id`; la validación se hace dentro de la página (ver §7), no en el router.

### Alternativas descartadas

- **Dos rutas distintas** (`/solicitudes` y `/solicitudes-profesional`): incumple FR-001/FR-003.
- **Redirigir por rol a otra ruta**: agrega un salto visible y una URL distinta de la contratada.
- **Renderizar ambas pantallas y ocultar una**: monta hooks y requests innecesarios, y complica los tests.
- **Mover `/solicitudes` a un layout con `Outlet`**: obligaría a refactorizar `MisSolicitudesPage` y `DashboardLayout`; mayor riesgo de regresión para el cliente.

---

## 2. Patrón de servicio: interfaz, implementación real y mock con escenarios

### Decisión

Seguir el patrón ya usado por `portfolioService` (`src/services/portfolioService.ts`) y `professionalService`:

```text
src/types/professionalSolicitud.ts        Tipos de dominio, página y error
src/services/professionalSolicitudService.ts       Interfaz + implementación real + selector
src/services/professionalSolicitudService.mock.ts  Mock en memoria + escenarios
src/utils/professionalSolicitudMockScenario.ts     Tipo, claves y lectura/escritura de sessionStorage
```

La interfaz vive en el servicio y se exporta para que el mock la implemente:

```ts
export interface IProfessionalSolicitudService {
  list(page: number, size: number): Promise<ServiceRequestPage<ProfessionalServiceRequestSummary>>;
  getById(id: number): Promise<ProfessionalServiceRequestDetail>;
}
```

La selección se resuelve en evaluación de módulo, igual que el portfolio:

```ts
export const professionalSolicitudService: IProfessionalSolicitudService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? professionalSolicitudMockService
    : professionalSolicitudRealService;
```

La implementación real usa `apiClient` (`src/services/apiClient.ts`), que ya adjunta `Authorization: Bearer` leyendo `getAuthToken()`:

- `GET /api/v1/professionals/me/service-requests?page={page}&size={size}`
- `GET /api/v1/professionals/me/service-requests/{id}`

El mapeo de errores copia el patrón de `portfolioService.mapError`: `axios.isAxiosError`, lectura segura de `response.data.message` con un type guard (`unknown` → `{ message?: unknown }`), y mensajes de respaldo por código HTTP. La clase `ProfessionalSolicitudApiError` expone `code`, `statusCode`, `isNetworkError` y, cuando existe, `apiError: ApiErrorResponse` reutilizado de `src/types/clientProfile.ts`.

### Mock: escenario leído en cada llamada

A diferencia de `portfolioService`, el mock **no** decide el escenario al importarse. `list()` y `getById()` llaman a `getProfessionalSolicitudMockScenario()` en cada invocación, que lee `sessionStorage`. Así el selector cambia el comportamiento sin reiniciar Vite ni recargar la SPA.

- Clave: `al_toque_us4a_mock_scenario`.
- Valores: `'multi-page' | 'empty' | 'out-of-range' | 'network-error' | 'forbidden' | 'coverage' | 'expired-session' | 'detail-not-found'`.
- Fallback seguro: si `sessionStorage` no está disponible (modo privado, SSR de tests) o el valor es desconocido, se usa `'multi-page'`.
- `reset()` restaura los datos sembrados y elimina la clave de escenario para dejar un estado determinista en tests.

El mock implementa paginación real: valida `Number.isInteger(page) && page >= 0` y `Number.isInteger(size) && size >= 1 && size <= 50`; valores inválidos lanzan `ProfessionalSolicitudApiError` con `code: 'VALIDATION_ERROR'` y `statusCode: 400`. Calcula `totalElements`, `totalPages` con `Math.ceil(totalElements / size)` y `hasNext` con `page + 1 < totalPages`. Una `page >= totalPages` devuelve `content: []` conservando `totalElements`, que es exactamente el estado de “página fuera de rango” de FR-033. El escenario `out-of-range` es la excepción controlada: fuerza ese estado en toda página ≥ 1, sin contadores.

No se agrega latencia artificial: los estados de carga se prueban en hooks y componentes con promesas controladas. Un `setTimeout` en el mock haría la suite más lenta y propensa a intermitencias.

### Selector visible solo en desarrollo

`src/components/solicitudes/MockScenarioSelector.tsx` se renderiza únicamente cuando `import.meta.env.VITE_ENABLE_MOCK_API === 'true'`, tanto en el listado como en el detalle. Usa un `<select>` etiquetado (“Escenario de desarrollo”), escribe en `sessionStorage` y dispara un callback para que la página recargue. Con el mock apagado no se monta y no queda ningún control en la UI.

Opciones exactas: “Varias páginas”, “Vacío”, “Página fuera de rango”, “Error de red”, “403”, “409”, “Sesión vencida”, “Detalle no disponible”. “Página fuera de rango” es una opción adicional de desarrollo para verificar FR-033 sin depender de que el backend reduzca el total entre requests. Su comportamiento es determinista: la página 0 devuelve datos normales y toda página mayor o igual a 1 devuelve `content: []` con `totalElements: 25`, `totalPages: 2` y `hasNext: false`; “Ir a la primera página” solicita `page=0` y vuelve a mostrar datos. No usa contadores ni depende de cuántas veces se invoque el servicio, por lo que React.StrictMode (que duplica efectos en desarrollo) no altera el resultado. No es un estado de producto nuevo.

### Escenarios del mock

| Escenario | `list()` | `getById()` |
|---|---|---|
| `multi-page` | 25 solicitudes, `size` 20 → 2 páginas; `id` 1 con fotos, `id` 2 sin fotos, `id` 3 con una URL inválida | Detalle normal según `id` |
| `empty` | `content: []`, `totalElements: 0`, `totalPages: 0`, `hasNext: false` | Detalle normal (para no bloquear la navegación) |
| `out-of-range` | Página 0: datos normales; página ≥ 1: `content: []`, `totalElements: 25`, `totalPages: 2`, `hasNext: false` (determinista, sin contadores) | Detalle normal |
| `network-error` | `ProfessionalSolicitudApiError` `NETWORK_ERROR`, `isNetworkError: true` | Igual |
| `forbidden` | 403 con `message` de backend | 403 |
| `coverage` | 409 con `message` accionable de cobertura | 409 |
| `expired-session` | 401 `UNAUTHORIZED` con `message`; luego restablece el escenario a `multi-page` | 401 `UNAUTHORIZED` con `message`; mismo reset |
| `detail-not-found` | Datos normales | 404 `NOT_FOUND` para cualquier `id` |

`expired-session` es **de un solo uso**: el mock arma el error 401 y, antes de rechazarlo, escribe `'multi-page'` en `sessionStorage`. Así, después del cierre de sesión y la redirección al login, volver a entrar no expulsa otra vez al desarrollador. El reset es observable en un test: la invocación siguiente devuelve datos normales y `getProfessionalSolicitudMockScenario()` retorna `'multi-page'`. El mock no altera el escenario ante ningún otro error (red, 403, 409, 404).

Las fechas sembradas usan `T12:00:00Z` para que el día local no cambie según la zona horaria de la máquina (FR-031).

### Alternativas descartadas

- **MSW**: agrega dependencia y service worker; prohibido por el alcance.
- **Mock condicional por query param** (`?mock=empty`): ensucia la URL del producto y no se conserva al navegar al detalle.
- **Variable de entorno por escenario**: exige reiniciar Vite, incumple FR-029.
- **Mock que decide el escenario al importarse**: no reacciona al selector sin recargar.

---

## 3. Respuestas obsoletas en la paginación

### Decisión

Usar un contador monotónico de peticiones (`requestIdRef`) más un guard de montaje (`isMountedRef`), como en `useProfessionalSearch` (`src/hooks/useProfessionalSearch.ts`, líneas 39-118):

```ts
const requestId = ++requestIdRef.current;
try {
  const response = await professionalSolicitudService.list(page, PAGE_SIZE);
  if (!isMountedRef.current || requestIdRef.current !== requestId) {
    return;
  }
  // aplicar respuesta
} finally {
  if (isMountedRef.current && requestIdRef.current === requestId) {
    setIsLoading(false);
  }
}
```

Reglas asociadas:

- La página mostrada se toma de `response.page` (página confirmada por el backend), no del valor clickeado. Así el indicador “Página X de Y” nunca queda desfasado si el backend ajusta o rechaza la página.
- `page` se envía desde 0 y se muestra desde 1: `X = response.page + 1`.
- Al cambiar de página se limpia el error anterior y se muestra el skeleton solo si no hay datos de la página vigente.
- El estado de carga se apaga únicamente para la última petición; una respuesta vieja no puede dejar el spinner encendido ni apagarlo antes de tiempo.
- No se usa `AbortController`: la cancelación real no aporta a este caso (las respuestas se descartan igual) y agregaría manejo de `CanceledError` en el servicio y en los tests. Se documenta como alternativa si en el futuro la lista crece.

### Scroll y foco tras cambiar de página

Al confirmarse una página distinta de la anterior, un `useEffect` hace:

```ts
headingRef.current?.scrollIntoView?.({ block: 'start' });
headingRef.current?.focus({ preventScroll: true });
```

`scrollIntoView` se invoca con optional chaining porque jsdom no lo implementa; el `h1` del listado recibe `tabIndex={-1}` para poder enfocarse sin agregarlo al orden de tabulación. Esto cumple FR-011 y el escenario 4 de US-3 sin introducir una librería de scroll.

### Alternativas descartadas

- **Solo `isMountedRef`**: no evita que una respuesta vieja pise a la nueva.
- **Comparar `page` con el estado actual**: falla si el usuario vuelve a una página ya visitada mientras hay dos requests en vuelo con la misma página.
- **`AbortController`**: mayor superficie de error y sin beneficio medible para 20 tarjetas.

---

## 4. Cierre de sesión ante 401 sin bucles

### Decisión

El 401 se resuelve en los **hooks**, no en `apiClient` ni en los componentes:

1. El servicio traduce el 401 a `ProfessionalSolicitudApiError` con `code: 'UNAUTHORIZED'`.
2. `useProfessionalSolicitudes` y `useProfessionalSolicitudDetail` leen `logout` de `useAuth()` (`src/hooks/useAuth.ts`).
3. Ante `code === 'UNAUTHORIZED'`:
   - se marca `hasHandledUnauthorizedRef.current = true` (guard de una sola ejecución por montaje);
   - se llama `logout()` una única vez;
   - se limpian datos y error;
   - el estado queda en `'unauthorized'`, sin botón “Reintentar”.
4. No se llama a `navigate` desde el hook. `logout()` limpia la sesión (`src/context/AuthContext.tsx`, líneas 264-270) y el `ProtectedRoute` que envuelve la ruta renderiza `<Navigate to="/login" replace />`. El login existente no consulta el endpoint de solicitudes, por lo que no hay re-disparo ni bucle.

```ts
if (error instanceof ProfessionalSolicitudApiError && error.code === 'UNAUTHORIZED') {
  if (!hasHandledUnauthorizedRef.current) {
    hasHandledUnauthorizedRef.current = true;
    logout();
  }
  setStatus('unauthorized');
  return;
}
```

### Por qué no en `apiClient`

`apiClient` solo tiene interceptor de request (`src/services/apiClient.ts`). Agregar un interceptor global de 401 afectaría a todas las features y podría disparar cierres de sesión en flujos que hoy manejan el 401 de otra forma (por ejemplo, `useProfessionalSearch` pasa `logout` como callback al servicio). La constitución pide que el servicio encapsule HTTP y que el hook orqueste el ciclo de vida; el manejo por hook respeta esa separación y limita el cambio a esta historia.

### Garantías contra bucles

- `logout` es estable (`useCallback` sin dependencias), así que no re-dispara efectos por identidad.
- El guard `hasHandledUnauthorizedRef` evita múltiples `logout()` si hay dos requests en vuelo.
- No hay reintento automático ni render de “Reintentar” en estado 401.
- La redirección la hace una sola vez el `Navigate` de `ProtectedRoute`, que desmonta la página y con ella los hooks.
- El 401 del mock también trae `message`, para comprobar que la UI prioriza el cierre de sesión por sobre el mensaje genérico (FR-021/FR-034).
- El escenario `expired-session` es de un solo uso: al emitir el 401, el mock restablece el escenario a `multi-page` en `sessionStorage`. Volver a entrar tras el login no repite el cierre de sesión; un test verifica el reset y la llamada siguiente con datos normales (FR-035).

### Alternativas descartadas

- **Interceptor global en `apiClient`**: riesgo de regresión transversal y de doble logout con los hooks que ya reciben `logout`.
- **`window.location.href = '/login'`**: recarga completa, pierde el estado de React y puede repetir la request si el token viejo sigue en storage hasta que corre el efecto.
- **Mantener el error y ofrecer reintentar**: reintentaría con el mismo token inválido (prohibido por la spec).

---

## 5. Formato de distancia

### Decisión

`formatDistanceKm(value: number): string` en `src/utils/solicitudFormat.ts`:

```ts
export function formatDistanceKm(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return 'Distancia no disponible';
  }
  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}
```

- `2.4` → `2,4 km`
- `3` → `3,0 km`
- `0` → `0,0 km`
- `2.45` → `2,5 km` (redondeo de `toFixed`)

### Rationale

- La spec exige **siempre un decimal** y **coma manual** (FR-007). `Intl.NumberFormat` con `es-AR` también produciría coma, pero su resultado depende de la implementación ICU del entorno; `toFixed` + `replace` es determinista y trivial de testear.
- No se usa `toLocaleString` para evitar separadores de miles inesperados.
- El fallback cubre `NaN`, `Infinity` y valores negativos sin romper la tarjeta; el contrato define `distanceKm` como número, así que es una defensa, no un caso de negocio.

### Alternativas descartadas

- **`Intl.NumberFormat('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })`**: correcto pero dependiente de ICU y más difícil de razonar en tests.
- **Sufijo “aprox.”**: el prototipo lo muestra, pero el contrato no lo define y la spec lo excluye explícitamente.

---

## 6. Formato de fecha

### Decisión

`formatSolicitudDate(isoDate: string): string` en `src/utils/solicitudFormat.ts`:

```ts
export function formatSolicitudDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
```

- `2026-10-24T12:00:00Z` → `24/10/2026` en cualquier zona razonable.
- Fecha inválida, `''` o ausente → `Fecha no disponible`.

### Rationale

- FR-008 pide fecha absoluta local es-AR, nunca relativa. `Intl.DateTimeFormat` con `es-AR` y solo día/mes/año produce el formato pedido.
- Se usa la zona local del navegador a propósito (Assumption de la spec). Por eso los datos de mock y los tests usan `T12:00:00Z`: el mediodía UTC cae en el mismo día en las zonas de Argentina y en la mayoría de las zonas del mundo, así la aserción no depende de la máquina.
- No se fuerza `timeZone: 'UTC'` porque contradiría el requisito de “fecha local”.
- `MisSolicitudesPage` tiene su propio `formatDate` inline; **no se modifica** para evitar regresiones en la pantalla del cliente. La utilidad nueva es aditiva y queda disponible para futuras pantallas.

### Alternativas descartadas

- **Fechas relativas (“Hoy”, “Ayer”)**: prohibidas por FR-008 y por la tabla de diferencias.
- **`date-fns`/`dayjs`**: dependencia nueva, fuera de alcance.
- **`toLocaleDateString()` sin opciones**: el orden de los componentes puede variar; se prefieren opciones explícitas.

---

## 7. Validación del id de ruta

### Decisión

`parseSolicitudRouteId(raw: string | undefined): number | null` en `src/utils/solicitudFormat.ts`:

```ts
export function parseSolicitudRouteId(raw: string | undefined): number | null {
  if (raw === undefined || !/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
```

Rechaza `undefined`, `''`, `abc`, `1.5`, `-2`, `0`, `1e3`, ` 1` y valores fuera del rango seguro. Acepta `1`, `42` y `007` (se normaliza a 7). El detalle calcula el id una vez y llama al hook con `number | null`; el hook **no ejecuta la petición** cuando recibe `null` y deja el estado en `'not-found'`.

La página muestra “Solicitud no encontrada” con enlace “Volver al listado” sin llamar al backend (FR-019). Esto también cubre `/solicitudes/abc`, que sí matchea la ruta `:id`.

### Rationale

- Validar con regex antes de `Number` evita que `Number('')` dé `0` o que `Number('1e3')` dé `1000`.
- `Number.isSafeInteger` evita ids que pierdan precisión al serializarse.
- Centralizar la regla permite testearla sin montar la página.

### Alternativas descartadas

- **Validar en el router con `path="/solicitudes/:id(\\d+)"`**: React Router 7 no soporta patrones de path de React Router 6 de la misma forma; además un id inválido caería en `*` y mostraría “Página no encontrada” en vez del mensaje específico.
- **Validar dentro del servicio**: el servicio debe aceptar `number`; la ruta es responsabilidad de la página.

---

## 8. Foto con fallback ante imágenes rotas

### Decisión

Crear `src/components/solicitudes/SolicitudPhotoGallery.tsx` con dos piezas internas: la galería y una tarjeta de foto. Cada tarjeta:

1. Ordena una copia de `photos` por `displayOrder` ascendente (`[...photos].sort(...)`) sin mutar el array recibido.
2. Renderiza `<img src={photo.imageUrl} alt={`Foto ${index + 1} de la solicitud: ${title}`} loading="lazy" decoding="async" />`.
3. Mantiene `hasImageError` local y lo resetea en un `useEffect` cuando cambia `photo.imageUrl` (mismo patrón que `PortfolioPhotoCard`, `src/components/portfolio/PortfolioPhotoCard.tsx`, líneas 28-33).
4. Ante `onError`, reemplaza el `<img>` por:

```tsx
<div role="img" aria-label="No se pudo cargar la imagen" className="...">
  <ImageOff aria-hidden="true" />
  <span>No se pudo cargar la imagen.</span>
</div>
```

5. Si `photos.length === 0`, la galería muestra “Esta solicitud no incluye fotos.” y no renderiza grid vacío.

### Rationale

- Reemplazar el `<img>` (en vez de dejarlo con un overlay) evita el ícono de imagen rota del navegador y garantiza que el lector de pantalla no anuncie una imagen inexistente.
- El fallback es **por foto**: una URL rota no afecta a las demás (FR-017/SC-008).
- `role="img"` + `aria-label` da un reemplazo accesible sin depender del color ni de un ícono.
- El `useEffect` de reset es necesario si el listado reutiliza instancias al cambiar de página o si el detalle recarga el mismo id con otra URL.
- El `alt` incluye número y título, como pide la spec (“Foto {n} de la solicitud: {título}”).
- No se usa `onLoad`/estado de carga por imagen: el skeleton de página ya cubre la carga inicial y agregar placeholders por foto complica el layout sin requisito.

### Alternativas descartadas

- **Ocultar la foto rota**: deja un hueco y no comunica el problema.
- **Un único estado de error para toda la galería**: una foto rota marcaría todas.
- **`<object>`/`<picture>` con fallback**: más complejo y sin ventaja para URLs absolutas.

---

## 9. Reutilización de estado, badge y layout

### Decisión

- **Badge de estado**: reutilizar `SolicitudStatusBadge` (`src/components/solicitudes/SolicitudStatusBadge.tsx`), que ya mapea `OPEN` → “Abierta” e `IN_QUOTATION` → “En cotización” mediante `STATUS_LABELS` de `src/utils/solicitudStatus.ts`. El tipo profesional (`'OPEN' | 'IN_QUOTATION'`) es asignable a `ServiceRequestStatus`, así que no se duplica el mapa ni se muestran códigos crudos (FR-006).
- **Layout**: `DashboardLayout` con `variant="professional"` y `searchPlaceholder={null}`. La prop ya existe (`src/components/layout/DashboardLayout.tsx`, líneas 15-27) y oculta el buscador de oficios, que en esta historia no tiene comportamiento (tabla de diferencias). No se modifica el layout compartido.
- **Botones**: `Button` de `src/components/ui/Button.tsx` para “Reintentar”, “Ir a la primera página”, “Página anterior/siguiente” y “Volver al listado”. Enlaces de navegación con `Link` de React Router.
- **Tokens**: clases `brand-*` (`brand-ice`, `brand-line`, `brand-ink`, `brand-muted`, `brand-blue`, `brand-blue-dark`, `brand-soft`) y tipografías `font-heading` ya presentes en el proyecto. No se copian colores ni medidas en píxeles del prototipo (FR-023/FR-024).
- **Íconos**: `lucide-react` (`AlertCircle`, `ChevronLeft`, `ChevronRight`, `ImageOff`, `MapPin`, `CalendarDays`, `Briefcase`, `ArrowLeft`), ya instalado.

### Consecuencia

No se agregan componentes de UI genéricos nuevos ni se toca `DashboardLayout`, `Button`, `ProtectedRoute`, `AuthContext` o `LoginPage`. La historia es fundamentalmente aditiva.

---

## 10. Estrategia de tests

### Decisión

Tests colocados junto al código, con Vitest + Testing Library, siguiendo los archivos existentes (`useMisSolicitudes.test.ts`, `portfolioService.mock.test.ts`, `App.test.tsx`).

| Archivo | Cobertura mínima |
|---|---|
| `src/utils/solicitudFormat.test.ts` | Distancia (`2.4`, `3`, `0`, `NaN`), fecha válida/invalida y parseo de id (`abc`, `1.5`, `-2`, `0`, `1`) |
| `src/services/professionalSolicitudService.test.ts` | URLs, params `page`/`size`, mapeo de `message` del backend, 401/403/404/409/500/red, selección mock vs real con `vi.stubEnv` |
| `src/services/professionalSolicitudService.mock.test.ts` | Paginación real, página fuera de rango determinista (página 0 con datos, página ≥ 1 vacía), `totalPages`/`hasNext`, validación de `page`/`size`, cada escenario, 401 de un solo uso con reset a `multi-page`, `reset()` |
| `src/hooks/useProfessionalSolicitudes.test.ts` | Carga inicial, cambio de página, respuesta obsoleta (promesas resueltas fuera de orden), 401 con un solo `logout`, reintento |
| `src/hooks/useProfessionalSolicitudDetail.test.ts` | Carga, id `null` sin request, 404, 401, reintento |
| `src/components/solicitudes/ProfessionalSolicitudCard.test.tsx` | Campos visibles, badge legible, enlace “Ver detalle de {título}”, ausencia de contacto |
| `src/components/solicitudes/SolicitudPagination.test.tsx` | Deshabilitados en primera/última página, indicador y callbacks |
| `src/components/solicitudes/SolicitudListStates.test.tsx` | Skeleton con `aria-busy`, vacío de zona, página sin resultados, error con/sin reintento |
| `src/components/solicitudes/SolicitudPhotoGallery.test.tsx` | Orden por `displayOrder`, alt, vacío, una foto rota y todas rotas |
| `src/pages/ProfessionalSolicitudesPage.test.tsx` | Integración listado + estados + paginación + selector de mock |
| `src/pages/ProfessionalSolicitudDetailPage.test.tsx` | Detalle completo, id inválido sin request, 404, 401, “Volver al listado” |
| `src/pages/SolicitudesIndexPage.test.tsx` | CLIENT → `MisSolicitudesPage`, PROFESSIONAL → panel nuevo |
| `src/App.test.tsx` (actualizado) | `/solicitudes` por rol, `/solicitudes/nueva`, `/solicitudes/:id/editar`, `/solicitudes/:id` para cliente, sin sesión |

Reglas:

- Fechas de fixtures en `T12:00:00Z`.
- `sessionStorage.clear()` en `beforeEach` de los tests del mock y del selector.
- Nada de snapshots: aserciones por rol, texto y `aria-*`.
- Los tests que necesiten controlar el orden de respuestas usan `Promise` con `resolve` manual, no timers reales.
- No se modifica `src/test/setup.ts`: no hay object URLs en esta historia. `scrollIntoView` se invoca con optional chaining para no necesitar stub.

### Alternativas descartadas

- **Tests end-to-end con navegador**: no hay infraestructura E2E en el repo.
- **MSW**: dependencia nueva.
- **Un único test de página**: difícil de diagnosticar y no cubre los estados aislados.

---

## Resumen de decisiones

| Tema | Decisión |
|---|---|
| Ruta `/solicitudes` | Discriminador por rol dentro de una sola ruta; estáticas antes de `:id` |
| Detalle `/solicitudes/:id` | `ProtectedRoute allowedRoles={['PROFESSIONAL']}`; id validado en la página |
| Servicio | Interfaz + real sobre `apiClient` + mock en memoria seleccionado por `VITE_ENABLE_MOCK_API` |
| Escenarios | `sessionStorage` leído en cada llamada; selector solo con mock activo; `expired-session` se restablece a `multi-page` tras el 401 |
| Paginación | `requestIdRef` + `isMountedRef`; página confirmada por la respuesta |
| 401 | `logout()` una vez desde el hook; redirección por `ProtectedRoute`; sin reintento |
| Distancia | `toFixed(1)` + reemplazo manual de punto por coma |
| Fecha | `Intl.DateTimeFormat('es-AR')` día/mes/año; fallback “Fecha no disponible” |
| Foto | Estado de error por imagen y reemplazo `role="img"` accesible |
| Dependencias | Ninguna nueva; sin `any`; imports relativos |

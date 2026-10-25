# Tasks: Búsqueda y Filtrado de Profesionales por Oficio (US-10)

**Feature**: `10-busqueda-profesionales`  
**Branch**: `specs/10-busqueda-profesionales`  
**Input**: `specs/10-busqueda-profesionales/spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/api-and-ui-contracts.md` y `quickstart.md`  
**Target Output**: Sección autenticada `/buscar` (rol `CLIENT`) que permite seleccionar un oficio obligatorio, aplicar filtros de costo, matrícula, verificación (deshabilitada) y ordenamiento, explorar profesionales con paginación acumulativa (*append*), tolerar costo de visita nulo mostrando "A convenir" y navegar al perfil público en `/profesionales/:id`.

**Reglas de ejecución**:
- Cada fase corresponde a un commit atómico y deja `npm run typecheck` y `npm test` pasando en verde.
- Cada tarea incluye sus tests colocalizados.
- Sin dependencias nuevas en `package.json`.
- `[P]` solo se aplica a tareas que tocan archivos distintos y no dependen entre sí.
- Rutas relativas en las importaciones, consistentes con el código existente.
- Un error HTTP 401 en `searchService` dispara la limpieza de sesión llamando a `logout` del `AuthContext`.
- La ruta `/buscar` es accesible exclusivamente para usuarios con rol `CLIENT` activo.
- Filtro de cercanía y filtro de verificado están deshabilitados en esta historia de usuario.
- La paginación usa estrategia acumulativa (*append*), no reemplaza la lista al cargar más.
- Costo de visita (`visitCost`) nulo se muestra visualmente como "A convenir".

---

## Phase 1: Tipos y Servicio de Búsqueda

**Purpose**: Definir las interfaces TypeScript del contrato backend y la capa de servicio HTTP que invoca `GET /api/v1/professionals/search` ignorando parámetros vacíos o nulos y gestionando errores 401 para desautenticación.

**Checkpoint**: `ProfessionalSummaryItem`, `ProfessionalSearchFilters`, `PageResult`, `SearchSortBy` y `SearchSortOrder` tipados sin `any`. `searchProfessionals` testeado con mock de `apiClient` cubriendo serialización de query params y manejo de 401.

- [x] T001 [P] Crear tipos de datos para búsqueda en `src/types/search.ts` y tests de compatibilidad en `src/types/search.test.ts`.
  - **Detalle**: Definir `ProfessionalSummaryItem` (`id: string` UUID, `fullName: string`, `profileImageUrl: string | null`, `trades: { code: string, name: string }[]`, `specialties: string[]`, `averageRating: number`, `reviewsCount: number`, `visitCost: number | null`, `hasDocument: boolean`, `isVerified: boolean`), `SearchSortBy` (`'rating' | 'visitCost'`), `SearchSortOrder` (`'asc' | 'desc'`), `ProfessionalSearchFilters` / `ProfessionalSearchParams` (`tradeCode: string`, `minVisitCost?: number`, `maxVisitCost?: number`, `hasDocument?: boolean`, `isVerified?: boolean`, `sortBy?: SearchSortBy`, `sortOrder?: SearchSortOrder`, `page?: number`, `size?: number`), `PageResult<T>` / `ProfessionalSearchResponse` (`content: readonly T[]`, `page: number`, `size: number`, `totalElements: number`, `totalPages: number`, `isLast: boolean`, `hasNext: boolean`), `SearchFiltersDraft` y `SearchFilterErrors`. Sin `any`.
  - **Tests**: Verificar consistencia de interfaces, tipos discriminados y compatibilidad estructural de objetos válidos y parciales.

- [x] T002 Implementar servicio de búsqueda en `src/services/searchService.ts` y sus pruebas unitarias en `src/services/searchService.test.ts`.
  - **Detalle**: Exportar `searchService` con el método `searchProfessionals(filters, onUnauthorized?)`. Invocar `apiClient.get<ProfessionalSearchResponse>('/api/v1/professionals/search', { params })`. Construir el objeto `params` ignorando propiedades `undefined`, `null` o cadenas vacías (especialmente para `minVisitCost`, `maxVisitCost`, `hasDocument`, `isVerified`). Si la respuesta arroja error con status 401, ejecutar el callback `onUnauthorized` (o invocar `authService.clearSession()` / `logout`) y propagar un error tipado amigable.
  - **Tests**: Validar llamada a endpoint correcto con Axios mockeado; validar que no se envían parámetros nulos o indefinidos; validar que los filtros numéricos y booleanos se serializan fielmente; validar captura de error 401 y ejecución de limpieza de sesión; validar propagación de errores genéricos de red (500, network error).

**Commit sugerido Fase 1**: `feat(search): define search types and implement professional search service`  
**Archivos esperados**: `src/types/search.ts`, `src/types/search.test.ts`, `src/services/searchService.ts`, `src/services/searchService.test.ts`

---

## Phase 2: Hooks de Estado y Búsqueda

**Purpose**: Encapsular la lógica de validación de filtros en cliente, desacoplar el borrador del estado confirmado y orquestar las peticiones acumulativas (*append*) con reseteo de paginación.

**Checkpoint**: `useSearchFilters` valida rangos y previene envíos con `minVisitCost > maxVisitCost`; `useProfessionalSearch` pagina acumulativamente y refresca desde cero al cambiar filtros.

- [x] T003 [P] Implementar hook de filtros y validación cliente en `src/hooks/useSearchFilters.ts` y sus pruebas en `src/hooks/useSearchFilters.test.ts`.
  - **Detalle**: Manejar estado en borrador (`draftFilters`) y estado confirmado (`appliedFilters`). Soportar actualización de campos individuales `setField(field, value)`, cambio de oficio `setTradeCode(code)` que confirma inmediatamente, `applyFilters()` que ejecuta validación de cliente (verificar `minVisitCost >= 0`, `maxVisitCost >= 0`, `minVisitCost <= maxVisitCost` y que `tradeCode` no esté vacío) y setea `validationErrors` si falla o actualiza `appliedFilters` si pasa, y `resetFilters()` que restablece costos, switches y orden manteniendo el `tradeCode` actual.
  - **Tests**: Inicialización de valores por defecto; cambio de campos de texto y booleanos; validación de error cuando `minVisitCost > maxVisitCost`; validación de error con números negativos; aplicación exitosa que actualiza `appliedFilters`; reseteo que preserva el oficio seleccionado.

- [x] T004 Implementar hook de búsqueda y paginación acumulativa en `src/hooks/useProfessionalSearch.ts` y sus pruebas en `src/hooks/useProfessionalSearch.test.ts`.
  - **Detalle**: Recibir `appliedFilters: ProfessionalSearchFilters`. Manejar estados `professionals: ProfessionalSummaryItem[]`, `page: number`, `totalPages: number`, `totalElements: number`, `hasNext: boolean`, `isLoading: boolean`, `isLoadingMore: boolean` y `error: string | null`. Cuando `appliedFilters` cambie (o al llamar a buscar con nuevos filtros), reiniciar `page` a 0 y reemplazar `professionals` con el contenido recibido. Exponer `loadMore()` que solicita la siguiente página (`page + 1`), activando `isLoadingMore` y agregando los nuevos elementos al final de la lista existente (*append*: `prev => [...prev, ...next]`). Integrar llamada al `logout` del contexto `useAuth` si el servicio reporta un 401. Si `appliedFilters.tradeCode` está vacío, no disparar consulta de red y mantener lista vacía.
  - **Tests**: Búsqueda inicial exitosa reemplaza lista; cambio de oficio o filtros resetea `page` a 0 y reemplaza lista; ejecución de `loadMore()` acumula resultados manteniendo los previos; manejo de estados `isLoading` vs `isLoadingMore`; captura de errores de red y exposición de mensaje de error; ausencia de request si no hay `tradeCode`.

**Commit sugerido Fase 2**: `feat(search): add useSearchFilters and useProfessionalSearch hooks`  
**Archivos esperados**: `src/hooks/useSearchFilters.ts`, `src/hooks/useSearchFilters.test.ts`, `src/hooks/useProfessionalSearch.ts`, `src/hooks/useProfessionalSearch.test.ts`

---

## Phase 3: Componentes Base de Resultados

**Purpose**: Desarrollar la visualización atómica de resultados (tarjetas accesibles con tolerancias visuales y fallback para costos nulos) y la lista contenedora con skeletons, empty state y botón "Ver más".

**Checkpoint**: `ProfessionalSearchCard` navega a `/profesionales/:id`, muestra "A convenir" ante costo nulo y renderiza badges requeridos; `SearchResultsList` muestra feedback de carga y botón "Ver más" cuando `hasNext` es true.

- [x] T005 [P] Implementar tarjeta de profesional en `src/components/search/ProfessionalSearchCard.tsx` y sus pruebas en `src/components/search/ProfessionalSearchCard.test.tsx`.
  - **Detalle**: Mostrar avatar del profesional con fallback a iniciales si `profileImageUrl` es null; nombre completo en tipografía Poppins; lista de oficios y especialidades; estrellas de calificación y promedio numérico junto con la cantidad de opiniones entre paréntesis; costo estimado de visita formateado como moneda o la leyenda *"A convenir"* si `visitCost === null` o indefinido; badge de *"Matrícula / Documento"* si `hasDocument === true`; badge visual de *"Verificado"* (atenuado / deshabilitado con aclaración de "Próximamente" según alcance de esta US); contenedor interactivo o botón accesible que navegue mediante `useNavigate` o `Link` hacia `/profesionales/${id}`. Uso de tokens de color institucionales (azul `#035C97`, verde `#178052`).
  - **Tests**: Renderizado correcto con datos completos; fallback de iniciales ante imagen nula; visualización exacta de "A convenir" cuando `visitCost` es null; presencia de badge de documento cuando `hasDocument` es true y ausencia cuando es false; navegación correcta a `/profesionales/:id` al hacer clic.

- [x] T006 [P] Implementar contenedor de resultados en `src/components/search/SearchResultsList.tsx` y sus pruebas en `src/components/search/SearchResultsList.test.tsx`.
  - **Detalle**: Recibir `professionals: readonly ProfessionalSummaryItem[]`, `totalElements: number`, `isLoading: boolean`, `isLoadingMore: boolean`, `hasNext: boolean`, `hasSearched: boolean`, `selectedTradeName?: string`, `error: string | null`, `onLoadMore: () => void`, `onRetry: () => void`. Renderizar skeleton con `animate-pulse` cuando `isLoading` es true; renderizar mensaje de error con botón de reintento si `error` no es null; renderizar estado inicial amigable *"Seleccioná una categoría para ver profesionales disponibles"* cuando `hasSearched` es false; renderizar estado vacío *"No encontramos profesionales para este oficio o filtros seleccionados"* con sugerencia de ajustar filtros cuando `professionals.length === 0` y `hasSearched` es true; renderizar grilla o lista de `ProfessionalSearchCard` y contador total de resultados; al pie, renderizar botón *"Ver más profesionales"* (estilizado, con indicador de carga durante `isLoadingMore`) condicionado a `hasNext === true`.
  - **Tests**: Renderizado de skeleton durante carga inicial; renderizado de mensaje de error y acción reintentar; renderizado de estado vacío; renderizado de lista de tarjetas; visibilidad y click del botón "Ver más profesionales"; botón "Ver más" deshabilitado u oculto cuando `hasNext` es false.

**Commit sugerido Fase 3**: `feat(search): create ProfessionalSearchCard and SearchResultsList components`  
**Archivos esperados**: `src/components/search/ProfessionalSearchCard.tsx`, `src/components/search/ProfessionalSearchCard.test.tsx`, `src/components/search/SearchResultsList.tsx`, `src/components/search/SearchResultsList.test.tsx`

---

## Phase 4: Panel de Filtros

**Purpose**: Crear el formulario de filtros con integración al catálogo de oficios, campos de rango de costo validados, ordenamiento, controles deshabilitados informativos y botones de acción.

**Checkpoint**: El selector de oficio carga datos de `useTradesCatalog`; los campos de costo señalan errores de validación; los filtros de cercanía y verificado se muestran deshabilitados con textos aclaratorios; botones "Aplicar filtros" y "Limpiar filtros" operativos.

- [x] T007 Implementar panel de filtros en `src/components/search/SearchFiltersPanel.tsx` y sus pruebas en `src/components/search/SearchFiltersPanel.test.tsx`.
  - **Detalle**: Recibir props de filtros en borrador, errores, catálogo de oficios y callbacks de cambio. Incorporar:
    1. Selector desplegable de oficio/categoría alimentado por `useTradesCatalog` (`Trade[]: { code, name }`), que dispara la selección con `onSelectTrade(tradeCode)`.
    2. Inputs numéricos de *"Costo de visita mínimo"* y *"Costo de visita máximo"* con etiquetas claras y visualización de mensaje de error reactivo si el rango es inválido (`min > max` o valores negativos).
    3. Checkbox interactivo para *"Con matrícula / documentación"* (`hasDocument`).
    4. Checkbox de *"Perfil verificado"* (`isVerified`) **deshabilitado** (`disabled`, `opacity-50`, `cursor-not-allowed`) acompañado de la aclaración visible o tooltip: *"Próximamente"*.
    5. Control de *"Filtro de cercanía / distancia"* **deshabilitado** (`disabled`, `opacity-50`, `cursor-not-allowed`) acompañado del texto explicativo: *"Cercanía no disponible aún"*.
    6. Selector de ordenamiento: dropdown con opciones por Calificación (descendente/ascendente) y Costo de visita (menor a mayor / mayor a menor).
    7. Botón principal *"Aplicar filtros"* con verde institucional `#178052` (`bg-brand-green`) que invoca `onApplyFilters()`.
    8. Botón secundario *"Limpiar filtros"* que invoca `onResetFilters()`.
  - **Tests**: Renderizado de opciones de oficio cargadas desde el catálogo; cambio en inputs de costo; visualización de error de validación cuando el mínimo supera al máximo; verificación de que el checkbox de verificado y el control de cercanía están deshabilitados con sus leyendas aclaratorias ("Próximamente" y "Cercanía no disponible aún"); disparo de callbacks al pulsar "Aplicar filtros" y "Limpiar filtros".

**Commit sugerido Fase 4**: `feat(search): implement SearchFiltersPanel component with disabled filters`  
**Archivos esperados**: `src/components/search/SearchFiltersPanel.tsx`, `src/components/search/SearchFiltersPanel.test.tsx`

---

## Phase 5: Página Principal y Enrutamiento Protegido

**Purpose**: Orquestar la vista completa `SearchPage` con diseño responsivo (sidebar en desktop, acordeón/colapsable en mobile), registrar la ruta protegida `/buscar` exclusiva para rol `CLIENT` en `App.tsx` y verificar protección ante rol `PROFESSIONAL`.

**Checkpoint**: Ruta `/buscar` registrada y protegida; usuarios con rol `PROFESSIONAL` no pueden acceder; `SearchPage` orquesta búsqueda automática al cambiar oficio y manual para filtros; tests de integración cubiertos.

- [x] T008 [P] Implementar página de búsqueda en `src/pages/SearchPage.tsx` y sus pruebas en `src/pages/SearchPage.test.tsx`.
  - **Detalle**: Integrar `useTradesCatalog`, `useSearchFilters` y `useProfessionalSearch`. Diseñar layout adaptable: en pantallas desktop (`lg`), panel lateral de filtros (`SearchFiltersPanel`) y panel principal de resultados (`SearchResultsList`); en pantallas móviles (`< lg`), botón colapsable *"Filtros"* que expande/colapsa el panel de filtros sin tapar de forma permanente los resultados. Conectar el selector de oficio para que al elegir una opción se actualicen tanto el borrador como los filtros confirmados y se ejecute la búsqueda automáticamente. Conectar "Aplicar filtros" para validar y ejecutar la consulta con el resto de los filtros. Conectar "Limpiar filtros" para resetear criterios secundarios sin perder el oficio activo.
  - **Tests**: Renderizado inicial de la página; selección de un oficio dispara búsqueda automática y muestra resultados; apertura y cierre del acordeón de filtros en layout mobile; aplicación de filtros de costo y verificación que actualiza la lista; clic en "Ver más" para paginación append; manejo de estados de error de la página.

- [x] T009 Registrar la ruta `/buscar` en `src/App.tsx` y actualizar `src/App.test.tsx`.
  - **Detalle**: Importar `SearchPage`. Configurar la ruta protegida `<Route path="/buscar" element={<ProtectedRoute allowedRoles={['CLIENT']}><SearchPage /></ProtectedRoute>} />`. Asegurar que usuarios sin autenticar sean redirigidos a `/login`. Asegurar que un usuario autenticado con rol `PROFESSIONAL` reciba la pantalla de acceso denegado (*"No tenés permiso para ver esta página"*), requiriendo alternar a rol `CLIENT` si dispone de doble rol.
  - **Tests**: Navegar a `/buscar` con sesión de cliente activa renderiza la página de búsqueda; navegar sin sesión activa redirige a `/login`; navegar con sesión de rol `PROFESSIONAL` muestra acceso denegado; verificar que los tests preexistentes de rutas en `src/App.test.tsx` sigan pasando sin regresiones.

**Commit sugerido Fase 5**: `feat(search): add SearchPage and register protected /buscar route`  
**Archivos esperados**: `src/pages/SearchPage.tsx`, `src/pages/SearchPage.test.tsx`, `src/App.tsx`, `src/App.test.tsx`

---

## Phase 6: Verificación Final y Calidad

**Purpose**: Garantizar que el repositorio completo cumple con los estándares estrictos de la Constitución de AlToque, cero errores de tipado, cero advertencias de linter y suite de tests 100% en verde.

**Checkpoint**: `npm run typecheck`, `npm run lint`, `npm test` y `npm run build` finalizan con código 0.

- [ ] T010 Ejecutar la suite integral de verificación de calidad (`npm run typecheck`, `npm run lint`, `npm test` y `npm run build`).
  - **Detalle**: Comprobar que no hay errores de TypeScript estricto, que no se utilizó `any`, que las importaciones y estilos Tailwind son conformes a la guía de diseño, que no se agregaron dependencias adicionales al `package.json` y que la suite completa de pruebas unitarias y de integración finaliza exitosamente sin regresiones en otras secciones de la aplicación.
  - **Criterio de aceptación**: Los cuatro comandos (`typecheck`, `lint`, `test`, `build`) terminan con código 0.

**Commit sugerido Fase 6**: `chore(search): verify typecheck, lint, build, and test suite`  
**Archivos esperados**: Ningún archivo nuevo (solo reporte y confirmación de build).

---

## Dependencies & Execution Order

```mermaid
flowchart TD
    P1["Fase 1: Tipos y Servicio (T001, T002)"] --> P2["Fase 2: Hooks (T003, T004)"]
    P1 --> P3["Fase 3: Componentes Base (T005, T006)"]
    P2 --> P4["Fase 4: Panel de Filtros (T007)"]
    P3 --> P5["Fase 5: Página y Ruta (T008, T009)"]
    P4 --> P5
    P5 --> P6["Fase 6: Verificación Final (T010)"]
```

### Resumen de Tareas por Fase

| Fase | Descripción | Cantidad de Tareas | Tareas Paralelizables `[P]` |
| :--- | :--- | :---: | :---: |
| **Fase 1** | Tipos y servicio | 2 | T001 |
| **Fase 2** | Hooks de estado y búsqueda | 2 | T003 |
| **Fase 3** | Componentes base de resultados | 2 | T005, T006 |
| **Fase 4** | Panel de filtros | 1 | - |
| **Fase 5** | Página y ruta protegida | 2 | T008 |
| **Fase 6** | Verificación final | 1 | - |
| **TOTAL** | | **10 tareas** | **4 tareas `[P]`** |

---

## Notas Obligatorias y Consideraciones de Implementación

1. **Filtros deshabilitados en esta historia**:
   - El filtro de cercanía por distancia no tiene soporte en backend actualmente; se muestra visualmente deshabilitado con el texto aclaratorio: *"Cercanía no disponible aún"*.
   - El filtro de perfil verificado (`isVerified`) se muestra deshabilitado con la indicación: *"Próximamente"*.
2. **Estrategia de paginación (*append*)**:
   - Al pulsar *"Ver más profesionales"*, la nueva página se concatena al final del listado existente (`[...prev, ...next]`). La lista **no se reemplaza**, garantizando una experiencia de exploración continua para comparar profesionales.
   - El cambio de oficio o la aplicación de nuevos filtros confirmados resetea la página a `0` y reemplaza la lista.
3. **Costo de visita nulo**:
   - Cuando un profesional tiene `visitCost === null`, la tarjeta muestra expresamente la leyenda *"A convenir"* sin romper la estructura de precios.
4. **Manejo de HTTP 401**:
   - Si la búsqueda retorna un 401 (token expirado o inválido), `searchService` y el hook ejecutan el `logout` de `AuthContext` para limpiar la sesión y redirigir al flujo de login.
5. **Restricción de rol estricta en `/buscar`**:
   - La ruta `/buscar` está restringida a rol `CLIENT`. Un usuario con rol `PROFESSIONAL` activo recibe pantalla de acceso denegado; si cuenta con doble rol, debe conmutar a rol Cliente desde el menú de usuario.

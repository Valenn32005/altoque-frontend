# Technical Research: Búsqueda y Filtrado de Profesionales (US 10)

**Feature**: Búsqueda y Filtrado de Profesionales  
**Date**: 2026-10-24  
**Context**: Implementación frontend de la US 10 en React 19, react-router-dom 7, TypeScript 5, Tailwind CSS 3.4 y Vitest 5.

---

## 1. Estructura de Componentes (Mobile-First)

### Decisión
Separar la página en componentes modulares especializados:
- `SearchPage.tsx` (`src/pages/SearchPage.tsx`): Página contenedora que orquesta la carga de oficios, invoca el hook de búsqueda y distribuye el layout.
- `SearchFiltersPanel.tsx` (`src/components/search/SearchFiltersPanel.tsx`): Panel de filtros con selector de oficio, inputs de costo de visita mínimo/máximo, checkboxes de documentación y verificación, selector de ordenamiento y botones "Aplicar filtros" y "Limpiar filtros".
- `SearchResultsList.tsx` (`src/components/search/SearchResultsList.tsx`): Contenedor de la lista de resultados, estados vacíos, estados de error y botón "Ver más profesionales".
- `ProfessionalSearchCard.tsx` (`src/components/search/ProfessionalSearchCard.tsx`): Tarjeta individual de profesional con avatar, distintivos de verificación y documentación, especialidades, rating, costo de visita y link a `/profesionales/:id`.

**Estrategia Mobile vs Desktop**:
- En Desktop (`lg`): Layout de 2 columnas con sidebar fijo a la izquierda (`w-80`) para filtros y grilla de resultados a la derecha (`flex-1`).
- En Mobile (`< lg`): El panel de filtros se presenta como un acordeón colapsable o drawer con botón visible *"Filtros (N aplicados)"*. Esto previene que los filtros desplacen todo el contenido hacia abajo ocupando toda la pantalla inicial, permitiendo al usuario ver inmediatamente los resultados una vez seleccionado el oficio.

### Justificación
Un único componente monolítico acumularía más de 600 líneas de código, mezclaría responsabilidades de formulario/validación con la renderización de listas y dificultaría enormemente la adaptación responsiva. La separación modular permite testear unitariamente la validación de filtros de forma independiente a la renderización de tarjetas de resultados.

### Alternativas consideradas
- *Componente único monolitico*: Descartado por violar el principio de separación de componentes y complicar el mantenimiento y testing unitario.
- *Modal popup completo para filtros en mobile*: Agrega complejidad innecesaria de portal/backdrop cuando un acordeón colapsable integrado respeta la experiencia nativa de exploración en AlToque.

---

## 2. Gestión del Estado de los Filtros

### Decisión
Implementar un hook personalizado `useSearchFilters` (y `useProfessionalSearch` para la orquestación de red):
- `useSearchFilters`: Mantiene dos estados de filtros:
  1. `draftFilters`: Estado del formulario editable por el usuario mientras interactúa con los controles (costo mínimo/máximo, checks, ordenamiento).
  2. `appliedFilters`: Estado confirmado que realmente determina la consulta de red actual.
  3. `validationErrors`: Mensajes de error de validación en tiempo real (ej. "El costo mínimo no puede ser mayor al costo máximo", "Los valores no pueden ser negativos").
- `useProfessionalSearch`: Consume `appliedFilters`, maneja el ciclo de vida de peticiones (`isLoading`, `isLoadingMore`, `data`, `error`), la paginación incremental (`append`) y expone la función `loadMore()`.

### Justificación
Evita re-renderizar la lista de resultados y disparar consultas accidentales en cada pulsación de tecla en los inputs de costo. Centraliza la regla de negocio de validación en cliente (Principio III de la Constitución) asegurando que nunca se despachen parámetros inconsistentes a la API.

### Alternativas consideradas
- *useState local único dentro de SearchPage*: Genera acoplamiento excesivo en la página y prop-drilling hacia los componentes hijos.
- *URL SearchParams exclusivamente*: Requiere sincronización bidireccional asíncrona de router para estados intermedios no confirmados; se opta por estado local controlado en hook con sincronización opcional a query params para compartir enlaces.

---

## 3. Disparo de la Búsqueda (Oficio vs Resto de Filtros)

### Decisión
Implementación explícita de dos disparadores diferenciados:
1. **Cambio de Oficio (`tradeCode`)**:
   - Disparo **automático e inmediato**. Al seleccionar un nuevo oficio del dropdown o selector de categorías, se actualiza `draftFilters.tradeCode`, se copia a `appliedFilters.tradeCode`, se resetea la página a `0` y se ejecuta la búsqueda automáticamente.
2. **Resto de los Filtros (Costo, Verificación, Matrícula, Ordenamiento)**:
   - Disparo **manual mediante el botón "Aplicar filtros"**. El usuario ajusta los campos de rango y switches en `draftFilters`; al pulsar "Aplicar filtros", se ejecuta la validación cliente. Si es válida, se transfieren a `appliedFilters`, reiniciando la página a `0`.
   - Si se cambia el ordenamiento (`sortBy`, `sortOrder`), se puede permitir disparo inmediato o mediante el botón; para mayor consistencia se incluye dentro de los filtros o con trigger directo de selector refrescando `appliedFilters`.

### Justificación
El backend exige obligatoriamente un `tradeCode`. Forzar al usuario a seleccionar un oficio y luego tener que buscar un botón "Aplicar" para ver los primeros resultados genera fricción innecesaria. En cambio, para filtros numéricos de costo, disparar por cada carácter ingresado dispararía peticiones intermedias inválidas o incompletas.

---

## 4. Estrategia de Paginación: "Ver más" (Append)

### Decisión
Paginación incremental acumulativa (**Append**):
- La lista de resultados en el estado almacena `content: ProfessionalSummaryItem[]`.
- Cuando `page === 0` (búsqueda inicial o cambio de filtros), `content` se reemplaza completamente por los nuevos resultados.
- Cuando el usuario pulsa **"Ver más profesionales"** (acción `loadMore` con `page + 1`):
  - Se activa el indicador secundario `isLoadingMore`.
  - La respuesta de la página subsiguiente se concatena al final del arreglo: `setProfessionals(prev => [...prev, ...response.content])`.
  - Se actualizan los metadatos de paginación (`page`, `hasNext`, `totalElements`).
- El botón "Ver más" sólo es visible si `hasNext === true` y no está en estado de carga inicial.

### Justificación
La especificación define una experiencia de exploración continua para clientes que buscan comparar profesionales. Mantener los profesionales ya vistos en pantalla permite al cliente volver hacia arriba y comparar perfiles sin perder de vista los anteriores.

---

## 5. Servicio de Búsqueda y Manejo de Errores (401 y Validación)

### Decisión
- Ubicación: `src/services/searchService.ts`.
- Mapeo de Parámetros: Serializa únicamente los parámetros con valores definidos hacia query params usando `URLSearchParams` o Axios `params`:
  - `tradeCode` (string obligatorio).
  - `minVisitCost` / `maxVisitCost` (number parseado, solo si no es null/vacío).
  - `hasDocument` / `isVerified` (boolean, solo si está activo/true).
  - `sortBy` ('rating' | 'visitCost') y `sortOrder` ('asc' | 'desc').
  - `page` (number, default 0) y `size` (number, default 10).
- Manejo de HTTP 401:
  - Si el interceptor de red o el servicio detecta status 401, se captura el error de sesión no autorizada.
  - Se invoca la limpieza de sesión y se expone el estado de error de autenticación para que la vista o el contexto redirija a `/login`.
- Tipado estricto en `src/types/search.ts` garantizando paridad con el contrato de backend sin uso de `any`.

---

## 6. Impacto en Tests Existentes (`App.test.tsx`)

### Análisis y Decisión
- En `src/App.tsx`, se incorporará la ruta protegida `/buscar` (restringida a rol `CLIENT` mediante `ProtectedRoute`).
- Al revisar `src/App.test.tsx`:
  - Los tests existentes validan rutas como `/`, `/registro`, `/login`, `/clients/:clientId`, `/mi-perfil`, `/dashboard`, `/solicitudes`.
  - El test `'renderiza una página 404 para rutas desconocidas'` usa `/ruta-inexistente`, por lo que **no** se verá alterado al registrar `/buscar`.
  - La incorporación de `/buscar` es puramente aditiva en las rutas de la aplicación.
  - Para asegurar cobertura completa, se creará un test específico para la ruta `/buscar` en un archivo nuevo `src/pages/SearchPage.test.tsx` y pruebas de integración en `src/services/searchService.test.ts` y `src/hooks/useProfessionalSearch.test.ts`.

---

## 7. Filtros Deshabilitados: Cercanía y Verificación

### Decisión
- **Filtro de cercanía / distancia**: No está soportado actualmente en el backend (`GET /api/v1/professionals/search` no recibe latitud/longitud ni radio en km).
- **Tratamiento visual**:
  - Se muestran en el panel de filtros como controles visualmente atenuados (`opacity-50 cursor-not-allowed`, input `disabled={true}`).
  - Se añade un distintivo o texto aclaratorio secundario: *"Próximamente disponible"* o tooltip informativo *"Esta opción estará disponible próximamente en tu zona"*.
  - En caso de "Perfil verificado", el backend sí cuenta con el parámetro booleano `isVerified`; si se requiere dejarlo deshabilitado según la definición de negocio, se renderiza con disabled y texto explicativo; si está disponible, se deja habilitado. Se implementará configurable mediante prop o constante con el tooltip explicativo correspondiente.
- **Colores institucionales**:
  - Botón principal de búsqueda/filtros: Verde institucional `#178052` (`bg-brand-green` o clase equivalente).
  - Acentos, enlaces y badges de verificación: Azul `#035C97` (`text-brand-blue`, `bg-brand-blue`).

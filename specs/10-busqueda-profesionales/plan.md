# Implementation Plan: Búsqueda y Filtrado de Profesionales (US 10)

**Branch**: `specs/10-busqueda-profesionales` | **Date**: 2026-10-24 | **Spec**: [specs/10-busqueda-profesionales/spec.md](spec.md)

**Input**: Feature specification from `specs/10-busqueda-profesionales/spec.md`

## Summary

Implementación en el frontend de AlToque de la **Búsqueda y Filtrado de Profesionales por Oficio (US 10)**. Permite a los clientes autenticados buscar prestadores calificados seleccionando un oficio obligatorio y acotando los resultados mediante filtros de rango de costo de visita, posesión de documentación acreditada, verificación de identidad y ordenamiento configurable (por mejor puntuación o menor costo). La interfaz incorpora una paginación incremental con botón "Ver más profesionales" (estrategia *append*), diseño adaptable mobile-first con acordeón colapsable en pantallas chicas y sidebar en desktop, validación estricta de rangos en cliente y navegación fluida hacia el perfil público en `/profesionales/:id`.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022  
**Primary Dependencies**:
- React 19.x (`react`, `react-dom`)
- Tailwind CSS 3.4 (`tailwindcss`)
- React Router DOM 7 (`react-router-dom`)
- Axios (`axios` versión 1.x) - cliente HTTP con interceptor en `src/services/apiClient.ts`

**Build Tool / Bundler**: Vite (`vite`)  
**Package Manager**: npm  
**Testing**: Vitest 5 (`vitest`), React Testing Library (`@testing-library/react`), jsdom  
**Target Platform**: Navegadores Web Modernos (desktop y mobile responsive desde 320px)  
**Project Type**: Single Page Application (SPA / React)

**Performance & UX Goals**:
- Primer renderizado de resultados en menos de 2 segundos.
- Validación reactiva e instantánea (< 100ms) de rangos de costo sin disparar llamadas innecesarias al backend.
- Cero saltos bruscos de scroll (CLS = 0) durante la carga incremental con "Ver más".

**Constraints**:
- Cumplimiento de la Constitución del Frontend de AlToque:
  - Principio I: Desacoplamiento estricto (`UI -> Custom Hook -> Service -> apiClient`).
  - Principio II: Tipado estricto e inmutable en `src/types/search.ts` sin uso de `any`.
  - Principio III: Validación cliente de filtros (`minVisitCost <= maxVisitCost`, no negativos).
  - Principio VI: Respeto de colores institucionales (`#178052` para botón de acción, `#035C97` para elementos de acento/marca).

---

## Constitution Check

*GATE: Evaluado antes y después del diseño técnico.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :--- | :--- |
| **I. Component & Service Separation** | **PASÓ** | La UI se divide en `SearchPage`, `SearchFiltersPanel`, `SearchResultsList` y `ProfessionalSearchCard`. Toda comunicación de red se encapsula en `src/services/searchService.ts` a través de `useProfessionalSearch`. Cero llamadas HTTP directas desde componentes. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASÓ** | Interfaces TypeScript completas en `src/types/search.ts` (`ProfessionalSummaryItem`, `ProfessionalSearchResponse`, `ProfessionalSearchParams`) que coinciden fielmente con el contrato del backend. Cero uso de `any`. |
| **III. Client-Side Form & State Validation** | **PASÓ** | Validación en cliente de rango de precios (`minVisitCost <= maxVisitCost`, `min >= 0`) y obligatoriedad de `tradeCode` antes de realizar llamadas al backend. |
| **IV. Environment-Driven Configuration** | **PASÓ** | Se utiliza la instancia preconfigurada `apiClient` que consume `import.meta.env.VITE_API_BASE_URL`. Sin URLs hardcodeadas. |
| **V. Developer Experience & Local Readiness** | **PASÓ** | Suite de pruebas automatizadas con Vitest cubriendo servicios, hooks y vistas, ejecutable con `npm test`. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASÓ** | Uso estricto de tipografías (Poppins, Figtree), radios de borde, tokens de color `#178052` (verde institucional) y `#035C97` (azul marca). |

---

## Technical Decisions Summary

Las 7 decisiones técnicas críticas requeridas por la especificación fueron investigadas y formalizadas en [`research.md`](research.md):

1. **Estructura de Componentes**:
   - `SearchPage.tsx` actúa como página contenedora y layout.
   - En desktop (`lg`): Sidebar de filtros (`SearchFiltersPanel.tsx`) a la izquierda y lista de resultados (`SearchResultsList.tsx`) a la derecha.
   - En mobile (`< lg`): El panel de filtros se presenta como acordeón colapsable con botón indicador *"Filtros (N aplicados)"* para no ocultar los resultados iniciales tras seleccionar el oficio.
2. **Estado de los Filtros**:
   - Hook dedicado `useSearchFilters` que desacopla el estado en borrador (`draftFilters`) del estado aplicado (`appliedFilters`), gestionando la validación reactiva de errores.
3. **Disparo de la Búsqueda**:
   - Al seleccionar un **Oficio (`tradeCode`)**: Se dispara de forma **automática e inmediata**, reseteando la paginación a 0.
   - Para el **resto de filtros (costos, verificaciones, documentación)**: Se aplican mediante el botón **"Aplicar filtros"** tras pasar la validación en cliente.
4. **Estrategia de Paginación**:
   - Botón **"Ver más profesionales"** con acumulación (**Append**): concatena los nuevos resultados a la lista existente sin recargar toda la página (`[...prev, ...nextPage]`).
5. **Servicio de Búsqueda y Manejo de 401**:
   - Ubicado en `src/services/searchService.ts`.
   - Mapea parámetros al query string ignorando campos nulos/vacíos.
   - En caso de 401, captura el error y gatilla el flujo de desautenticación / redirección a login mediante el contexto de autenticación.
6. **Impacto en Tests Existentes (`App.test.tsx`)**:
   - La nueva ruta protegida `/buscar` es aditiva y no colisiona con las rutas existentes ni con el test de 404 (`/ruta-inexistente`). Ningún test preexistente se rompe.
7. **Filtros Deshabilitados (Cercanía y Perfil Verificado)**:
   - Filtro de cercanía / distancia: renderizado deshabilitado (`disabled`, `opacity-50`, `cursor-not-allowed`) con texto explicativo secundario *"Próximamente disponible en tu zona"*.
   - Botón principal de acción con color verde `#178052` y acentos en azul `#035C97`.

---

## Phase 1: Architecture & Design Artifacts

Los artefactos de diseño y contratos complementarios se encuentran listos:
1. **Research & Decisiones**: [`research.md`](research.md)
2. **Modelo de Datos y Tipos**: [`data-model.md`](data-model.md)
3. **Contratos de API y Componentes**: [`contracts/api-and-ui-contracts.md`](contracts/api-and-ui-contracts.md)
4. **Guía de Validación Rápida**: [`quickstart.md`](quickstart.md)

---

## Phase 2: Implementation Breakdown & Work Packages

### WP1: Tipos y Servicio de Búsqueda (`src/types/search.ts` y `src/services/searchService.ts`)
- Definir interfaces de contrato: `ProfessionalSummaryItem`, `ProfessionalSearchResponse`, `ProfessionalSearchParams`, `SearchFiltersDraft` y `SearchFilterErrors`.
- Crear `searchService.ts` con método `searchProfessionals(params)` que use `apiClient.get('/api/v1/professionals/search', { params })`.
- Añadir suite de tests unitarios: `src/services/searchService.test.ts`.

### WP2: Hooks de Estado y Búsqueda (`src/hooks/useSearchFilters.ts` y `src/hooks/useProfessionalSearch.ts`)
- Implementar `useSearchFilters` para sincronizar borrador, validaciones de costo y aplicación confirmada de filtros.
- Implementar `useProfessionalSearch` para orquestar la paginación append, estados de carga (`isLoading`, `isLoadingMore`), errores de red y ejecución de consultas.
- Añadir tests unitarios: `src/hooks/useProfessionalSearch.test.ts` y `src/hooks/useSearchFilters.test.ts`.

### WP3: Componentes de UI de Búsqueda (`src/components/search/`)
- `ProfessionalSearchCard.tsx`: Renderizado accesible de cada profesional con avatar, rating, cantidad de opiniones, distintivos de verificación/documentación y costo de visita (con fallback si es null).
- `SearchFiltersPanel.tsx`: Formulario con selector de oficios (alimentado por `useTradesCatalog`), inputs de costo, checkboxes con badges explicativos y botones de acción.
- `SearchResultsList.tsx`: Renderizado del listado de tarjetas, estados de carga (skeletons), estados vacíos y botón "Ver más".

### WP4: Página Principal y Enrutamiento (`src/pages/SearchPage.tsx` y `src/App.tsx`)
- Crear `SearchPage.tsx` integrando el layout responsivo (sidebar en desktop y acordeón en mobile).
- Registrar la ruta `/buscar` protegida para rol `CLIENT` en `src/App.tsx`.
- Añadir tests de página y navegación: `src/pages/SearchPage.test.tsx`.
- Ejecutar la suite completa de pruebas del proyecto (`npm test`) y linter (`npm run lint`).

# Implementation Plan: Panel de solicitudes para el profesional (US-4A)

**Branch**: `feature/us-4A-ver-solicitudes` | **Date**: 2026-10-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/04A-panel-solicitudes-profesional/spec.md` y decisiones técnicas del código existente.

> La rama real de trabajo es `feature/us-4A-ver-solicitudes`. El script `setup-plan.sh` reporta `04A-panel-solicitudes-profesional` porque usa el nombre de la carpeta de la feature; no se crea ni se cambia de rama.

## Summary

Implementar el **panel de solicitudes del profesional** en la SPA de AlToque:

- Listado en `/solicitudes` con tarjetas, total, paginación y estados de carga, vacío de zona, página fuera de rango, error y éxito.
- Detalle en `/solicitudes/:id` (id numérico positivo) con descripción completa, oficio, zona, disponibilidad, estado, distancia, fecha, galería tolerante y vuelta al listado.
- Resolución de `/solicitudes` por rol: `CLIENT` conserva “Mis solicitudes”; `PROFESSIONAL` recibe el panel nuevo; sin sesión se redirige al login existente.
- Sin contacto del cliente, coordenadas, `clientId`, precio, urgencia, mapa ni cotización.

La solución se integra al stack actual (**React 19, TypeScript estricto, Vite, Tailwind 3, Axios, React Router 7, Lucide React, Vitest + Testing Library**) sin dependencias nuevas. Se implementan:

- `professionalSolicitudService` real sobre `apiClient`.
- `professionalSolicitudService.mock` en memoria, seleccionado con `VITE_ENABLE_MOCK_API === 'true'`, con escenarios cambiables por `sessionStorage`.

Se reutilizan `ProtectedRoute`, `AuthContext`, `LoginPage`, `DashboardLayout` (`variant="professional"`, `searchPlaceholder={null}`), `Button`, `SolicitudStatusBadge` y los tokens `brand-*`. No se modifica el layout compartido, el login ni la experiencia del cliente.

## Technical Context

**Language/Version**: TypeScript 5.x en modo estricto; React 19.3; React Router DOM 7.18.

**Primary Dependencies**: Axios 1.20 (`apiClient` existente), Lucide React 1.60, Tailwind CSS 3.4. Sin dependencias nuevas.

**Storage**: `localStorage` para la sesión existente (`al_toque_session` + token legado); `sessionStorage` solo para el escenario del mock (`al_toque_us4a_mock_scenario`). No hay base de datos ni estado global nuevo.

**Testing**: Vitest 5 + Testing Library 16 + jsdom 29, tests colocados junto al código (`*.test.ts` / `*.test.tsx`). No hay E2E ni MSW.

**Target Platform**: SPA web responsive (mobile-first), navegadores modernos; layout de dashboard con scroll interno.

**Project Type**: Aplicación frontend única (`src/`), sin backend en este repositorio.

**Performance Goals**: 20 tarjetas por página (tamaño fijo), render sin virtualización, skeleton inmediato y sin bloqueo del layout. `apiClient` ya define timeout de 10 s.

**Constraints**:
- Sin dependencias nuevas, sin `any`, imports relativos.
- Una request por cambio de página; las respuestas obsoletas se descartan.
- El orden de las solicitudes es el del backend; prohibido ordenar en cliente.
- El detalle nunca renderiza `clientId` ni datos de contacto.
- La UI no modifica `DashboardLayout`, `ProtectedRoute`, `AuthContext`, `LoginPage`, `Button` ni la pantalla del cliente.
- Tests de fechas con fixtures a las `12:00:00Z`.

**Scale/Scope**: 2 pantallas nuevas, 1 componente discriminador de ruta, 2 hooks, 1 servicio + 1 mock, ~9 componentes de UI, 1 utilidad de formato. Mock con 25 solicitudes (2 páginas) y 8 escenarios.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación | Evidencia |
|---|---|---|
| **I. Component & Service Separation** (NON-NEGOTIABLE) | **PASS** | `Página → hook → professionalSolicitudService → apiClient`. Ningún componente llama `axios`/`fetch`; el mock implementa la misma interfaz. |
| **II. Strict Type Safety & Backend DTO Parity** (NON-NEGOTIABLE) | **PASS** | Tipos en `src/types/professionalSolicitud.ts`, exactamente los campos del contrato, `readonly`, sin `any`. Errores con `unknown` + `instanceof`/type guards. |
| **III. Client-Side Form & State Validation** (NON-NEGOTIABLE) | **PASS** | Id de ruta validado antes de cualquier request (`/^\d+$/`, entero seguro, `> 0`). `page` y `size` validados en el mock. No hay formularios nuevos. |
| **IV. Environment-Driven Configuration** | **PASS** | `VITE_ENABLE_MOCK_API` y `VITE_API_BASE_URL` ya existen en `.env.example` y `vite-env.d.ts`. No se hardcodean URLs; solo paths de API relativos. |
| **V. Developer Experience & Local Readiness** | **PASS** | `npm run dev` funciona sin backend con el mock. `quickstart.md` documenta sesión de prueba, escenarios, comandos y troubleshooting. |
| **VI. Visual Fidelity & UI Reference Compliance** (NON-NEGOTIABLE) | **PASS** | Se reutilizan tokens `brand-*`, tipografías `font-heading`, `Button`, `DashboardLayout` profesional e íconos Lucide. Los prototipos se adaptan; no se copian colores ni medidas en píxeles. Las diferencias sin respaldo contractual están inventariadas en la spec. |

**Resultado pre-diseño**: PASS, sin violaciones.
**Resultado post-diseño (Phase 1)**: PASS. Los artefactos no introducen capas nuevas, dependencias, estado global ni estilos ad-hoc. `Complexity Tracking` queda vacío.

## Project Structure

### Documentation (this feature)

```text
specs/04A-panel-solicitudes-profesional/
├── plan.md                  # Este archivo
├── research.md              # Decisiones técnicas (Phase 0)
├── data-model.md            # Entidades, estados y reglas (Phase 1)
├── quickstart.md            # Validación manual y comandos (Phase 1)
├── contracts/
│   └── ui-contracts.md      # Tipos TS de dominio, servicio, mock, hooks y componentes
├── checklists/
│   └── requirements.md
├── spec.md
└── tasks.md                 # Generado por /speckit.tasks
```

### Source Code (repository root)

```text
src/
├── App.tsx                                                   # MODIFICADO: rutas
├── constants/
│   └── routes.ts                                             # MODIFICADO: paths del panel
├── types/
│   ├── professionalSolicitud.ts                              # NUEVO: DTOs, página, error
│   └── professionalSolicitud.test.ts                         # NUEVO (opcional, tipos/errores)
├── utils/
│   ├── solicitudFormat.ts                                    # NUEVO: distancia, fecha, id, fallbacks
│   ├── solicitudFormat.test.ts                               # NUEVO
│   ├── professionalSolicitudMockScenario.ts                  # NUEVO: tipo + sessionStorage seguro
│   └── professionalSolicitudMockScenario.test.ts             # NUEVO
├── services/
│   ├── professionalSolicitudService.ts                       # NUEVO: interfaz + real + selector
│   ├── professionalSolicitudService.test.ts                  # NUEVO
│   ├── professionalSolicitudService.mock.ts                  # NUEVO: seed + escenarios + reset
│   └── professionalSolicitudService.mock.test.ts             # NUEVO
├── hooks/
│   ├── useProfessionalSolicitudes.ts                         # NUEVO: listado, paginación, 401
│   ├── useProfessionalSolicitudes.test.ts                    # NUEVO
│   ├── useProfessionalSolicitudDetail.ts                     # NUEVO: detalle, 401
│   └── useProfessionalSolicitudDetail.test.ts                # NUEVO
├── components/
│   ├── solicitudes/
│   │   ├── ProfessionalSolicitudCard.tsx                     # NUEVO
│   │   ├── ProfessionalSolicitudCard.test.tsx                # NUEVO
│   │   ├── SolicitudPagination.tsx                           # NUEVO
│   │   ├── SolicitudPagination.test.tsx                      # NUEVO
│   │   ├── SolicitudListSkeleton.tsx                         # NUEVO
│   │   ├── SolicitudListSkeleton.test.tsx                    # NUEVO
│   │   ├── SolicitudZoneEmptyState.tsx                       # NUEVO
│   │   ├── SolicitudZoneEmptyState.test.tsx                  # NUEVO
│   │   ├── SolicitudOutOfRangeState.tsx                      # NUEVO
│   │   ├── SolicitudOutOfRangeState.test.tsx                 # NUEVO
│   │   ├── SolicitudListErrorState.tsx                       # NUEVO
│   │   ├── SolicitudListErrorState.test.tsx                  # NUEVO
│   │   ├── SolicitudPhotoGallery.tsx                         # NUEVO
│   │   ├── SolicitudPhotoGallery.test.tsx                    # NUEVO
│   │   ├── SolicitudDetailSkeleton.tsx                       # NUEVO
│   │   ├── SolicitudDetailSkeleton.test.tsx                  # NUEVO
│   │   ├── MockScenarioSelector.tsx                          # NUEVO (solo dev)
│   │   ├── MockScenarioSelector.test.tsx                     # NUEVO
│   │   ├── SolicitudStatusBadge.tsx                          # REUTILIZADO (sin cambios)
│   │   └── CancelSolicitudDialog.tsx                         # REUTILIZADO por el cliente
│   ├── layout/DashboardLayout.tsx                            # SIN CAMBIOS
│   ├── routing/ProtectedRoute.tsx                            # SIN CAMBIOS
│   └── ui/Button.tsx                                         # SIN CAMBIOS
├── pages/
│   ├── SolicitudesIndexPage.tsx                              # NUEVO: discriminador por rol
│   ├── SolicitudesIndexPage.test.tsx                         # NUEVO
│   ├── ProfessionalSolicitudesPage.tsx                       # NUEVO: listado
│   ├── ProfessionalSolicitudesPage.test.tsx                  # NUEVO
│   ├── ProfessionalSolicitudDetailPage.tsx                   # NUEVO: detalle
│   ├── ProfessionalSolicitudDetailPage.test.tsx              # NUEVO
│   ├── MisSolicitudesPage.tsx                                # SIN CAMBIOS
│   ├── NewSolicitudPage.tsx                                  # SIN CAMBIOS
│   └── EditSolicitudPage.tsx                                 # SIN CAMBIOS
├── context/AuthContext.tsx                                   # SIN CAMBIOS
└── App.test.tsx                                              # ACTUALIZADO: rutas por rol
```

**Structure Decision**: se mantiene la estructura single-project existente. La feature es aditiva: tipos en `src/types`, servicio + mock en `src/services`, hooks en `src/hooks`, componentes en `src/components/solicitudes` y páginas en `src/pages`. Solo `src/App.tsx`, `src/constants/routes.ts` y `src/App.test.tsx` se modifican; el resto de los archivos existentes queda intacto.

## Design Decisions

Las decisiones completas, alternativas y fundamentos están en [research.md](./research.md). Resumen operativo:

### 1. Ruta `/solicitudes` por rol

- Una sola ruta `/solicitudes` con `ProtectedRoute allowedRoles={['CLIENT', 'PROFESSIONAL']}` y `SolicitudesIndexPage`, que renderiza `MisSolicitudesPage` para `CLIENT` y `ProfessionalSolicitudesPage` para `PROFESSIONAL`.
- `/solicitudes/:id` con `ProtectedRoute allowedRoles={['PROFESSIONAL']}`.
- Orden de declaración: `nueva`, `:id/editar`, índice, `:id`.
- Sin sesión: `ProtectedRoute` redirige a `/login` con `replace`. Cliente en `:id`: pantalla de acceso denegado existente.
- `AppLayout` ya trata `/solicitudes*` como dashboard: no se toca.

### 2. Servicio y mock

- `IProfessionalSolicitudService` con `list(page, size)` y `getById(id)`.
- Implementación real sobre `apiClient` con paths relativos y mapeo de `message` del backend.
- Mock en memoria con paginación real, validación de `page`/`size`, `reset()` y 8 escenarios.
- Selección por `import.meta.env.VITE_ENABLE_MOCK_API === 'true'` en evaluación de módulo, igual que `portfolioService`.
- El escenario se lee de `sessionStorage` en **cada llamada**, para que el selector funcione sin reiniciar Vite.
- `out-of-range` es determinista y no usa contadores: página 0 con datos y toda página ≥ 1 con `content: []`, `totalElements: 25`, `totalPages: 2` y `hasNext: false`; así `React.StrictMode` (efectos duplicados en desarrollo) no altera el resultado y “Ir a la primera página” recupera los datos con `page=0`.
- `expired-session` es de un solo uso: antes de rechazar el 401, el mock escribe `multi-page` en `sessionStorage` (en `list` y en `getById`), para no bloquear al desarrollador tras el cierre de sesión.
- Selector `MockScenarioSelector` visible solo con el mock activo; escribe la clave y dispara `refetch`.

### 3. Paginación y respuestas obsoletas

- `requestIdRef` monotónico + `isMountedRef`; solo la última request aplica estado.
- La página mostrada se toma de `response.page` (confirmada por el backend), no del click.
- `goToPage` valida rango; `goToFirstPage` fuerza `page=0` para el CTA de página fuera de rango.
- Scroll al inicio y foco en el `h1` (`tabIndex={-1}`) al confirmar una página nueva; `scrollIntoView?.()` por jsdom.

### 4. 401 sin bucles

- El servicio traduce 401 a `ProfessionalSolicitudApiError` con `code: 'UNAUTHORIZED'`.
- Los hooks llaman `logout()` una vez con guard `hasHandledUnauthorizedRef` y dejan el estado en `unauthorized`.
- La redirección la hace `ProtectedRoute` (`<Navigate to="/login" replace />`), no el hook.
- Sin “Reintentar” ni reintento automático ante 401.
- No se agrega interceptor global en `apiClient`.
- El escenario `expired-session` del mock se restablece a `multi-page` al emitir el 401, de modo que volver a iniciar sesión no repite el cierre; un test del mock lo verifica.

### 5. Formato de distancia y fecha

- `formatDistanceKm`: `toFixed(1)` + reemplazo manual `.` → `,` + ` km`; fallback “Distancia no disponible”.
- `formatSolicitudDate`: `Intl.DateTimeFormat('es-AR')` día/mes/año; fallback “Fecha no disponible”; nunca fechas relativas.
- `parseSolicitudRouteId`: regex + entero seguro + positivo; `null` sin request.

### 6. Galería tolerante

- Orden por `displayOrder` sobre una copia.
- `photos: []` → “Esta solicitud no incluye fotos.”
- Error por imagen: se reemplaza el `<img>` por un bloque `role="img"` con “No se pudo cargar la imagen.”; las demás fotos siguen visibles.
- `alt` “Foto {n} de la solicitud: {título}”; reset del error al cambiar `imageUrl`.

### 7. Estado y accesibilidad

- Listado: `loading | success | error | unauthorized`, con sub-estados de vacío de zona, fuera de rango y datos.
- Detalle: `idle | loading | success | not-found | error | unauthorized`.
- Un `h1` por pantalla, `aria-busy` en skeletons, `role="alert"` en errores, foco visible, badges con texto además de color.
- Responsive mobile-first sin scroll horizontal.

### 8. Reutilización

- `DashboardLayout` con `variant="professional"` y `searchPlaceholder={null}` (ya soportado).
- `Button` para acciones, `SolicitudStatusBadge` + `STATUS_LABELS` para estados.
- `ProtectedRoute`, `AuthContext`, `LoginPage` sin cambios.
- Tokens `brand-*` y `font-heading`; íconos Lucide ya instalados.

## Implementation Sequence

Orden sugerido de implementación (detalle atómico en [tasks.md](./tasks.md)):

1. **WP1 — Tipos y utilidades**: `professionalSolicitud.ts`, `solicitudFormat.ts`, `professionalSolicitudMockScenario.ts` y sus tests.
2. **WP2 — Servicio real**: interfaz, paths, mapeo de errores, selección mock/real y tests con `vi.stubEnv`.
3. **WP3 — Mock**: seed de 25 solicitudes, paginación, escenarios (`out-of-range` determinista y `expired-session` de un solo uso con reset), `reset()` y tests.
4. **WP4 — Hooks**: listado (paginación, stale, 401) y detalle (id nulo, 404, 401); tests con promesas controladas.
5. **WP5 — Componentes**: tarjeta, paginación, skeletons, vacíos, error, galería y selector; tests por componente.
6. **WP6 — Páginas y rutas**: `SolicitudesIndexPage`, listado, detalle, `App.tsx` y `routes.ts`.
7. **WP7 — Integración y regresión**: tests de páginas, `App.test.tsx`, `npm test`, `typecheck`, `lint`, `build`.

Dependencias: WP1 → WP2/WP3 → WP4 → WP5/WP6 → WP7. WP2 y WP3 pueden avanzar en paralelo una vez fijada la interfaz.

## Risks & Mitigations

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La nueva ruta `/solicitudes/:id` captura `nueva` o `editar` | Rompe flujos del cliente | Declarar estáticas antes; tests de `App` para las tres rutas |
| El discriminador por rol rompe “Mis solicitudes” | Regresión visible para clientes | `SolicitudesIndexPage` solo elige componente; test CLIENT/PROFESSIONAL; no se toca `MisSolicitudesPage` |
| 401 repetido o bucle de redirección | Sesión inutilizable | Guard de una ejecución, `logout()` estable, redirección por `ProtectedRoute`, tests de 401 en listado y detalle |
| Respuestas fuera de orden al paginar | Datos de página equivocada | `requestIdRef` + `isMountedRef`; test con promesas resueltas al revés |
| El mock diverge del contrato | Demo engañosa | Misma interfaz, mismos tipos y errores; tests de paginación, escenarios y `message` |
| El selector de mock queda visible en producción | UI fuera de alcance | Render condicionado a `VITE_ENABLE_MOCK_API === 'true'`; test con env apagado |
| Fotos rotas o ausentes | Layout roto | Fallback por imagen + estado vacío; tests de 0, 1 y todas rotas |
| Tests de fecha dependen de la zona horaria | Suite intermitente | Fixtures a las `12:00:00Z`; sin fechas relativas |
| `scrollIntoView` no existe en jsdom | Tests fallan | Llamada con optional chaining |
| Scope creep (cotizar, mapa, cobertura, filtros) | Aumento de alcance | Lista de “Out of Scope” y tabla de diferencias de la spec; el 409 solo muestra mensaje accionable |
| Duplicar estilos o componentes del cliente | Deuda visual | Reutilizar `Button`, `SolicitudStatusBadge`, tokens y layout; no copiar píxeles del prototipo |

## Out of Scope

- Cotizar, enviar presupuestos o cualquier flujo posterior a la decisión del profesional.
- Filtros, búsqueda, ordenamiento configurable, mapa, chat y notificaciones.
- Mostrar nombre, foto, teléfono, correo, dirección exacta, coordenadas o `clientId` del cliente.
- Precio, urgencia y cualquier dato ausente del contrato.
- Pantalla o endpoint de configuración de cobertura y radio.
- Modificar `/solicitudes`, `/solicitudes/nueva` o `/solicitudes/:id/editar` del cliente.
- Rediseñar el login, el layout profesional, el sistema de diseño o los tokens.
- Cambios en el backend, nuevas dependencias, estado global nuevo o librerías de paginación/fechas.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Sin violaciones. No se requiere justificación adicional.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Verification

Criterios de cierre (detalle en [quickstart.md](./quickstart.md)):

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

- Suite de Vitest completa en verde, incluidos los tests nuevos y `src/App.test.tsx`.
- `tsc --noEmit` y `vite build` sin errores.
- Sin `any`, sin `axios`/`fetch` en componentes, sin dependencias nuevas.
- `/solicitudes/nueva` y `/solicitudes/:id/editar` conservan su comportamiento.
- Los 8 escenarios del mock son seleccionables sin reiniciar la aplicación; “Página fuera de rango” es determinista y “Sesión vencida” vuelve solo a “Varias páginas”.
- El 401 cierra sesión y redirige una sola vez, sin bucle, y el test del mock comprueba el reset del escenario y la llamada siguiente con datos.

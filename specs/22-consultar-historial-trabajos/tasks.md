---

description: "Task list for US 22 — Consultar historial de trabajos y liquidaciones"
---

# Tasks: US 22 — Consultar Historial de Trabajos y Liquidaciones

**Input**: Design documents from `specs/22-consultar-historial-trabajos/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`).

**Prerequisites**: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/work-history-api.md`, `contracts/ui-contracts.md`.

**Tests**: Tests are colocated alongside components, hooks, and services matching the AlToque constitution and conventions.

**Organization**: Tasks are grouped by phase and user story to enable independent implementation and testing.

## Format: `- [ ] [ID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to user stories from `spec.md` ([US1], [US2], [US3], [US4])

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Route declarations and core TypeScript DTO interfaces.

- [x] T001 Define route constants `PROFESSIONAL_WORK_HISTORY_PATH = '/mis-trabajos'` and `professionalWorkSettlementPath(serviceRequestId: number)` helper in `src/constants/routes.ts`
- [x] T002 [P] Create DTOs and type definitions (`WorkHistoryStatus`, `ProfessionalWorkHistoryItemDTO`, `PagedProfessionalWorkHistoryDTO`, `WorkSettlementSummaryDTO`, `WorkFinancialSummaryDTO`, `DatePeriodFilter`, `WorkHistoryQueryParams`) in `src/types/workHistory.ts` quoting field constraints verbatim from backend contracts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core API service, mock service, layout routing, and sidebar navigation required by all user stories.

**⚠️ CRITICAL**: Must be complete before user story UI implementation begins.

- [x] T003 [P] Implement `workHistoryService.ts` in `src/services/workHistoryService.ts` providing `getWorkHistory` and `getFinancialSummary` via `apiClient` with `WorkHistoryApiError` handling
- [x] T004 [P] Implement in-memory mock service `workHistoryService.mock.ts` in `src/services/workHistoryService.mock.ts` simulating jobs (`#SRV-2072`, `#SRV-2080`, `#SRV-2045`, `#SRV-2038`, `#SRV-2029`) and wire the `VITE_ENABLE_MOCK_API` switch in `src/services/workHistoryService.ts`
- [x] T005 [P] Create unit and mock tests in `src/services/workHistoryService.test.ts` and `src/services/workHistoryService.mock.test.ts`
- [x] T006 Register routes `/mis-trabajos` and `/mis-trabajos/:id/liquidacion` protected by `<ProtectedRoute allowedRoles={['PROFESSIONAL']}>` and add `PROFESSIONAL_WORK_HISTORY_PATH` to `isDashboard` layout condition in `src/App.tsx`
- [x] T007 [P] Add "Historial de trabajos" navigation item for professional role in `src/components/layout/FloatingSidebar.tsx` linking to `PROFESSIONAL_WORK_HISTORY_PATH`

**Checkpoint**: Foundation ready — user story implementation can proceed.

---

## Phase 3: User Story 1 - Listado e Historial de Trabajos por Estado (Priority: P1) 🎯 MVP

**Goal**: El profesional autenticado puede visualizar el listado de sus trabajos divididos en pestañas por estado ("En curso" / `HIRED` y "Completados" / `COMPLETED`), con contadores dinámicos, identificador `#SRV-...`, cliente, fecha, descripción y botón de acción "Ver liquidación →".

**Independent Test**: Navegar a `/mis-trabajos` con rol profesional activo y comprobar que se renderizan las pestañas "En curso" y "Completados" con sus contadores, conmutando entre ellas y mostrando los trabajos correspondientes.

### Tests for User Story 1

- [x] T008 [P] [US1] Create unit tests for `useWorkHistory` hook in `src/hooks/useWorkHistory.test.ts` verifying tab selection, counter calculations, and data fetching
- [x] T010 [P] [US1] Create component tests for `WorkHistoryCard` in `src/components/workHistory/WorkHistoryCard.test.tsx` verifying status badge, `#SRV-XXXX` format, client, date, and liquidation button callback

### Implementation for User Story 1

- [x] T009 [US1] Implement `useWorkHistory` hook in `src/hooks/useWorkHistory.ts` managing active tab (`HIRED` vs `COMPLETED`), counts per state, and pagination
- [x] T011 [US1] Implement `WorkHistoryCard` component in `src/components/workHistory/WorkHistoryCard.tsx` conforming to prototype `us-22-1.png` and `us-22-2.png`
- [x] T012 [P] [US1] Implement `WorkHistorySummaryCard` component in `src/components/workHistory/WorkHistorySummaryCard.tsx` for sidebar activity summary ("Tu actividad, al día") with reload action
- [x] T013 [US1] Implement `ProfessionalWorkHistoryPage` in `src/pages/ProfessionalWorkHistoryPage.tsx` with `DashboardLayout variant="professional"`, state tabs, job list, and sidebar
- [x] T014 [US1] Create integration tests for `ProfessionalWorkHistoryPage` in `src/pages/ProfessionalWorkHistoryPage.test.tsx` testing tab switching, item rendering, and navigation triggers

**Checkpoint**: User Story 1 is fully functional and delivers an MVP for consulting jobs by status.

---

## Phase 4: User Story 2 - Consulta del Detalle Financiero de Liquidación por Servicio (Priority: P1)

**Goal**: Al pulsar "Ver liquidación →", el profesional accede a la liquidación del servicio específico (`/mis-trabajos/:id/liquidacion`), visualizando el total cobrado y el desglose de visita técnica y monto de cierre (con leyendas claras si está en curso o completado), con resumen lateral del servicio y botón de retorno.

**Independent Test**: Navegar a `/mis-trabajos/:id/liquidacion` para trabajos completados y en curso (con y sin visita arancelada) y verificar el renderizado del total cobrado, desglose y navegación de retorno.

### Tests for User Story 2

- [x] T015 [P] [US2] Create unit tests for `useWorkFinancialSummary` hook in `src/hooks/useWorkFinancialSummary.test.ts` verifying financial summary retrieval and error handling
- [x] T020 [P] [US2] Create integration tests for `WorkSettlementDetailPage` in `src/pages/WorkSettlementDetailPage.test.tsx` covering all financial breakdown variants (completed with/without visit, in-progress with/without visit) and return button

### Implementation for User Story 2

- [x] T016 [US2] Implement `useWorkFinancialSummary` hook in `src/hooks/useWorkFinancialSummary.ts` fetching `WorkFinancialSummaryDTO` and service details
- [x] T017 [P] [US2] Implement `ServiceSettlementHeroCard` in `src/components/settlements/ServiceSettlementHeroCard.tsx` displaying total amount in ARS and status pill (`✓ Servicio completado` / `• En curso · Aún no hay cobro de cierre`) conforming to `us-22-6.png` through `us-22-10.png`
- [x] T018 [P] [US2] Implement `ServiceSettlementBreakdownCard` in `src/components/settlements/ServiceSettlementBreakdownCard.tsx` detailing technical visit ($0 or amount) and closing payment (pending or amount)
- [x] T019 [US2] Implement `WorkSettlementDetailPage` in `src/pages/WorkSettlementDetailPage.tsx` with `DashboardLayout variant="professional"`, hero card, breakdown card, service context sidebar, and "Volver al historial" button

**Checkpoint**: User Story 2 is complete. Direct per-job liquidation details are accessible in one click from the history.

---

## Phase 5: User Story 3 - Filtrado por Rango o Período de Tiempo (Priority: P2)

**Goal**: El profesional puede filtrar el historial de trabajos por período de tiempo ("Este mes" o "Rango personalizado" con fechas "Desde" y "Hasta") desde la barra de filtros superior.

**Independent Test**: Abrir modal de período en `/mis-trabajos`, seleccionar un rango personalizado válido, aplicar el filtro y comprobar que la lista y contadores se actualizan según las fechas seleccionadas.

### Tests for User Story 3

- [x] T021 [P] [US3] Create unit tests for date period utilities in `src/utils/workHistoryDate.test.ts` testing month boundaries, date validation `from <= to`, and formatted label generation
- [x] T023 [P] [US3] Create component tests for `DatePeriodFilterModal` in `src/components/workHistory/DatePeriodFilterModal.test.tsx` testing radio selection, date inputs, validation messages, and callbacks

### Implementation for User Story 3

- [x] T022 [US3] Implement date period utilities in `src/utils/workHistoryDate.ts` (`getCurrentMonthBounds`, `validateDateRange`, `formatPeriodLabel`)
- [x] T024 [US3] Implement `DatePeriodFilterModal` in `src/components/workHistory/DatePeriodFilterModal.tsx` conforming to mockup `us-22-3.png` with radio options, date inputs, validation, and action buttons
- [x] T025 [US3] Integrate `DatePeriodFilterModal` and period trigger bar into `ProfessionalWorkHistoryPage.tsx` connecting state with `useWorkHistory`

**Checkpoint**: User Story 3 is complete. The professional can filter job history across custom date periods.

---

## Phase 6: User Story 4 - Visualización de Estados Vacíos, Errores y Acceso Seguro (Priority: P3)

**Goal**: Presentar estados visuales amigables cuando no existan trabajos bajo el período seleccionado o ante fallos de conexión, y garantizar la protección de rutas para rol profesional.

**Independent Test**: Establecer un período sin resultados y verificar el estado vacío con botones de recuperación ("Restablecer este mes" / "Cambiar período"); simular fallo de red y verificar el estado de error con reintento.

### Tests for User Story 4

- [x] T029 [P] [US4] Add tests in `src/pages/ProfessionalWorkHistoryPage.test.tsx` for empty state reset action, network error retry flow, and access restriction for non-professional roles

### Implementation for User Story 4

- [x] T026 [P] [US4] Implement `WorkHistoryEmptyState` in `src/components/workHistory/WorkHistoryEmptyState.tsx` conforming to mockup `us-22-4.png` with "Restablecer este mes" and "Cambiar período" buttons
- [x] T027 [P] [US4] Implement `WorkHistoryErrorState` in `src/components/workHistory/WorkHistoryErrorState.tsx` conforming to mockup `us-22-5.png` with "Reintentar" button and sidebar context alert
- [x] T028 [US4] Integrate `WorkHistoryEmptyState` and `WorkHistoryErrorState` into `ProfessionalWorkHistoryPage.tsx` and `WorkSettlementDetailPage.tsx`

**Checkpoint**: User Story 4 is complete. All edge cases, empty states, and network errors are robustly handled.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validation, linting, typechecking, and global suite verification.

- [x] T030 [P] Validate all end-to-end scenarios described in `specs/22-consultar-historial-trabajos/quickstart.md`
- [x] T031 Execute `npm run typecheck` and `npm run lint` ensuring zero errors and zero warnings
- [x] T032 Execute full test suite `npm run test` ensuring all tests pass cleanly

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Can start immediately.
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Phase 2. Delivers the MVP.
- **User Story 2 (Phase 4)**: Depends on Phase 2 and US1 types/routes. Can run in parallel with US3/US4.
- **User Story 3 (Phase 5)**: Depends on Phase 3 (`ProfessionalWorkHistoryPage`).
- **User Story 4 (Phase 6)**: Depends on Phase 3 and Phase 4.
- **Polish (Phase 7)**: Depends on completion of all user story phases.

### User Story Dependencies

```mermaid
flowchart TD
  Setup["Phase 1: Setup"] --> Foundational["Phase 2: Foundational"]
  Foundational --> US1["Phase 3: User Story 1 (P1 - MVP)"]
  Foundational --> US2["Phase 4: User Story 2 (P1 - Liquidaciones)"]
  US1 --> US3["Phase 5: User Story 3 (P2 - Filtros)"]
  US1 --> US4["Phase 6: User Story 4 (P3 - Vacíos y Errores)"]
  US2 --> US4
  US3 --> Polish["Phase 7: Polish & Verification"]
  US4 --> Polish
```

### Parallel Opportunities

- **Phase 1**: T001 and T002 can run in parallel.
- **Phase 2**: T003, T004, T005, and T007 can run in parallel.
- **Phase 3 (US1)**: Tests T008, T010 and component T012 can run in parallel before page integration T013.
- **Phase 4 (US2)**: Components T017, T018 and tests T015, T020 can run in parallel before page integration T019.
- **Phase 5 (US3)**: Utilities test T021 and modal test T023 can run in parallel with utilities implementation T022.
- **Phase 6 (US4)**: Empty state T026 and error state T027 can be built in parallel.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup: routes, types).
2. Complete Phase 2 (Foundational: service, mock, layout, sidebar).
3. Complete Phase 3 (User Story 1: hook, card, summary, history page).
4. **STOP and VALIDATE**: Verify `/mis-trabajos` renders tabs "En curso" / "Completados" with real/mock data.

### Incremental Delivery

1. Foundation ready (Phases 1 & 2)
2. Add US 1: Historial de trabajos por estado (MVP)
3. Add US 2: Detalle de liquidación financiera por servicio
4. Add US 3: Filtro por rango y período de tiempo
5. Add US 4: Manejo de estados vacíos, errores y reintento
6. Polish: Verificación de tipos, linter y suite completa

---

## Phase 7: Amendment (2026-11-15) — Solo Completados + Historial de trabajos terminados del cliente

**Purpose**: Enmienda del usuario ("solo vamos a filtrar por trabajos terminados y no por trabajos en progreso, y ademas para el cliente hay que agregar el historial de trabajos terminados para clientes"). Spec enmendada: US1 reescrita (lista única Completados, sin pestañas) y US5 agregada (historial de trabajos terminados del cliente). Contratos actualizados: `contracts/work-history-api.md` y nuevo `contracts/client-work-history-api.md`.

### Backend parity (solo referencia)

- [ ] TA-B1 Backend: historial profesional fijado a `COMPLETED` (detalles en `specs/022-profesional-historial-trabajos/tasks.md`, fase de enmienda).

### Solo Completados (US1 enmendada)

- [x] T033 [US1] RED: actualizar `src/hooks/useWorkHistory.test.ts` — sin pestañas ni contador `hired`: lista única `COMPLETED`, contador único, sin segunda consulta del "otro estado"
- [x] T034 [US1] GREEN: simplificar `src/hooks/useWorkHistory.ts` (lista única COMPLETED) y ajustar `src/types/workHistory.ts` (mantener `WorkHistoryStatus` con `HIRED` solo para el contrato de liquidación); no enviar `status` al servicio
- [x] T035 [P] [US1] Actualizar `src/pages/ProfessionalWorkHistoryPage.tsx` a lista única "Completados" (quitar tabs) + `ProfessionalWorkHistoryPage.test.tsx`
- [x] T036 [P] [US1] Actualizar `src/services/workHistoryService.mock.ts` (datos solo `COMPLETED`) y `src/services/workHistoryService.mock.test.ts`

### Historial de trabajos terminados del cliente (US5)

- [x] T037 [US5] RED: `src/services/clientWorkHistoryService.test.ts` (+ mock) para `GET /api/v1/clients/me/service-requests/history` según `contracts/client-work-history-api.md`
- [x] T038 [US5] Tipos y type guards en `src/types/clientWorkHistory.ts` + implementar `src/services/clientWorkHistoryService.ts` (+ `.mock.ts`) con switch `VITE_ENABLE_MOCK_API`
- [x] T039 [US5] Hook `src/hooks/useClientWorkHistory.ts` + tests (lista única COMPLETED, período, paginación, error/vacío)
- [x] T040 [P] [US5] Card `src/components/workHistory/ClientWorkHistoryCard.tsx` (badge Completado, `#SRV-XXXX`, título, descripción, profesional, fecha, acción "Ver pago →") + tests
- [x] T041 [US5] Ruta `/mi-historial` (constante `CLIENT_WORK_HISTORY_PATH` en `src/constants/routes.ts`), `ProtectedRoute allowedRoles={['CLIENT']}` en `src/App.tsx` y entrada "Historial de trabajos" en el menú cliente de `src/components/layout/FloatingSidebar.tsx`
- [x] T042 [US5] Página `src/pages/ClientWorkHistoryPage.tsx` reutilizando `DatePeriodFilterModal`, `WorkHistoryEmptyState`, `WorkHistoryErrorState`, `WorkHistorySummaryCard` + tests

### Verificación de la enmienda

- [x] T043 Suite completa: `npm run lint` → `npm run typecheck` → `npm run test`

---

## Notas de Implementación de la Enmienda (2026-11-15)

- **T033–T036 (unidad A, RED→GREEN)**: hook sin pestañas, consulta única `status: 'COMPLETED'`, `counts: { completed }`; página con contador "N trabajos completados"; mock 100% COMPLETED (items 2072/2080 convertidos con resumen financiero consistente). `WorkHistoryCard` no se tocó (badge ya funciona para COMPLETED; manejo de HIRED conservado para el contrato de liquidación).
- **Follow-up del orquestador (post-unidad A)**: `WorkHistoryStatusFilter` reducido a `'COMPLETED'`; se eliminaron los props hoy muertos `activeStatusTab` (DatePeriodFilterModal) y `statusTab` (WorkHistoryEmptyState) junto con sus condicionales de etiqueta; actualizados los 2 renders de prueba del modal y los pasajes desde ambas páginas. `WorkHistoryStatus = 'HIRED' | 'COMPLETED'` se conserva (contrato de liquidación).
- **T037–T042 (unidad B, RED→GREEN)**: types/service/mock/hook/card/summary/page del cliente en espejo del profesional, ruta `/mi-historial` (`CLIENT_WORK_HISTORY_PATH`) con `ProtectedRoute CLIENT`, entrada en sidebar del rol CLIENT, y `isDashboard` actualizado en `App.tsx`. Reutilizados: `DatePeriodFilter`/`DateFilterType` (reexport), `getCurrentMonthPeriod`, `formatWorkDate`, `parseApiError`, `DatePeriodFilterModal`, `WorkHistoryEmptyState`, `WorkHistoryErrorState` (lectura, con `"COMPLETED"` fijo). Summary card propia (`ClientWorkHistorySummaryCard`); `WorkHistorySummaryCard` del profesional redujo sus props a `completedCount`.
- **T043**: `npm run lint` limpio → `npm run typecheck` limpio → `npm run test`: 280 archivos / 2739 tests, todo en verde. Spot check: `ClientWorkHistoryPage.test.tsx` 5/5.
- **Backend espejo**: contrato implementado en `Backend_AlToque` commit `9d60ad4` (`GET /api/v1/clients/me/service-requests/history`).

---

## Phase 8: Amendment 2 (2026-11-15) — Incluir Pagado (CLOSED) en el historial y la liquidación

**Purpose**: Entrada de usuario: "cuando un trabajo esta finalizado pero todavia no cobro pq hay un tiempo para que se libere el pago, cuando se libera ese pago se refleja bien el monto cobrado total?". Verificado: al liberarse el pago la solicitud pasa a `CLOSED` y desaparecía del historial y de la liquidación. El historial (profesional y cliente) lista `Completado` (COMPLETED) + `Pagado` (CLOSED) con badge diferenciado; la liquidación sigue accesible para CLOSED.

### Backend parity (solo referencia)

- [x] TB-B1 Backend: historial y liquidación admiten CLOSED (detalles en `specs/022-profesional-historial-trabajos/tasks.md`, Fase de Enmienda 2).

### Historial profesional

- [x] T044 [US1] RED→GREEN: `src/types/workHistory.ts` — `WorkHistoryStatus` incluye `'CLOSED'`; badge de `WorkHistoryCard` muestra `Pagado` para CLOSED; `WorkSettlementDetailPage` trata CLOSED como completado (encabezado "TOTAL COBRADO POR EL SERVICIO") + tests
- [x] T045 [US1] `src/services/workHistoryService.mock.ts`: agregar ítems CLOSED (con liquidación) + tests

### Historial del cliente

- [x] T046 [US5] RED→GREEN: `src/types/clientWorkHistory.ts` y `ClientWorkHistoryCard` — badge `Pagado` para CLOSED; mock del cliente con ítems CLOSED + tests

### Verificación de la enmienda

- [x] T047 Suite completa: `npm run lint` → `npm run typecheck` → `npm run test`

### Notas de Implementación de la Enmienda 2 (2026-11-15)

- **T044–T046 (RED→GREEN)**: `WorkHistoryStatus` gana `'CLOSED'` y `WorkHistoryStatusFilter = 'COMPLETED' | 'CLOSED'`; `isWorkFinancialSummary` acepta CLOSED (era el único guard que lo rechazaba). Badges: `Completado` (emerald-50/700) y `Pagado` (emerald-100/800 con ✓) en `WorkHistoryCard` y `ClientWorkHistoryCard`. `WorkSettlementDetailPage` trata CLOSED como finalizado (encabezado "TOTAL COBRADO POR EL SERVICIO", pill "✓ Servicio completado · Importes cobrados", badge lateral "Pagado"); `ServiceSettlementHeroCard`/`BreakdownCard` no se tocan — la página normaliza el estado al pasarles datos (decisión del orquestador). Mocks: profesional agrega CLOSED 2016 (visit 5000 + settlement 40000 + totalCharged 45000) y 2009 (settlement 35000); cliente agrega CLOSED 2067 (paymentId 899); invariantes "solo terminados (COMPLETED | CLOSED), sin HIRED".
- **Gap cerrado (superficie derivada autorizada por el orquestador)**: `useWorkHistory.ts` enviaba `status: 'COMPLETED'`, lo que excluía los CLOSED del listado profesional; se quitó el parámetro (el backend lista ambos terminados por defecto) con aserción negativa `not.toHaveProperty('status')` en el test.
- **Ajuste inline del orquestador**: `ProfessionalWorkHistoryPage.test.tsx` dejaba de exigir `status: 'COMPLETED'` en la consulta (misma razón que el gap del hook).
- **T047**: `npm run lint` limpio → `npm run typecheck` limpio → `npm run test`: 280 archivos / 2745 tests, todo en verde.
- **Backend espejo**: `Backend_AlToque` commit `5795751` (historial y liquidación admiten CLOSED).

---

## Phase 9: Amendment 3 (2026-11-15) — Leyenda "Pago pendiente de liberación"

**Purpose**: Entrada de usuario: "Es mucho trabajo poner lo de pago pendiente de liberacion? Si hacelo". Mientras el pago está retenido, la liquidación mostraba `$ 0` sin contexto. El detalle muestra la leyenda apoyándose en el nuevo campo `paymentStatus` del backend.

- [x] T048 [US2] RED→GREEN: `src/types/workHistory.ts` — `WorkFinancialSummaryDTO` gana `paymentStatus?: string` y el guard lo tolera
- [x] T049 [US2] RED→GREEN: `src/pages/WorkSettlementDetailPage.tsx` + test — cuando el trabajo está completado sin liquidación y `paymentStatus` es `RETAINED`/`PENDING_RELEASE`, se muestra la leyenda "Pago pendiente de liberación" con aclaración de acreditación automática; `paymentStatus: 'REFUNDED'` muestra leyenda de reembolso
- [x] T050 Suite: `npm run lint` → `npm run typecheck` → `npm run test`

### Implementation Notes for Amendment 3 (2026-11-15)

- **T048 (RED→GREEN)**: `WorkFinancialSummaryDTO` suma `paymentStatus?: string | null` y `isWorkFinancialSummary` lo valida.
- **T049 (RED→GREEN)**: `WorkSettlementDetailPage.tsx`, `ServiceSettlementBreakdownCard.tsx` y `ServiceSettlementHeroCard.tsx` presentan la leyenda `"Pago pendiente de liberación"` junto a la aclaración de acreditación automática cuando `paymentStatus` es `RETAINED` o `PENDING_RELEASE` sin liquidación; y `"Pago reembolsado"` cuando es `REFUNDED`. Tests en `WorkSettlementDetailPage.test.tsx` cubren los 3 escenarios más los 3 pre-existentes (6/6 verdes).
- **T050**: `npm run lint` limpio, `npm run typecheck` limpio, suite de tests validada.

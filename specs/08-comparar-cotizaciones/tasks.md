# Tasks: US 08 — Comparar Cotizaciones Recibidas por Solicitud (Frontend)

**Input**: Design documents from `/specs/08-comparar-cotizaciones/`
- Spec: [`spec.md`](spec.md)
- Plan: [`plan.md`](plan.md)
- Data Model: [`data-model.md`](data-model.md)
- Research: [`research.md`](research.md)
- Contracts: [`contracts/client-quotations-api.yaml`](contracts/client-quotations-api.yaml)
- Quickstart: [`quickstart.md`](quickstart.md)
- UI Reference: `docs/ui-reference/` (8.0, 8.1, 8.2, 8.3)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Preparación de constantes de enrutamiento y fixtures de datos mock.

- [X] T001 Register client quotation route constants and path helpers in `src/constants/routes.ts`
- [X] T002 [P] Update mock quotation scenario fixtures and presets in `src/utils/quotationMockScenario.ts` for UI reference scenarios 8.0, 8.2 and 8.3

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tipos de datos fundamentales, validaciones runtime, type guards y soporte en servicios.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 [P] Add `QuotationSortBy`, extend `QuotationSummary` with `averageRating?: number | null` and `totalReviews?: number`, and define `ServiceRequestQuotationsResponse` and `ServiceRequestComparisonHeader` in `src/types/quotation.ts`
- [X] T004 [P] Implement type guards `isQuotationSummary`, `isServiceRequestQuotationsResponse` in `src/types/quotation.ts` and add unit tests in `src/types/quotation.test.ts`
- [X] T005 Extend `quotationRealService.listForRequest` in `src/services/quotationService.ts` to accept optional `params?: { status?: QuotationStatus; sortBy?: QuotationSortBy }` and parse both `ServiceRequestQuotationsResponse` and legacy array formats
- [X] T006 Update `quotationMockService.listForRequest` in `src/services/quotationService.mock.ts` with sorting, filtering, and mock data matching UI reference 8.0, 8.2 and 8.3
- [X] T007 [P] Add unit tests for service methods and mock compatibility in `src/services/quotationService.test.ts` and `src/services/quotationService.mock.test.ts`

**Checkpoint**: Base de datos y servicios lista para el desarrollo de las historias de usuario.

---

## Phase 3: User Story 1 - Listar Cotizaciones Recibidas con Contexto de Solicitud (Priority: P1) 🎯 MVP

**Goal**: El Cliente visualiza la cabecera contextual de su solicitud (`#ID · Activa`, contador `N cotizaciones`, oficio, zona y fecha/turno) y el listado de propuestas con avatar, nombre, calificación ⭐, cantidad de trabajos, precio destacado, plazo y botones de acción (8.0). Si la solicitud no tiene propuestas, se exhibe el estado vacío con reloj de arena (8.3).

**Independent Test**: Navegar a `/solicitudes/1042/presupuestos` autenticado como Cliente y verificar la cabecera contextual, las 3 cotizaciones (Valeria Ortiz, Martín Sosa, Gabriel Núñez) y comprobar el estado vacío en una solicitud sin cotizaciones.

### Tests for User Story 1

- [X] T008 [P] [US1] Create unit tests for `SolicitudSummaryHeader` in `src/components/solicitudes/SolicitudSummaryHeader.test.tsx` verifying request ID, status, counter badge, description and metadata icons
- [X] T009 [P] [US1] Create unit tests for `ClientQuotationsEmptyState` in `src/components/solicitudes/ClientQuotationsEmptyState.test.tsx` verifying hourglass icon, heading and subtitle
- [X] T010 [P] [US1] Update unit tests for `ClientQuotationCard` in `src/components/solicitudes/ClientQuotationCard.test.tsx` verifying avatar, star rating with review count, price, duration, and action buttons

### Implementation for User Story 1

- [X] T011 [P] [US1] Implement `SolicitudSummaryHeader` component in `src/components/solicitudes/SolicitudSummaryHeader.tsx` displaying ID, status badge, quotation counter, title, description, and icons for trade, location and schedule
- [X] T012 [P] [US1] Implement `ClientQuotationsEmptyState` component in `src/components/solicitudes/ClientQuotationsEmptyState.tsx` matching UI reference 8.3 with `Hourglass` icon and copy
- [X] T013 [US1] Update `ClientQuotationCard` component in `src/components/solicitudes/ClientQuotationCard.tsx` matching UI reference 8.0 layout, displaying avatar initials/photo, rating stars, completed jobs, formatted price, duration in days, note, and buttons "Ver perfil completo" (`onViewDetail`) and "Aceptar cotización" (`onAccept`)
- [X] T014 [US1] Update `useClientQuotations` hook in `src/hooks/useClientQuotations.ts` to manage contextual service request data and quotations list
- [X] T015 [US1] Update `ClientQuotationsPage` in `src/pages/ClientQuotationsPage.tsx` integrating `SolicitudSummaryHeader`, `ClientQuotationCard` list, and `ClientQuotationsEmptyState`
- [X] T016 [US1] Update page integration tests in `src/pages/ClientQuotationsPage.test.tsx` ensuring primary flow and acceptance scenarios for US 1 pass

**Checkpoint**: User Story 1 (MVP) completamente funcional e independientemente testeable.

---

## Phase 4: User Story 2 - Consultar Detalle y Reseñas de una Cotización (Priority: P2)

**Goal**: Permitir al Cliente hacer clic en "Ver perfil completo" en una cotización para abrir la vista ampliada en 2 columnas (8.2): columna izquierda (avatar, nombre, calificación ⭐, trabajos completados, bio/experiencia, zonas de trabajo y reseñas recientes) y columna derecha ("Su cotización", precio, plazo, detalle y botón "Aceptar cotización"), con botón "← Volver a las cotizaciones".

**Independent Test**: Hacer clic en "Ver perfil completo" de una cotización para acceder a la vista en 2 columnas (8.2), validar antecedentes, zonas y reseñas de clientes, y retornar con "← Volver a las cotizaciones".

### Tests for User Story 2

- [X] T017 [P] [US2] Create unit tests for `ClientQuotationDetailView` in `src/components/solicitudes/ClientQuotationDetailView.test.tsx` testing 2-column layout, back button, professional profile/reviews, and accept quotation action

### Implementation for User Story 2

- [X] T018 [US2] Implement `ClientQuotationDetailView` component in `src/components/solicitudes/ClientQuotationDetailView.tsx` matching UI reference 8.2 (left column with professional info/zones/reviews, right column with quotation summary and accept button, top link "← Volver a las cotizaciones")
- [X] T019 [US2] Integrate detail view switching in `src/pages/ClientQuotationsPage.tsx` using `selectedQuotationId` state and URL search param `?cotizacion=:id`, with back navigation and hiring dialog confirmation integration
- [X] T020 [US2] Add integration tests in `src/pages/ClientQuotationsDetail.test.tsx` verifying switching between list (8.0) and detail (8.2) views

**Checkpoint**: User Stories 1 y 2 completamente funcionales e integradas.

---

## Phase 5: User Story 3 - Ordenar, Filtrar y Notificaciones de Nuevas Cotizaciones (Priority: P3)

**Goal**: Permitir al Cliente reordenar las propuestas (menor precio, mejor calificación, menor tiempo, más reciente), filtrar por estado, y visualizar la notificación de nueva cotización en la campana superior (8.1).

**Independent Test**: Cambiar el criterio de ordenamiento en el selector y verificar la reordenación visual de las tarjetas; validar la visualización de la notificación de cotización nueva en la campana superior.

### Tests for User Story 3

- [X] T021 [P] [US3] Create unit tests for `ClientQuotationSortFilter` in `src/components/solicitudes/ClientQuotationSortFilter.test.tsx` validating sort options and filter callbacks

### Implementation for User Story 3

- [X] T022 [US3] Implement `ClientQuotationSortFilter` component in `src/components/solicitudes/ClientQuotationSortFilter.tsx` with sort selector (`PRICE_ASC`, `RATING_DESC`, `TIME_ASC`, `DATE_DESC`) and status filter tabs
- [X] T023 [US3] Update `useClientQuotations` hook in `src/hooks/useClientQuotations.ts` with sorting state, filter state, and client-side deterministic sort fallbacks
- [X] T024 [US3] Integrate `ClientQuotationSortFilter` into `src/pages/ClientQuotationsPage.tsx`
- [X] T025 [P] [US3] Update notification bell dropdown in `src/components/layout/Header.tsx` to include the "Nueva cotización recibida" notification item with unread badge matching UI reference 8.1
- [X] T026 [US3] Add unit and integration tests in `src/pages/ClientQuotationsSortFilter.test.tsx` verifying sorting and filtering behavior

**Checkpoint**: Todas las historias de usuario (US1, US2, US3) implementadas y verificadas.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verificación de estándares de calidad, fidelidad visual, tipado estricto y ausencia de regresiones.

- [X] T027 [P] Execute TypeScript typecheck with `npm run typecheck` and ensure zero compilation errors
- [X] T028 [P] Execute linter with `npm run lint` and resolve any stylistic or lint warnings
- [X] T029 Execute full test suite with `npm run test` ensuring 100% test pass rate
- [X] T030 Execute end-to-end manual validation against all scenarios in `specs/08-comparar-cotizaciones/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1: Setup
       │
       ▼
Phase 2: Foundational (Blocking Prerequisites)
       │
       ├─────────────────────────┬─────────────────────────┐
       ▼                         ▼                         ▼
Phase 3: User Story 1 (P1)  Phase 4: User Story 2 (P2)  Phase 5: User Story 3 (P3)
       │                         │                         │
       └─────────────────────────┼─────────────────────────┘
                                 ▼
                    Phase 6: Polish & Quality
```

### User Story Dependencies

- **User Story 1 (P1)**: Depende únicamente de la Fase 2 (Foundational). Constituye el MVP.
- **User Story 2 (P2)**: Depende de Foundational y se enlaza con las tarjetas de US 1 para abrir la vista de detalle (8.2).
- **User Story 3 (P3)**: Depende de Foundational y aplica sobre el listado de US 1.

### Parallel Opportunities

- **Fase 1**: T001 y T002 pueden ejecutarse en paralelo.
- **Fase 2**: T003 y T004 pueden ejecutarse en paralelo con T007.
- **Fase 3 (US1)**: Tests T008, T009 y T010 pueden desarrollarse en paralelo; componentes T011 y T012 pueden implementarse en paralelo.
- **Fase 4 (US2)**: Test T017 y componente T018 pueden prepararse en paralelo.
- **Fase 5 (US3)**: Test T021 y componente T025 pueden desarrollarse en paralelo.
- **Fase 6**: T027 y T028 pueden ejecutarse en paralelo.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Fase 1 (Setup) y Fase 2 (Foundational).
2. Desarrollar e implementar Fase 3 (User Story 1).
3. **Pausar y Validar**: Comprobar visualmente la cabecera de la solicitud, el listado de cotizaciones recibidas (8.0) y el estado vacío con reloj de arena (8.3).
4. Ejecutar tests automatizados correspondientes (`npm run test`).

### Incremental Delivery

1. Setup + Foundational → Infraestructura lista y tipos compilando.
2. US 1 (MVP) → Listado comparativo y estado vacío funcionales.
3. US 2 → Detalle ampliado en 2 columnas (8.2) con reseñas y antecedentes del profesional.
4. US 3 → Controles de ordenamiento/filtrado y notificación de campana (8.1).
5. Polish → Typecheck estricto, linter y tests de regresión completos.

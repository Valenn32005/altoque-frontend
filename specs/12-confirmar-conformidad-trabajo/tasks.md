---
description: "Task list for US 12 - Confirmar conformidad del trabajo"
---

# Tasks: US 12 — Confirmar Conformidad del Trabajo

**Input**: Design documents from `/specs/12-confirmar-conformidad-trabajo/`  
**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/api-contracts.md`, `quickstart.md`  
**Tests**: Unit and integration tests included for each component and user journey to ensure quality and prevent regressions.

**Organization**: Tasks are grouped by user story (P1, P2, P3) to enable independent implementation and testing of each story.

## Format: `- [ ] [ID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Core types, DTO contracts, and API service layer methods.

- [X] T001 Update service request types and DTOs in `src/types/solicitud.ts` (extend `ServiceRequest` with `confirmationCode?: string | null`, `confirmedAt?: string | null`, `claimInitiated?: boolean | null`, `claimInitiatedAt?: string | null`, `claimReason?: string | null`; define `ServiceConfirmationCodeResponse`, `InitiateClaimRequest` with `reason` max 500 chars, and `InitiateClaimResponse`).
- [X] T002 Implement API client methods for confirmation code and claims in `src/services/solicitudService.ts` (`getConfirmationCode(id: number): Promise<ServiceConfirmationCodeResponse>` via `GET /api/v1/clients/me/service-requests/:id/confirmation-code` and `initiateClaim(id: number, reason?: string): Promise<InitiateClaimResponse>` via `POST /api/v1/clients/me/service-requests/:id/initiate-claim`).
- [X] T003 [P] Add mock handlers and fixture scenarios in `src/services/solicitudService.mock.ts` (support contracted solicitud with confirmation code `"739124"`, accepted quotation, and mock mutation for `initiateClaim`).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Routing and data-fetching hook required by all user stories.

**⚠️ CRITICAL**: No user story UI work can begin until this phase is complete.

- [X] T004 Implement polymorphic route container `SolicitudDetailRouterPage` in `src/pages/SolicitudDetailRouterPage.tsx` and update route `/solicitudes/:id` in `src/App.tsx` (allow roles `CLIENT` and `PROFESSIONAL`, routing to `ProfessionalSolicitudDetailPage` for professionals and `ClientSolicitudDetailPage` for clients).
- [X] T005 Implement client solicitud detail hook in `src/hooks/useClientSolicitudDetail.ts` (fetch request via `solicitudService.getMy(id)`, fetch accepted quotation via `quotationService.listForRequest(id)`, manage loading, error, refetch, and claim submission mutation).
- [X] T006 [P] Update solicitud card actions in `src/pages/MisSolicitudesPage.tsx` (add navigation link to `/solicitudes/:id` from the card title and detail action).

**Checkpoint**: Core models, service methods, routing and data hook ready. User story UI implementation can begin.

---

## Phase 3: User Story 1 - Visualización del Código de Confirmación por el Cliente (Priority: P1) 🎯 MVP

**Goal**: El cliente titular puede visualizar en el detalle de su solicitud contratada el código numérico único de 6 dígitos con advertencias pedagógicas de privacidad, la información del trabajo y la cotización aceptada (`us12-1.png`).

**Independent Test**: Iniciar sesión como cliente, ingresar a una solicitud contratada en `/solicitudes/:id` y verificar que se visualiza el código de 6 dígitos ("739124") en caja verde, "Solo vos podés verlo", la cotización aceptada de Martín Sosa ($185.000, 2 días) con botón "Abrir chat", y el bloque "¿No estás conforme?".

### Tests for User Story 1

- [X] T007 [P] [US1] Unit test for accepted quotation card in `src/components/solicitudes/SolicitudAcceptedQuotationCard.test.tsx` (verify rendering of amount, term, professional name, and chat link).
- [X] T008 [P] [US1] Unit test for confirmation panel in `src/components/solicitudes/SolicitudConfirmationPanel.test.tsx` (verify status badge "Pendiente", 6-digit code, privacy disclaimer, and "¿No estás conforme?" section).

### Implementation for User Story 1

- [X] T009 [P] [US1] Implement `SolicitudAcceptedQuotationCard` in `src/components/solicitudes/SolicitudAcceptedQuotationCard.tsx` (render "Cotización aceptada", badge "Aceptada", formatted amount `$185.000`, term `2 días`, professional name, and "Abrir chat" button per `us12-1.png`).
- [X] T010 [US1] Implement `SolicitudConfirmationPanel` regular state in `src/components/solicitudes/SolicitudConfirmationPanel.tsx` (badge "Pendiente", privacy indicator "Solo vos podés verlo", prominent green box with 6-digit code, instructions to share only upon completion, and card "¿No estás conforme?" with button "Iniciar reclamo" per `us12-1.png`).
- [X] T011 [US1] Implement `ClientSolicitudDetailPage` in `src/pages/ClientSolicitudDetailPage.tsx` (breadcrumbs `Mis solicitudes / Detalle de la solicitud`, 2-column layout, left column with job details card and `SolicitudAcceptedQuotationCard`, right column with `SolicitudConfirmationPanel`).
- [X] T012 [US1] Integration test for `ClientSolicitudDetailPage` in `src/pages/ClientSolicitudDetailPage.test.tsx` (verify full page render with data loading, error handling, and correct display of code and accepted quotation).

**Checkpoint**: User Story 1 is fully functional and delivers an independently testable MVP.

---

## Phase 4: User Story 2 - Inicio de Reclamo por Disconformidad (Priority: P2)

**Goal**: El cliente que no está conforme puede retener el código e iniciar un reclamo preliminar mediante un modal interactivo con validación de hasta 500 caracteres (`us12-2.png`).

**Independent Test**: Hacer clic en "Iniciar reclamo" desde el detalle de la solicitud, verificar que el modal se abre con los datos del profesional, ingresar el motivo del reclamo, enviar y confirmar que la petición se despacha correctamente deshabilitando reenvíos.

### Tests for User Story 2

- [X] T013 [P] [US2] Unit test for claim modal in `src/components/solicitudes/InitiateClaimDialog.test.tsx` (verify modal accessibility `role="dialog"`, `aria-modal="true"`, professional name subtitle, textarea validation up to 500 characters, cancelation and submit dispatch).

### Implementation for User Story 2

- [X] T014 [US2] Implement `InitiateClaimDialog` in `src/components/solicitudes/InitiateClaimDialog.tsx` (dialog modal with close button, subtitle "Contanos qué pasó con el trabajo de [Nombre Profesional]...", textarea for problem description with character counter `0/500`, warning banner "No compartas el código. Mientras la disputa esté abierta, el trabajo no podrá marcarse como realizado", "Cancelar" and "Enviar reclamo" buttons with loading state per `us12-2.png`).
- [X] T015 [US2] Connect `InitiateClaimDialog` into `ClientSolicitudDetailPage` in `src/pages/ClientSolicitudDetailPage.tsx` (manage modal open/close state, submit handler calling `useClientSolicitudDetail.initiateClaim`, loading spinner, and error display).
- [X] T016 [US2] Integration test for claim initiation flow in `src/pages/ClientSolicitudDetailPage.test.tsx` (simulate opening dialog, typing problem description, submitting, and verifying error handling on network failure).

**Checkpoint**: User Stories 1 and 2 are fully functional and integrated.

---

## Phase 5: User Story 3 - Visualización de Solicitud en Disputa y Bloqueo de Confirmación (Priority: P3)

**Goal**: Una vez registrado el reclamo preliminar, el detalle de la solicitud refleja el estado "En disputa", oculta el código numérico mostrando "Confirmación no disponible" y habilita la tarjeta "Tu reclamo" con botón "Ver reclamo" (`us12-3.png`).

**Independent Test**: Consultar una solicitud con `claimInitiated: true` o enviar un reclamo desde el modal; verificar que aparece el banner verde superior ("Tu reclamo fue enviado..."), el badge cambia a "En disputa", el código está bloqueado en una caja gris ("Código de confirmación no disponible") y se muestra "Tu reclamo -> Ver reclamo".

### Tests for User Story 3

- [X] T017 [P] [US3] Unit test for dispute state in `src/components/solicitudes/SolicitudConfirmationPanel.test.tsx` (verify badge "En disputa", title "Confirmación no disponible", gray disabled box "Código de confirmación no disponible", and card "Tu reclamo" with button "Ver reclamo").

### Implementation for User Story 3

- [X] T018 [US3] Implement dispute state view in `SolicitudConfirmationPanel` in `src/components/solicitudes/SolicitudConfirmationPanel.tsx` (badge "En disputa", header "Confirmación no disponible" with notice "El trabajo no puede marcarse como realizado mientras la disputa esté abierta", gray disabled box with caption, and bottom card "Tu reclamo" with description and "Ver reclamo" button per `us12-3.png`).
- [X] T019 [US3] Add success notification banner in `ClientSolicitudDetailPage` in `src/pages/ClientSolicitudDetailPage.tsx` (render green banner alert "Tu reclamo fue enviado. La solicitud está En disputa. Podés consultar tu reclamo desde el detalle" upon successful submission).
- [X] T020 [US3] Integration test for dispute view and code masking in `src/pages/ClientSolicitudDetailPage.test.tsx` (verify transition to dispute view, banner presentation, and disabled confirmation code box).

**Checkpoint**: All user stories (P1, P2, P3) are fully functional and independently verified.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility, responsive layout verification, and end-to-end regression pass.

- [X] T021 [P] Accessibility and responsive refinement in `src/components/solicitudes/InitiateClaimDialog.tsx` and `src/pages/ClientSolicitudDetailPage.tsx` (focus trap on modal open, restore focus on close, keyboard Escape support, ARIA labels, responsive two-column to single-column stacking on mobile).
- [X] T022 Execute full test suite, type check, and linting (`npm run test`, `npm run typecheck`, `npm run lint`) to validate zero regressions across all stories.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Phase 2 — Deliverable as MVP!
- **User Story 2 (Phase 4)**: Depends on Phase 2 and integrates with US1 detail page.
- **User Story 3 (Phase 5)**: Depends on Phase 4 claim submission state.
- **Polish (Phase 6)**: Depends on all user story phases completed.

```mermaid
flowchart TD
    Setup["Phase 1: Setup (Types & Services)"] --> Foundational["Phase 2: Foundational (Routing & Hook)"]
    Foundational --> US1["Phase 3: User Story 1 (Code View & Cards - MVP)"]
    US1 --> US2["Phase 4: User Story 2 (Claim Modal & Submission)"]
    US2 --> US3["Phase 5: User Story 3 (Dispute View & Code Lock)"]
    US3 --> Polish["Phase 6: Polish & Quality Pass"]
```

---

## Parallel Opportunities

- **Phase 1**: T003 (Mocks) can run in parallel with T001/T002.
- **Phase 2**: T006 (Navigation links) can run in parallel with T004/T005.
- **Phase 3**: Tests T007 and T008, and component T009 can run in parallel.
- **Phase 4**: T013 (Dialog test) can run in parallel with earlier story work.
- **Phase 5**: T017 (Dispute unit tests) can run in parallel with T018.
- **Phase 6**: T021 (A11y pass) can run in parallel with documentation.

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Complete Phase 1 (Setup: Types + Service methods + Mocks).
2. Complete Phase 2 (Foundational: Routing + Hook).
3. Complete Phase 3 (User Story 1: Confirmation panel + Accepted quotation card + Detail page).
4. **VALIDATE MVP**: Verify client can see the 6-digit confirmation code and quotation details in `/solicitudes/:id`.

### Incremental Delivery
1. Foundation + US1 → Visualización del código de confirmación (MVP funcional).
2. US2 → Diálogo interactivo para iniciar reclamo por disconformidad.
3. US3 → Transición visual a estado en disputa con bloqueo del código de confirmación.
4. Polish → Auditoría de accesibilidad, validaciones cruzadas y suite completa en verde.

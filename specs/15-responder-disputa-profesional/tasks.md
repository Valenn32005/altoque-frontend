# Tasks: US 15 — Responder a Disputa Iniciada por un Cliente

**Input**: Design documents from `specs/15-responder-disputa-profesional/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`)

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `data-model.md`, `contracts/`

**Organization**: Tasks are grouped by foundational infrastructure and user stories to enable independent implementation and testing.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with exact file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g. `[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Include exact file paths in descriptions

---

## Phase 1: Setup & Foundational Infrastructure

**Purpose**: Core DTOs, services and routing infrastructure required by all user stories

- [X] T001 Extend dispute models and DTOs (`DisputeProfessionalResponse`, `ProfessionalDisputeDetail`, `SubmitDisputeEvidencePayload`) in `src/types/dispute.ts`
- [X] T002 [P] Implement `getProfessionalDispute` and `submitDisputeEvidence` methods in `src/services/disputeService.real.ts`
- [X] T003 [P] Implement mock methods and mock disputes (including active 72h countdown and expired dispute scenarios) in `src/services/disputeService.mock.ts`
- [X] T004 [P] Update `DisputeService` interface and exports in `src/services/disputeService.ts`
- [X] T005 [P] Implement unit tests for disputeService methods in `src/services/disputeService.test.ts`
- [X] T006 [P] Implement custom countdown timer hook `useDisputeCountdown` (calculating `HH:MM:SS` from `deadlineAt` and `isExpired`) in `src/hooks/useDisputeCountdown.ts`
- [X] T007 [P] Implement `useProfessionalDispute` hook for data fetching and state handling in `src/hooks/useProfessionalDispute.ts`
- [X] T008 Add professional dispute route constants (`PROFESSIONAL_DISPUTE_DETAIL_PATH`, `PROFESSIONAL_DISPUTE_RESPOND_PATH`, `PROFESSIONAL_DISPUTE_CONFIRMATION_PATH`) in `src/constants/routes.ts`

**Checkpoint**: Core models, service layer, countdown hook and routes defined. Ready for user story views.

---

## Phase 2: User Story 1 - Visualización de Notificación y Detalle del Reclamo (Priority: P1) 🎯 MVP

**Goal**: Permitir al profesional visualizar la notificación del reclamo del cliente con el motivo alegado, las fotos del cliente, el monto retenido ("Pendiente de Liberación"), el cronómetro de 72 horas y el botón "Responder disputa" (`US15 · 01 · Notificación`).

**Independent Test**: Navegar con rol `PROFESSIONAL` a `/profesional/disputas/:disputeId` y verificar que se visualice el encabezado "Tenés una nueva disputa", el detalle del reclamo del cliente, las fotos de la clienta, el cronómetro "71 : 59 : 12", la tarjeta de pago retenido y el botón "Responder disputa" que redirige al formulario.

### Implementation for User Story 1

- [X] T009 [P] [US1] Create `DisputeCountdownTimerCard` component in `src/components/disputes/DisputeCountdownTimerCard.tsx`
- [X] T010 [P] [US1] Create `DisputeRetainedPaymentCard` component in `src/components/disputes/DisputeRetainedPaymentCard.tsx`
- [X] T011 [P] [US1] Create `DisputeImpartialReviewCard` component in `src/components/disputes/DisputeImpartialReviewCard.tsx`
- [X] T012 [US1] Implement `ProfessionalDisputeNotificationPage` component in `src/pages/disputes/ProfessionalDisputeNotificationPage.tsx`
- [X] T013 [US1] Register route `/profesional/disputas/:disputeId` with `ProtectedRoute allowedRoles={['PROFESSIONAL']}` in `src/App.tsx`
- [X] T014 [US1] Write component tests for `ProfessionalDisputeNotificationPage` in `src/pages/disputes/ProfessionalDisputeNotificationPage.test.tsx`

**Checkpoint**: User Story 1 funcional y testeable de forma independiente (MVP alcanzado).

---

## Phase 3: User Story 2 - Carga y Validación de Descargo y Evidencias (Priority: P1)

**Goal**: Permitir al profesional ingresar su descargo (hasta 500 caracteres), adjuntar de 1 a 10 fotos previas y posteriores (hasta 5 MB c/u en `.jpg`/`.png`) y registros de chat (hasta 1000 caracteres o archivo `.txt`), con validación exhaustiva en cliente (`US15 · 02`, `03` y `04`).

**Independent Test**: Navegar a `/profesional/disputas/:disputeId/responder`, probar enviar el formulario sin fotos o con descargo mayor a 500 caracteres para verificar los mensajes de error en rojo y banner superior; posteriormente cargar evidencias válidas y comprobar que el botón "Enviar evidencias" se habilita.

### Implementation for User Story 2

- [X] T015 [P] [US2] Implement `DisputeEvidencePhotoUploader` component with file size/type validation and preview in `src/components/disputes/DisputeEvidencePhotoUploader.tsx`
- [X] T016 [P] [US2] Implement `DisputeChatLogSection` component supporting text typing (up to 1000 chars) and `.txt` file reading via `FileReader` in `src/components/disputes/DisputeChatLogSection.tsx`
- [X] T017 [US2] Implement `ProfessionalSubmitEvidencePage` handling descargo (max 500 chars), evidence photos, chat log, and client-side error states in `src/pages/disputes/ProfessionalSubmitEvidencePage.tsx`
- [X] T018 [US2] Register route `/profesional/disputas/:disputeId/responder` with `ProtectedRoute allowedRoles={['PROFESSIONAL']}` in `src/App.tsx`
- [X] T019 [US2] Write component tests for `DisputeEvidencePhotoUploader` in `src/components/disputes/DisputeEvidencePhotoUploader.test.tsx`
- [X] T020 [US2] Write component tests for `ProfessionalSubmitEvidencePage` validating submission and error states in `src/pages/disputes/ProfessionalSubmitEvidencePage.test.tsx`

**Checkpoint**: User Story 2 completa; validación estricta en cliente operativa y despacho de evidencias conectado.

---

## Phase 4: User Story 3 - Confirmación de Descargo Enviado y Seguimiento (Priority: P2)

**Goal**: Presentar la pantalla de éxito con el resumen del descargo y fotos enviadas, badge "Enviado a tiempo", estado "En revisión por el mediador" y botón "Ir a mis trabajos" (`US15 · 05 · Descargo enviado`).

**Independent Test**: Enviar exitosamente el formulario o ingresar directamente al detalle de una disputa ya respondida (`submittedOnTime: true`), corroborando la visualización del resumen de evidencias, check de éxito y fecha/hora de recepción.

### Implementation for User Story 3

- [X] T021 [P] [US3] Create `DisputeSubmittedSummaryCard` displaying submitted descargo, photos and chat records in `src/components/disputes/DisputeSubmittedSummaryCard.tsx`
- [X] T022 [US3] Implement `ProfessionalDisputeSubmittedPage` in `src/pages/disputes/ProfessionalDisputeSubmittedPage.tsx`
- [X] T023 [US3] Register route `/profesional/disputas/:disputeId/confirmacion` with `ProtectedRoute allowedRoles={['PROFESSIONAL']}` in `src/App.tsx`
- [X] T024 [US3] Write component tests for `ProfessionalDisputeSubmittedPage` in `src/pages/disputes/ProfessionalDisputeSubmittedPage.test.tsx`

**Checkpoint**: Flujo de confirmación y cierre del circuito de descargo validado.

---

## Phase 5: User Story 4 - Restricción por Plazo Vencido (72 horas) (Priority: P2)

**Goal**: Mostrar la vista de plazo vencido cuando hayan transcurrido más de 72 horas desde la apertura del reclamo, con contador en `00 : 00 : 00`, formulario inhabilitado e indicación de "En revisión automática / administrador" (`US15 · 06 · Plazo vencido`).

**Independent Test**: Consultar una disputa con `isExpired === true` o cuyo cronómetro llegue a cero. Constatar que se muestre el banner de advertencia "El envío está inhabilitado", el estado "En revisión automática / administrador", el temporizador en `00 : 00 : 00` con badge "PLAZO VENCIDO" y el botón de envío deshabilitado.

### Implementation for User Story 4

- [X] T025 [P] [US4] Create `DisputeExpiredNoticeCard` component with warning banner and automatic review message in `src/components/disputes/DisputeExpiredNoticeCard.tsx`
- [X] T026 [US4] Update `ProfessionalSubmitEvidencePage` and `DisputeCountdownTimerCard` to handle expired state and disable submissions in `src/pages/disputes/ProfessionalSubmitEvidencePage.tsx`
- [X] T027 [US4] Add test coverage for expired dispute state and submission prevention in `src/pages/disputes/ProfessionalSubmitEvidencePage.test.tsx`

**Checkpoint**: Manejo completo de expiración y bloqueo de seguridad por tiempo.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verificación global de calidad de código, navegación cruzada y consistencia visual

- [X] T028 Add dispute navigation entry / banner link from Professional Work Detail (`src/pages/ProfessionalJobDetailPage.tsx` or `SolicitudDetailRouterPage.tsx`) when service is "EN_DISPUTA"
- [X] T029 Execute full validation checklist per `specs/15-responder-disputa-profesional/quickstart.md`
- [X] T030 Run linting (`npm run lint`), strict typecheck (`npm run typecheck`), and execute full test suite (`npm run test`)

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup & Foundational)**: Sin dependencias previas; bloquea las historias de usuario.
- **Phase 2 (User Story 1 - P1)**: Depende de Phase 1. Base del MVP.
- **Phase 3 (User Story 2 - P1)**: Depende de Phase 1 y se enlaza con el botón "Responder disputa" de US1.
- **Phase 4 (User Story 3 - P2)**: Depende de Phase 3 (recibe la navegación tras envío exitoso).
- **Phase 5 (User Story 4 - P2)**: Depende de Phase 1 y Phase 3 (aplica estado inhabilitado sobre la vista de evidencias).
- **Phase 6 (Polish)**: Depende de la finalización de todas las historias de usuario.

### Parallel Opportunities
- T002, T003, T004, T005, T006, T007 pueden desarrollarse en paralelo tras T001.
- T009, T010, T011 pueden construirse en paralelo antes de ensamblarse en T012.
- T015 y T016 pueden construirse en paralelo antes de integrarse en T017.
- T021 y T025 pueden construirse en paralelo.

---
description: "Task list for US 34 — Verificación de Identidad del Profesional"
---

# Tasks: Verificación de Identidad del Profesional (US 34)

**Input**: Design documents from `/specs/38-verificacion-identidad-profesional/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/identity-verification-ui.md`, `quickstart.md`

**Tests**: Incluidos. El plan (`research.md` D12) y la convención del repositorio (tests colocados `Foo.tsx` → `Foo.test.tsx`) los requieren; escríbelos antes de la implementación y verifica que fallen.

**Organization**: Tareas agrupadas por historia de usuario para permitir implementación y prueba independientes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: US1–US6, según `spec.md`
- Todas las rutas son relativas a la raíz del repositorio

## Path Conventions

SPA de un solo proyecto: `src/`, tests colocados junto al archivo probado.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Constantes y tipos compartidos por todas las historias.

- [X] T001 Add `IDENTITY_VERIFICATION_PATH = '/verificar-identidad'` to `src/constants/routes.ts`
- [X] T002 Create `src/types/identityVerification.ts` with `IdentityVerificationStatus`, `IdentityVerificationAttemptResult`, `IdentityVerificationFiles`, `SubmitIdentityVerificationAttemptRequest`, `IdentityVerificationImageKind`, `IdentityVerificationApiError`, `IdentityVerificationUiError` and the `NO_VERIFICADA | PENDIENTE_DE_REVISION | VERIFICADA` union, exactly as defined in `data-model.md` §1
- [X] T003 Add `identityVerified?: boolean | null` to `ProfessionalProfile` and `ProfessionalProfileOwnResponse` in `src/types/professional.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Validación local, servicio real/mock y hook base. **Ninguna historia puede comenzar hasta completar esta fase.**

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 [P] Create `src/utils/identityImageValidation.ts` with per-image checks: required, non-empty, JPG/JPEG/PNG only, max `5 * 1024 * 1024` bytes per image, and the Spanish messages listed in `data-model.md` §1.4
- [X] T005 [P] Implement `IIdentityVerificationService` + `identityVerificationServiceReal` in `src/services/identityVerificationService.ts`: `GET /api/v1/professionals/me/identity-verification`, `POST .../challenge`, `POST .../attempts` as `multipart/form-data` with parts `dniFront`, `dniBack`, `selfie`, `gestureCode`; use `apiClient` and the default 120 s timeout; do not set a manual boundary
- [X] T006 [P] Implement `src/services/identityVerificationService.mock.ts` with in-memory state and `configure({ outcomes, challengeTtlMs })` / `reset()` per `contracts/identity-verification-ui.md` §4; default outcome `VERIFIED`, default TTL 10 minutes, single-use challenge, 3-attempt cap, no image storage
- [X] T007 Implement `src/hooks/useIdentityVerification.ts` base: load status on mount, expose `status`, `isLoading`, `error`, `isStartingChallenge`, `isSubmitting`, `result`, `secondsRemaining`, `issueChallenge()`, `submit()`, `refetch()`, and clear the challenge after every processed attempt
- [X] T008 [P] Write `src/utils/identityImageValidation.test.ts` covering missing, 0-byte, GIF/PDF, exactly 5 MB and over 5 MB, with the image name in each message
- [X] T009 [P] Write `src/services/identityVerificationService.test.ts`: correct URLs, `FormData` parts, `gestureCode`, no storage writes, `ErrorResponse.code` precedence over HTTP-derived code, and network/5xx mapping
- [X] T010 [P] Write `src/services/identityVerificationService.mock.test.ts`: initial state, random gesture from the five codes, TTL, three `FAILED` → `PENDING_REVIEW`, `PENDING_REVIEW` outcome without consuming attempts, `PROVIDER_UNAVAILABLE` without consuming attempts, and `reset()`
- [X] T011 Write `src/hooks/useIdentityVerification.test.ts` for initial load, load error/refetch, `issueChallenge()`, `submit()` success, and one-shot clearing of the consumed challenge

**Checkpoint**: Foundation ready — user stories can now proceed.

---

## Phase 3: User Story 1 — Acceder a la verificación y conocer el estado (Priority: P1) 🎯 MVP

**Goal**: El Profesional llega a `/verificar-identidad` desde el panel, "Mi perfil" y la barra lateral, y ve su estado real e intentos disponibles.

**Independent Test**: Un Profesional autenticado encuentra el acceso en el panel y en la gestión de perfil, llega a la misma sección y ve "No verificada" con 3 intentos; un Cliente/Admin no ve el acceso ni puede entrar.

### Tests for User Story 1

- [X] T012 [P] [US1] Write `src/pages/IdentityVerificationPage.test.tsx`: loading skeleton, load error + retry, `NO_VERIFICADA` status, `PENDIENTE_DE_REVISION` informational view, `VERIFICADA` view with no form, and inaccessible states for non-professionals
- [X] T013 [P] [US1] Write `src/components/profile/IdentityVerificationSummaryCard.test.tsx`: CTA for unverified, pending message, verified badge, and link to `IDENTITY_VERIFICATION_PATH`

### Implementation for User Story 1

- [X] T014 [P] [US1] Create `src/components/identity/IdentityVerificationStatusCard.tsx` showing status label, `attemptsUsed`/`attemptsRemaining`, blocking explanation and next step, using `brand-*` tokens
- [X] T015 [P] [US1] Create `src/components/profile/IdentityVerificationSummaryCard.tsx` with states unverified / pending / verified and a link to `IDENTITY_VERIFICATION_PATH`
- [X] T016 [US1] Create `src/pages/IdentityVerificationPage.tsx` composing `DashboardLayout`, `PageContainer`, loading skeleton, error/retry and `IdentityVerificationStatusCard`; use `useIdentityVerification`
- [X] T017 [US1] Add the protected route in `src/App.tsx` with `<ProtectedRoute allowedRoles={['PROFESSIONAL']}>` and add `/verificar-identidad` to the dashboard-layout condition (`isDashboard`) so it renders without public Header/Footer; preserve the intended path in `src/components/routing/ProtectedRoute.tsx` and return to it after login in `src/pages/LoginPage.tsx` (FR-004)
- [X] T018 [P] [US1] Add the Profesional quick action "Verificar identidad" to `src/components/dashboard/DashboardQuickActions.tsx` pointing to `IDENTITY_VERIFICATION_PATH`
- [X] T019 [P] [US1] Add the "Verificar identidad" item to the Profesional profile menu in `src/components/layout/FloatingSidebar.tsx`, with active state based on `IDENTITY_VERIFICATION_PATH`
- [X] T020 [US1] Render `IdentityVerificationSummaryCard` in `src/pages/MyProfilePage.tsx` for `PROFESSIONAL` users, between the profile card and the actions
- [X] T021 [US1] Update `src/pages/MyProfilePage.test.tsx` to mock `useIdentityVerification`/service and assert the summary card renders for Profesional and not for Cliente

**Checkpoint**: US1 fully functional and testable independently — MVP.

---

## Phase 4: User Story 2 — Desafío de gesto con instrucción visual (Priority: P1)

**Goal**: El Profesional recibe un gesto aleatorio con emoji, nombre, instrucción y vigencia, y puede regenerarlo al vencer sin consumir intentos.

**Independent Test**: Se genera un gesto del catálogo del backend, se muestra con su emoji/etiqueta exactos, el contador avanza, al vencer se bloquea el envío y "Generar nuevo gesto" reemplaza el desafío sin consumir intentos.

### Tests for User Story 2

- [X] T022 [P] [US2] Write `src/components/identity/GestureChallengeCard.test.tsx`: backend emoji/label rendered verbatim, instruction "Realizá este gesto en tu selfie", `role="timer"`, expired state, and regenerate callback
- [X] T023 [P] [US2] Extend `src/hooks/useIdentityVerification.test.ts` with auto-issue when `blockingReason === 'CHALLENGE_REQUIRED'`, countdown from `gestureExpiresAt`, expiry, and regeneration without altering `attemptsUsed`

### Implementation for User Story 2

- [X] T024 [P] [US2] Create `src/components/identity/GestureChallengeCard.tsx` rendering `gestureEmoji`, `gestureLabel` and `secondsRemaining`; never hardcode the gesture catalog; announce expiry with `role="status"` and show "Generar nuevo gesto"
- [X] T025 [US2] Extend `src/hooks/useIdentityVerification.ts` to auto-request a challenge once on mount when required, compute `secondsRemaining` from `gestureExpiresAt`, set `challengeExpired`, and regenerate without consuming attempts or clearing selected files
- [X] T026 [US2] Integrate `GestureChallengeCard` and the "Generar gesto" action into `src/pages/IdentityVerificationPage.tsx` for the `NO_VERIFICADA` state
- [X] T027 [US2] Update `src/pages/IdentityVerificationPage.test.tsx` for challenge loading, active challenge, expiry and regeneration

**Checkpoint**: US1 and US2 work independently.

---

## Phase 5: User Story 3 — Tres fotos obligatorias con validación previa (Priority: P1)

**Goal**: El Profesional adjunta o captura frente del DNI, dorso del DNI y selfie, con previsualización, reemplazo, eliminación y errores por imagen antes de enviar.

**Independent Test**: Se bloquea el envío y se señala la imagen concreta cuando falta una foto, el formato no es JPG/JPEG/PNG o supera 5 MB; con las tres válidas se habilita un único envío y las fotos se conservan si la red falla antes de procesar.

### Tests for User Story 3

- [X] T028 [P] [US3] Write `src/components/identity/IdentityImageUploader.test.tsx`: three labeled slots, `accept=".jpg,.jpeg,.png,image/jpeg,image/png"`, `capture` when supported, preview, replace, remove, per-image error with `aria-describedby`, and disabled state while submitting
- [X] T029 [P] [US3] Extend `src/pages/IdentityVerificationPage.test.tsx`: missing image blocks submit with the exact image name, invalid format/size blocks locally, three valid files enable submit, and double click sends once
- [X] T030 [P] [US3] Extend `src/hooks/useIdentityVerification.test.ts`: file state set/replace/remove, submit gating, files preserved on `NETWORK_ERROR`/`PROVIDER_UNAVAILABLE`, and files discarded after a processed attempt

### Implementation for User Story 3

- [X] T031 [P] [US3] Create `src/components/identity/IdentityImageUploader.tsx` for one image slot: file input + optional `capture`, Object URL preview, "Reemplazar"/"Quitar", error message tied via `aria-describedby`, and disabled controls while submitting
- [X] T032 [US3] Extend `src/hooks/useIdentityVerification.ts` with `files`, `setFile(kind, file)`, `removeFile(kind)`, local validation via `src/utils/identityImageValidation.ts`, `canSubmit` requiring all three files + valid challenge, and a re-entrancy guard for duplicate submits
- [X] T033 [US3] Render the three uploaders (frente del DNI, dorso del DNI, selfie) and the submit button in `src/pages/IdentityVerificationPage.tsx`; send `gestureCode` from the active challenge
- [X] T034 [US3] Update `src/pages/IdentityVerificationPage.test.tsx` for preview/replace/remove, submit payload, disabled/progress state, and recovery after a network failure without reloading files

**Checkpoint**: US1–US3 work independently; the capture flow is complete except results and privacy hardening.

---

## Phase 6: User Story 4 — Verificación automática y distinción pública (Priority: P1)

**Goal**: Un intento válido pasa la cuenta a "Verificada" de inmediato y el badge "Identidad verificada" aparece en el perfil propio y público.

**Independent Test**: Tras un envío exitoso la pantalla confirma "Verificada" y no ofrece un nuevo trámite; el perfil público muestra el badge sin ninguna imagen del DNI ni selfie.

### Tests for User Story 4

- [X] T035 [P] [US4] Write `src/components/profile/IdentityVerifiedBadge.test.tsx`: renders "Identidad verificada" and `aria-label="Cuenta con identidad verificada"` only when `identityVerified === true`
- [X] T036 [P] [US4] Update `src/components/profile/ProfileHeader.test.tsx` for the badge with `identityVerified` true/false/undefined
- [X] T037 [P] [US4] Update `src/components/profile/ProfessionalProfileCard.test.tsx` for the own-profile badge
- [X] T038 [P] [US4] Write `src/components/identity/IdentityVerificationResult.test.tsx` for the verified result, "Ir a mi perfil" CTA and absence of a new-attempt action

### Implementation for User Story 4

- [X] T039 [P] [US4] Create `src/components/profile/IdentityVerifiedBadge.tsx` with `BadgeCheck`, text "Identidad verificada" and the accessible label
- [X] T040 [P] [US4] Create `src/components/identity/IdentityVerificationResult.tsx` verified view with confirmation and CTA to `/mi-perfil`
- [X] T041 [P] [US4] Add optional `identityVerified?: boolean | null` to `ProfileHeaderProps` and render `IdentityVerifiedBadge` in `src/components/profile/ProfileHeader.tsx`
- [X] T042 [P] [US4] Render `IdentityVerifiedBadge` in `src/components/profile/ProfessionalProfileCard.tsx` when the own profile is verified
- [X] T043 [US4] Pass `profile.identityVerified` from `src/pages/ProfessionalProfilePage.tsx` to `ProfileHeader`
- [X] T044 [P] [US4] Set `identityVerified: true` on the verified fixtures and `false`/`null` on the rest in `src/services/professionalService.mock.ts` and its own-profile response
- [X] T045 [US4] Extend `src/hooks/useIdentityVerification.ts` to map `result === 'VERIFIED'`/`status === 'VERIFICADA'`, refresh status, and block any further submit
- [X] T046 [US4] Render `IdentityVerificationResult` in `src/pages/IdentityVerificationPage.tsx` and hide the capture form when verified
- [X] T047 [US4] Update `src/components/profile/IdentityVerificationSummaryCard.tsx` to show the verified state from `useIdentityVerification`
- [X] T048 [US4] Update `src/pages/IdentityVerificationPage.test.tsx` for the verified result and the removed form

**Checkpoint**: US1–US4 complete; the happy path is end-to-end.

---

## Phase 7: User Story 6 — Privacidad y eliminación de imágenes (Priority: P1)

**Goal**: Las imágenes son privadas, no se publican, no se persisten en el navegador y las previsualizaciones se descartan al reemplazar, quitar, enviar o abandonar.

**Independent Test**: Se recorre el flujo y se comprueba que no hay imágenes en `localStorage`/`sessionStorage`/IndexedDB, que los Object URLs se revocan y que el perfil público solo muestra el badge.

### Tests for User Story 6

- [X] T049 [P] [US6] Write `src/components/identity/IdentityPrivacyNotice.test.tsx` asserting the exact notice about private images, not published, deleted at the end of the process
- [X] T050 [P] [US6] Extend `src/components/identity/IdentityImageUploader.test.tsx` to assert `URL.revokeObjectURL` on replace, remove, submit and unmount
- [X] T051 [P] [US6] Extend `src/services/identityVerificationService.test.ts` and `src/hooks/useIdentityVerification.test.ts` to assert no `localStorage`/`sessionStorage`/IndexedDB writes and no image data in logs
- [X] T052 [P] [US6] Add a privacy assertion to `src/pages/ProfessionalProfilePage.test.tsx` that no DNI/selfie image or process link is rendered

### Implementation for User Story 6

- [X] T053 [P] [US6] Create `src/components/identity/IdentityPrivacyNotice.tsx` with the text from `contracts/identity-verification-ui.md` §3.4
- [X] T054 [US6] Render `IdentityPrivacyNotice` before the submit button in `src/pages/IdentityVerificationPage.tsx` and discard files/previews after any processed attempt
- [X] T055 [US6] Harden `src/components/identity/IdentityImageUploader.tsx` and `src/hooks/useIdentityVerification.ts` to revoke every Object URL on replace/remove/submit/unmount and never write image data or file names to storage or console
- [X] T056 [US6] Update `src/pages/IdentityVerificationPage.test.tsx` for the notice, post-submit preview removal and unmount cleanup

**Checkpoint**: Privacy guarantees are enforced and tested.

---

## Phase 8: User Story 5 — Fallos, intentos y derivación a revisión (Priority: P2)

**Goal**: Cada fallo informa motivo, imagen a corregir e intentos restantes; el tercer fallo o una inconsistencia derivan a "Pendiente de revisión"; una falla transitoria no consume intento.

**Independent Test**: Tres fallos sucesivos muestran 2, 1 y 0 intentos y terminan en revisión; una inconsistencia deriva de inmediato sin consumir intentos; un `503` permite reintentar con las fotos y el gesto conservados.

### Tests for User Story 5

- [X] T057 [P] [US5] Extend `src/hooks/useIdentityVerification.test.ts`: `FAILED` increments attempts and maps `failureReasons`/`imageKind`, `PENDING_REVIEW` derives to review without consuming, `ATTEMPTS_EXHAUSTED` blocks, `PROVIDER_UNAVAILABLE`/`NETWORK_ERROR` preserve files and challenge, `CHALLENGE_*` regenerates
- [X] T058 [P] [US5] Extend `src/components/identity/IdentityVerificationResult.test.tsx` for failed and pending-review views, reasons list, attempts remaining and absence of sensitive document data
- [X] T059 [P] [US5] Extend `src/pages/IdentityVerificationPage.test.tsx` for third failure → pending review, pending-review form block, identity mismatch, expired/reused challenge and retryable provider failure

### Implementation for User Story 5

- [X] T060 [US5] Extend `src/hooks/useIdentityVerification.ts` to map every `IdentityVerificationErrorCode` per `data-model.md` §1.5/§2, associate `imageKind` from the failure reason, refresh real status on uncertain outcomes, and regenerate the challenge after processed failures
- [X] T061 [US5] Extend `src/components/identity/IdentityVerificationResult.tsx` with `FAILED` (reasons, image to fix, attempts remaining) and `PENDING_REVIEW` views
- [X] T062 [US5] Update `src/pages/IdentityVerificationPage.tsx` to block the form in pending/exhausted states, focus the affected uploader on failures, and offer profile/DNI links for `PROFESSIONAL_PROFILE_NOT_FOUND`/`DNI_REQUIRED`
- [X] T063 [US5] Update `src/components/profile/IdentityVerificationSummaryCard.tsx` for the pending/review state and attempts remaining
- [X] T064 [US5] Update `src/pages/MyProfilePage.test.tsx` for the pending state of the summary card

**Checkpoint**: All six user stories are independently functional.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Accesibilidad, responsive, regresión y validación end-to-end.

- [X] T065 [P] Accessibility pass on `src/components/identity/*.tsx` and `src/components/profile/IdentityVerifiedBadge.tsx`: labels, `aria-describedby`, `role="alert"/"status"/"timer"`, focus moved to results, full keyboard navigation, touch targets ≥ 44 px
- [X] T066 [P] Responsive pass on `src/pages/IdentityVerificationPage.tsx`: one column on mobile and two columns (capture + gesture/status) on desktop using existing `brand-*` tokens and grid patterns
- [X] T067 Update any existing tests broken by the new route, action, profile props or fixtures (`src/components/dashboard/DashboardQuickActions.test.tsx`, `src/components/layout/DashboardLayout.test.tsx`, `src/components/profile/ProfileHeader.test.tsx`, `src/components/profile/ProfessionalProfileCard.test.tsx`, `src/pages/MyProfilePage.test.tsx`)
- [X] T068 Run `npm run lint`, `npm run typecheck` and `npm run test` from the repository root defined in `package.json`; fix all failures introduced by the feature
- [ ] T069 Execute the manual scenarios E1–E10 from `specs/38-verificacion-identidad-profesional/quickstart.md` against the mock and the real backend, including privacy checks in DevTools and the public profile
- [X] T070 Final audit of `src/services/identityVerificationService*.ts` and `src/hooks/useIdentityVerification.ts`: no `any`, no absolute URLs, no image persistence/logging, admin review UI absent, and 120 s timeout untouched

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: starts immediately; T001–T003 can run in parallel.
- **Foundational (Phase 2)**: depends on Setup; **blocks all user stories**.
- **User Stories (Phases 3–8)**: depend on Foundational.
  - US1 is the MVP and should be completed first.
  - US2, US3, US4 and US6 build on the page/hook but remain independently testable.
  - US5 (P2) depends on the result/error surfaces from US3/US4 and is delivered last.
- **Polish (Phase 9)**: depends on all desired stories.

### User Story Dependencies

- **US1 (P1)**: no story dependencies.
- **US2 (P1)**: needs the US1 page shell for visual integration; the card and hook logic are independent.
- **US3 (P1)**: needs the US1 page shell; uploaders and validation are independent.
- **US4 (P1)**: needs the US3 submit flow for the verified result and touches profile components independently.
- **US6 (P1)**: needs US3 uploaders and US4 public profile; hardens them.
- **US5 (P2)**: needs US3/US4 error and result surfaces.

### Within Each User Story

- Tests first and failing (T012–T013, T022–T023, T028–T030, T035–T038, T049–T052, T057–T059).
- Components/models before page integration.
- Service/hook changes before page wiring.
- Story complete and validated before moving to the next priority.

### Parallel Opportunities

- Setup: T001, T002, T003.
- Foundational: T004, T005, T006 in parallel; then T008, T009, T010 in parallel; T007 before T011.
- US1: T012+T013, T014+T015, T018+T019.
- US2: T022+T023, then T024.
- US3: T028+T029+T030, then T031.
- US4: T035–T038, T039–T042, T044 in parallel.
- US6: T049–T052, then T053.
- US5: T057–T059, then T060–T061.

---

## Parallel Example: User Story 1

```bash
# Tests first (different files):
Task: "Write src/pages/IdentityVerificationPage.test.tsx (T012)"
Task: "Write src/components/profile/IdentityVerificationSummaryCard.test.tsx (T013)"

# Independent components and entry points:
Task: "Create src/components/identity/IdentityVerificationStatusCard.tsx (T014)"
Task: "Create src/components/profile/IdentityVerificationSummaryCard.tsx (T015)"
Task: "Add quick action in src/components/dashboard/DashboardQuickActions.tsx (T018)"
Task: "Add sidebar item in src/components/layout/FloatingSidebar.tsx (T019)"
```

## Parallel Example: User Story 4

```bash
Task: "Write src/components/profile/IdentityVerifiedBadge.test.tsx (T035)"
Task: "Update src/components/profile/ProfileHeader.test.tsx (T036)"
Task: "Update src/components/profile/ProfessionalProfileCard.test.tsx (T037)"
Task: "Write src/components/identity/IdentityVerificationResult.test.tsx (T038)"
Task: "Create src/components/profile/IdentityVerifiedBadge.tsx (T039)"
Task: "Create src/components/identity/IdentityVerificationResult.tsx (T040)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (blocks everything).
3. Complete Phase 3: US1.
4. **STOP and VALIDATE**: access from dashboard, profile and sidebar; correct status and attempts; role restrictions.
5. Deploy/demo if ready.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. US1 → acceso y estado (MVP).
3. US2 → desafío de gesto.
4. US3 → captura y validación local.
5. US4 → resultado verificado y badge público.
6. US6 → privacidad y limpieza de previsualizaciones.
7. US5 → fallos, intentos y revisión.
8. Polish → accesibilidad, responsive, regresión y quickstart.

### Parallel Team Strategy

1. El equipo completa Setup + Foundational.
2. Luego:
   - Dev A: US1 (MVP) y luego US5.
   - Dev B: US2 y US3.
   - Dev C: US4 y US6.
3. Integrar y ejecutar `lint`/`typecheck`/`test` al cierre de cada historia.

---

## Notes

- `[P]` = archivos distintos y sin dependencias pendientes.
- Cada historia debe poder validarse sola con el mock (`VITE_ENABLE_MOCK_API=true`).
- No implementar la UI de administración: está fuera de alcance.
- No persistir imágenes ni datos de verificación en storage; no loguear archivos.
- Mantener el timeout de 120 s de `apiClient`.
- Commit después de cada tarea o grupo lógico.

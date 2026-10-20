# Tasks: Registro de Clientes en Frontend

**Input**: Design documents from `/specs/01-registro-de-cuenta-para-cliente/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/auth-api.ts](./contracts/auth-api.ts), [contracts/ui-contracts.md](./contracts/ui-contracts.md), [quickstart.md](./quickstart.md)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story in priority order (P1 → P2 → P3).

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no blocking dependencies)
- **[Story]**: Mapped user story (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Exact file paths included in every task description

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Base styling, fonts and environment configuration required by all user stories

- [x] T001 Ensure environment variables `VITE_API_BASE_URL` and `VITE_GOOGLE_CLIENT_ID` are defined in `.env.example`
- [x] T002 [P] Configure CSS variables and tokens from `docs/ui-reference/base.html` (`--cred: #178052`, `--credd: #11663F`, `--ctint: #E6F4EC`, `--cdeep: #11663F`, `--card: #ffffff`, `--line: #E2E9F0`, `--ink: #2B3137`, `--muted: #5C6670`) and Google fonts `Poppins` (500, 600, 700) and `Figtree` (400, 600, 700) in `src/index.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core DTO types and API client service that MUST be in place before implementing user stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T003 [P] Verify and finalize TypeScript DTO interfaces and types matching `altoque_backend:dev` in `src/types/auth.ts` (`RegisterClientRequest`, `RegisterClientResponse`, `RegisterGoogleRequest`, `RegisterGoogleResponse`, `VerifyEmailRequest`, `VerifyEmailResponse`, `ResendVerificationRequest`, `ResendVerificationResponse`, `ApiErrorResponse`, `AuthErrorCode`, and `hasResendVerificationAvailable`)
- [x] T004 Implement API authentication client service in `src/services/authService.ts` providing `registerClient`, `registerWithGoogle`, `verifyEmail`, and `resendVerification` using `src/services/apiClient.ts`
- [x] T005 [P] Unit tests for auth client service in `src/services/authService.test.ts` validating successful responses and error mapping

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Registro con Correo y Contraseña (Priority: P1) 🎯 MVP

**Goal**: Permitir al nuevo cliente acceder al formulario en `/registro/cliente`, validar campos en tiempo real (con checklist dinámico de contraseña), enviar el formulario a `POST /api/v1/register` y visualizar la pantalla de confirmación informando el envío del correo de verificación.

**Independent Test**: Navegar a `/registro/cliente`, completar Nombre (mínimo 2 caracteres), Email (formato válido) y Contraseña (8-20 caracteres, mayúscula, minúscula, caracteres `/ # $ %`), presionar "Crear cuenta", verificar spinner y deshabilitación de botón, y observar la transición a la vista de confirmación informando revisar el correo.

### Tests for User Story 1 ⚠️

- [x] T006 [P] [US1] Unit test for password requirement list in `src/components/auth/PasswordRequirementList.test.tsx` verifying reactive states for length 8-20, uppercase, lowercase, and allowed symbols `/ # $ %`
- [x] T007 [P] [US1] Component tests for client registration form in `src/components/auth/ClientRegisterForm.test.tsx` testing validation errors on empty fields, invalid email, non-compliant password, loading states, and submit callback
- [x] T008 [P] [US1] Integration tests for registration page in `src/pages/ClientRegisterPage.test.tsx` verifying successful submission and transition to verification notice

### Implementation for User Story 1

- [x] T009 [P] [US1] Implement interactive password checklist component in `src/components/auth/PasswordRequirementList.tsx` evaluating rules: length 8-20 (`p.length >= 8 && p.length <= 20`), uppercase (`/[A-Z]/.test(p)`), lowercase (`/[a-z]/.test(p)`), and allowed special characters exclusively `/ # $ %` (`/^[A-Za-z0-9/#$%]+$/.test(p)`)
- [x] T010 [P] [US1] Implement post-registration confirmation view in `src/components/auth/VerificationNotice.tsx` showing check icon, instructions to check email inbox, and back to login link using styles from `docs/ui-reference/base.html`
- [x] T011 [US1] Implement client registration form in `src/components/auth/ClientRegisterForm.tsx` with classes from `docs/ui-reference/base.html` (`.fl`, `.f`, `.go`, `.err`, `.showpw`, `.or`, `.gbtn`), controlled inputs for `full_name`, `email`, `password`, toggle for password visibility, and client-side validation
- [x] T012 [US1] Implement client registration page in `src/pages/ClientRegisterPage.tsx` using layout from `docs/ui-reference/base.html` (`.wrap`, `.reg-lay`, `.reg-info` with Cliente badge and bullet list, `.card-wrap` with `.peek svg` and `.card`), integrating `ClientRegisterForm` and transitioning to `VerificationNotice` on success
- [x] T013 [US1] Update top navigation bar in `src/components/layout/Header.tsx` adding prominent link "Crear cuenta" pointing to `/registro/cliente`
- [x] T014 [US1] Register route `/registro/cliente` rendering `ClientRegisterPage` in `src/App.tsx`

**Checkpoint**: User Story 1 is fully functional and delivers an independently testable MVP.

---

## Phase 4: User Story 2 - Manejo de Cuentas Existentes y Reenvío de Verificación (Priority: P2)

**Goal**: Manejar respuestas HTTP 409 (`code: "EMAIL_ALREADY_REGISTERED"`) del backend; si el error incluye `resend_verification: "true"` en `fields`, mostrar mensaje explicativo y botón para reenviar correo de verificación mediante `POST /api/v1/resend-verification`, gestionando tasa límite (HTTP 429).

**Independent Test**: Simular respuesta 409 con `resend_verification: "true"` al registrarse; verificar que aparece el botón "Reenviar verificación", hacer clic, verificar que se despacha la petición y se muestra confirmación de reenvío; en caso de 429, advertir límite de intentos.

### Tests for User Story 2 ⚠️

- [x] T015 [P] [US2] Unit test for conflict and resend logic in `src/components/auth/ClientRegisterForm.test.tsx` verifying rendering of "Reenviar verificación" button on 409 with `resend_verification: "true"`, dispatching resend request, and handling 429 rate limit

### Implementation for User Story 2

- [x] T016 [US2] Update `ClientRegisterForm.tsx` in `src/components/auth/ClientRegisterForm.tsx` to inspect `ApiErrorResponse` using `hasResendVerificationAvailable(error)`, render informative warning banner and "Reenviar verificación" button, and handle cooldown timer/state
- [x] T017 [US2] Update `VerificationNotice.tsx` in `src/components/auth/VerificationNotice.tsx` to support resending verification email directly from the notice view with loading indicator and rate limit feedback

**Checkpoint**: User Story 2 is fully functional; existing unverified accounts can resend their verification link seamlessly.

---

## Phase 5: User Story 3 - Registro Rápido con Google OAuth (Priority: P2)

**Goal**: Integrar botón "Registrarme con Google" en el formulario de cliente; al obtener el `id_token` de Google, enviar a `POST /api/v1/register/google`, recibir token de sesión (`access_token`), guardarlo en `localStorage` con `setAuthToken` y navegar automáticamente a la página principal `/` como usuario autenticado.

**Independent Test**: Hacer clic en "Registrarme con Google" en `/registro/cliente`; tras autorizar, recibir respuesta 201 con `access_token`, verificar que se almacena el token en `localStorage` y se redirige a `/` mostrando el nombre y foto de perfil del usuario; si `VITE_GOOGLE_CLIENT_ID` no está configurado, mostrar mensaje descriptivo sin error no controlado.

### Tests for User Story 3 ⚠️

- [x] T018 [P] [US3] Unit test for Google OAuth registration flow in `src/components/auth/ClientRegisterForm.test.tsx` verifying Google token callback, handling backend 201 response, session storage, and 503 unconfigured warning

### Implementation for User Story 3

- [x] T019 [US3] Integrate Google Identity Services button and script loader in `src/components/auth/ClientRegisterForm.tsx` using `VITE_GOOGLE_CLIENT_ID`, rendering official Google button `.gbtn` from `docs/ui-reference/base.html`, and handling token callback
- [x] T020 [US3] Connect Google registration dispatch in `src/pages/ClientRegisterPage.tsx`, invoking `authService.registerWithGoogle`, storing session via `setAuthToken`, and navigating to home `/` upon success

**Checkpoint**: User Stories 1, 2 y 3 funcionan de manera autónoma e integrada.

---

## Phase 6: User Story 4 - Activación de Cuenta vía Enlace (Priority: P3)

**Goal**: Proveer la pantalla en `/verificar-cuenta` para procesar el token que llega en la URL (`?token=<token>`), llamando a `POST /api/v1/verify`; ante respuesta 200, recibir `accessToken`, guardarlo en `localStorage` con `setAuthToken` y mostrar pantalla de cuenta activada con botón para continuar a la aplicación; ante token inválido o expirado (410 `TOKEN_EXPIRED`), mostrar error y opción de reenvío.

**Independent Test**: Navegar a `/verificar-cuenta?token=valid-token`; verificar que se despacha `POST /api/v1/verify`, se recibe `accessToken`, se guarda el token y se muestra pantalla de confirmación exitosa; navegar con token inválido o expirado y verificar mensaje de error explicativo.

### Tests for User Story 4 ⚠️

- [x] T021 [P] [US4] Component and integration test for verification page in `src/pages/VerifyAccountPage.test.tsx` verifying automatic token dispatch on mount, success state with `accessToken` storage, 410 expired token state, and resend option

### Implementation for User Story 4

- [x] T022 [US4] Implement account verification page in `src/pages/VerifyAccountPage.tsx` using card layout from `docs/ui-reference/base.html`, extracting `token` query param, calling `authService.verifyEmail`, saving `accessToken` via `setAuthToken` on 200, and handling 400/410 errors with resend option
- [x] T023 [US4] Register route `/verificar-cuenta` in `src/App.tsx` rendering `VerifyAccountPage`

**Checkpoint**: Todas las historias de usuario (US1 a US4) están completadas y testeadas de forma independiente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificación integral de calidad, accesibilidad y fidelidad visual

- [x] T024 [P] Verify responsive layout at 1100px and mobile breakpoints in `src/pages/ClientRegisterPage.tsx` and `src/pages/VerifyAccountPage.tsx` ensuring 1:1 match with media queries in `docs/ui-reference/base.html`
- [x] T025 [P] Verify keyboard accessibility, ARIA attributes (`role="alert"`, `aria-describedby`, `aria-invalid`), and focus-visible outlines in `src/components/auth/ClientRegisterForm.tsx`
- [x] T026 Execute complete automated test suite (`npm run test`) and type check (`npx tsc --noEmit`) to ensure zero regressions across the project
- [x] T027 Validate full end-to-end scenarios per `specs/01-registro-de-cuenta-para-cliente/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    Setup["Phase 1: Setup (T001-T002)"] --> Foundational["Phase 2: Foundational (T003-T005)"]
    Foundational --> US1["Phase 3: User Story 1 - Email/Password Registration (T006-T014) 🎯 MVP"]
    US1 --> US2["Phase 4: User Story 2 - Conflict & Resend (T015-T017)"]
    US1 --> US3["Phase 5: User Story 3 - Google OAuth Registration (T018-T020)"]
    Foundational --> US4["Phase 6: User Story 4 - Link Verification (T021-T023)"]
    US2 --> Polish["Phase 7: Polish & Validation (T024-T027)"]
    US3 --> Polish
    US4 --> Polish
```

### User Story Dependencies

- **US1 (P1)**: Depends only on Foundational (Phase 2). Delivers standalone MVP.
- **US2 (P2)**: Depends on US1 form components; enhances conflict handling and resend capabilities.
- **US3 (P2)**: Depends on US1 form components; adds alternative Google OAuth path.
- **US4 (P3)**: Depends on Foundational (Phase 2) service; independent verification page.
- **Polish (Phase 7)**: Depends on completion of all stories.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001, T002)
2. Complete Phase 2: Foundational (T003, T004, T005)
3. Complete Phase 3: User Story 1 (T006 to T014)
4. **VALIDATE MVP**: Register a client via email/password, verify client-side password checklist, confirm backend 201 and verification notice view.

### Incremental Delivery

1. Setup + Foundational → Base types, service and design tokens ready.
2. Add US1 → Complete email/password registration flow (MVP).
3. Add US2 → Handle duplicate email conflicts and resend verification.
4. Add US3 → Google OAuth one-click registration with auto-login.
5. Add US4 → Email token verification screen with auto-login.
6. Polish → Responsive adjustments, accessibility checks, quickstart validation.

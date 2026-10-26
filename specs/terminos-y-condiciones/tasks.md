# Tasks: Implementación de Términos y Condiciones y Validación en Registros

**Input**: Design documents from `/specs/terminos-y-condiciones/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are included as explicitly specified in the acceptance criteria and technical tasks.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single React frontend project under `src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Definir constantes y rutas base compartidas

- [X] T001 Define constant `TERMS_AND_CONDITIONS_PATH` in `src/constants/routes.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Componente base de casilla de verificación con hipervínculo en nueva pestaña

**⚠️ CRITICAL**: El componente `TermsCheckbox` debe estar creado y probado antes de integrarlo en los formularios de registro

- [X] T002 [P] Create reusable `TermsCheckbox` component with `target="_blank"` link in `src/components/auth/TermsCheckbox.tsx`
- [X] T003 [P] Create unit tests for `TermsCheckbox` in `src/components/auth/TermsCheckbox.test.tsx`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Aceptación Obligatoria en Formularios de Registro (Priority: P1) 🎯 MVP

**Goal**: Bloquear el botón de envío en los formularios de registro de Clientes y Profesionales hasta marcar obligatoriamente la casilla de Términos y Condiciones, abriendo el documento en nueva pestaña (`target="_blank"`) para preservar los datos completados.

**Independent Test**: En `/registro/cliente` y `/registro/profesional`, completar campos válidos y comprobar que el botón de envío permanece deshabilitado hasta marcar la casilla de Términos y Condiciones, y que hacer clic en el enlace abre la vista legal en nueva pestaña sin perder datos.

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T004 [P] [US1] Add unit tests for terms acceptance and submit button blocking in `src/components/auth/ClientRegisterForm.test.tsx`
- [X] T005 [P] [US1] Add unit tests for terms acceptance in professional confirmation step in `src/components/auth/professional/ProfessionalDeclarationStep.test.tsx`
- [X] T006 [P] [US1] Add integration test for submit button disabled state in `src/pages/ClientRegisterPage.test.tsx`
- [X] T007 [P] [US1] Add integration test for professional registration submission disabled state in `src/pages/ProfessionalRegisterPage.test.tsx`

### Implementation for User Story 1

- [X] T008 [US1] Integrate `TermsCheckbox` and terms acceptance state validation in `src/components/auth/ClientRegisterForm.tsx`
- [X] T009 [US1] Integrate `TermsCheckbox` and acceptance validation in `src/components/auth/professional/ProfessionalDeclarationStep.tsx`
- [X] T010 [US1] Connect terms acceptance state in `src/components/auth/professional/ProfessionalRegistrationFlow.tsx`

**Checkpoint**: At this point, User Story 1 is fully functional and testable independently (MVP ready)

---

## Phase 4: User Story 2 - Consulta de la Vista de Términos y Condiciones (Priority: P1)

**Goal**: Exponer la vista pública `/terminos-y-condiciones` con el contenido legal estructurado (normas de uso, responsabilidades, relación entre partes, tratamiento de datos y deslinde de responsabilidades), accesible para usuarios anónimos y autenticados.

**Independent Test**: Navegar directamente a `/terminos-y-condiciones` con y sin sesión activa, verificando que la página carga de inmediato y renderiza todas las secciones legales con estilos institucionales.

### Tests for User Story 2 ⚠️

- [X] T011 [P] [US2] Create component tests for legal document rendering and accessibility in `src/pages/TermsAndConditionsPage.test.tsx`

### Implementation for User Story 2

- [X] T012 [P] [US2] Implement legal document content and layout in `src/pages/TermsAndConditionsPage.tsx`
- [X] T013 [US2] Register public route `/terminos-y-condiciones` in `src/App.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 are functional independently

---

## Phase 5: User Story 3 - Enlace Accesible en Pies de Página (Priority: P2)

**Goal**: Incorporar el enlace directo a "Términos y Condiciones" en el pie de página de la página de inicio pública y en el pie de página del panel privado (`/dashboard`).

**Independent Test**: Inspeccionar el pie de página tanto en la página pública de inicio como dentro de `/dashboard`, verificando la presencia del enlace interactivo y su navegación a `/terminos-y-condiciones`.

### Tests for User Story 3 ⚠️

- [X] T014 [P] [US3] Create unit tests for Footer link rendering in `src/components/layout/Footer.test.tsx`

### Implementation for User Story 3

- [X] T015 [US3] Update `src/components/layout/Footer.tsx` with link to `TERMS_AND_CONDITIONS_PATH`
- [X] T016 [US3] Integrate `Footer` component into private panel layout in `src/components/layout/DashboardLayout.tsx`

**Checkpoint**: All user stories are now independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validación integral de diseño y pruebas manuales

- [X] T017 [P] Verify responsive layout across mobile and desktop breakpoints for `/terminos-y-condiciones` in `src/pages/TermsAndConditionsPage.tsx`
- [X] T018 Execute validation scenarios according to `specs/terminos-y-condiciones/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sin dependencias - comienza de inmediato
- **Foundational (Phase 2)**: Depende de Phase 1 - BLOQUEA las tareas de User Story 1
- **User Story 1 (Phase 3)**: Depende de Phase 2 (`TermsCheckbox`)
- **User Story 2 (Phase 4)**: Depende de Phase 1 (`TERMS_AND_CONDITIONS_PATH`) y puede ejecutarse en paralelo con US1
- **User Story 3 (Phase 5)**: Depende de Phase 1 (`TERMS_AND_CONDITIONS_PATH`) y puede ejecutarse en paralelo con US1 y US2
- **Polish (Phase 6)**: Depende de que US1, US2 y US3 estén implementadas

### User Story Dependencies

- **User Story 1 (P1)**: Requiere `TermsCheckbox` de Phase 2.
- **User Story 2 (P1)**: Requiere `TERMS_AND_CONDITIONS_PATH` de Phase 1. Independiente de US1 y US3.
- **User Story 3 (P2)**: Requiere `TERMS_AND_CONDITIONS_PATH` de Phase 1. Independiente de US1 y US2.

### Parallel Opportunities

- `T002` y `T003` pueden desarrollarse en paralelo en Phase 2.
- Las pruebas `T004`, `T005`, `T006`, `T007` pueden ejecutarse/desarrollarse en paralelo.
- La implementación de User Story 2 (`T011`, `T012`, `T013`) puede desarrollarse en paralelo con User Story 1 (`T008`, `T009`, `T010`).
- Las pruebas e implementación de User Story 3 (`T014`, `T015`, `T016`) pueden ejecutarse en paralelo.

---

## Parallel Example: User Story 1

```bash
# Escribir tests para registro de cliente y profesional en paralelo:
Task: "Add unit tests for terms acceptance in src/components/auth/ClientRegisterForm.test.tsx"
Task: "Add unit tests for terms acceptance in src/components/auth/professional/ProfessionalDeclarationStep.test.tsx"
Task: "Add integration test for submit button disabled state in src/pages/ClientRegisterPage.test.tsx"
Task: "Add integration test for professional registration submission disabled state in src/pages/ProfessionalRegisterPage.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1: Setup (`TERMS_AND_CONDITIONS_PATH`).
2. Completar Phase 2: Foundational (`TermsCheckbox`).
3. Completar Phase 3: User Story 1 (Validación y bloqueo de botón en registros de Cliente y Profesional).
4. **Validación MVP**: Verificar que los formularios bloquean el envío si no se aceptan los términos.

### Incremental Delivery

1. Setup + Foundational → Componente `TermsCheckbox` listo.
2. User Story 1 → Formularios de registro protegidos con validación obligatoria (MVP).
3. User Story 2 → Vista dedicada `/terminos-y-condiciones` disponible con texto legal completo.
4. User Story 3 → Enlaces accesibles desde el Footer público y el Footer del panel privado.
5. Polish → Verificación responsiva y ejecución de la guía de quickstart.

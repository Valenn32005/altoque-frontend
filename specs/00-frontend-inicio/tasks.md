# Implementation Tasks: Inicialización del Proyecto Frontend AlToque

**Feature**: `00-frontend-inicio` | **Branch**: `00-frontend-inicio` | **Date**: 2026-10-15  
**Spec**: [specs/00-frontend-inicio/spec.md](spec.md) | **Plan**: [specs/00-frontend-inicio/plan.md](plan.md)  
**Data Model**: [specs/00-frontend-inicio/data-model.md](data-model.md) | **Contracts**: [specs/00-frontend-inicio/contracts/](contracts/)  

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización del proyecto, dependencias base y configuración de herramientas de desarrollo.

- [x] T001 Initialize React 18 and TypeScript project with npm and Vite in package.json and index.html
- [x] T002 [P] Configure strict TypeScript compiler options in tsconfig.json and tsconfig.node.json
- [x] T003 [P] Configure Tailwind CSS 3 and PostCSS with Autoprefixer in tailwind.config.js and postcss.config.js
- [x] T004 [P] Configure ESLint and Prettier for React 18 and TypeScript in .eslintrc.cjs and .prettierrc
- [x] T005 [P] Configure Vitest and React Testing Library setup in vite.config.ts and src/test/setup.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestructura central que DEBE estar completa antes de implementar cualquier historia de usuario.

**⚠️ CRITICAL**: Ninguna tarea de historia de usuario puede comenzar hasta completar esta fase.

- [x] T006 Setup environment variables template in .env.example defining VITE_API_BASE_URL=http://localhost:8080, VITE_APP_TITLE, and VITE_ENABLE_MOCK_API
- [x] T007 [P] Create TypeScript DTO interfaces HealthResponse ('status': 'UP'|'DOWN', 'timestamp': ISO-8601 UTC string, 'version': string, 'components': Record<string, ComponentHealth>) and ComponentHealth in src/types/health.ts
- [x] T008 [P] Implement centralized Axios client instance with baseURL from import.meta.env.VITE_API_BASE_URL and timeout in src/services/apiClient.ts
- [x] T009 [P] Setup global CSS stylesheet importing Tailwind directives @tailwind base, @tailwind components, @tailwind utilities in src/index.css
- [x] T010 Create base HTML shell and root mounting point in index.html and application entry script in src/main.tsx

**Checkpoint**: Base foundational completa. Las historias de usuario pueden desarrollarse de forma independiente.

---

## Phase 3: User Story 1 - Levantamiento local con un solo comando (Priority: P1) 🎯 MVP

**Goal**: Permitir que cualquier desarrollador clone el proyecto, ejecute `npm run dev` y visualice la aplicación en `http://localhost:5173/` en menos de 3 segundos sin errores de compilación.

**Independent Test**: Ejecutar `npm run dev`, abrir `http://localhost:5173/` en el navegador y comprobar que renderiza la estructura principal con Tailwind CSS aplicado correctamente.

### Tests for User Story 1
- [x] T011 [P] [US1] Unit test for initial application root rendering in src/App.test.tsx

### Implementation for User Story 1
- [x] T012 [P] [US1] Create atomic Button component with variant and size props in src/components/ui/Button.tsx
- [x] T013 [P] [US1] Create layout Header component with AlToque branding in src/components/layout/Header.tsx
- [x] T014 [P] [US1] Create layout Footer component in src/components/layout/Footer.tsx
- [x] T015 [US1] Implement main App component integrating Header, Footer, and responsive container in src/App.tsx
- [x] T016 [US1] Verify development and build scripts execute cleanly in package.json

**Checkpoint**: User Story 1 completada y testeable de forma independiente (MVP alcanzado).

---

## Phase 4: User Story 2 - Verificación de conectividad con Backend vía Health Check (Priority: P1)

**Goal**: Vista inicial que consulta `/api/v1/health` mediante `healthService`, gestiona estados reactivos (`loading`, `data`, `error`) y muestra tarjetas visuales de diagnóstico de backend y PostgreSQL.

**Independent Test**: Iniciar frontend con backend activo: visualiza tarjetas verdes ("Sistema Operativo", PostgreSQL UP). Iniciar frontend sin backend: visualiza banner amigable de error de conexión con botón de reintento sin excepciones en consola.

### Tests for User Story 2
- [x] T017 [P] [US2] Contract and unit test for healthService.getHealthStatus() in src/services/health.test.ts
- [x] T018 [P] [US2] Unit test for StatusBadge and HealthStatusCard components in src/components/ui/HealthStatusCard.test.tsx

### Implementation for User Story 2
- [x] T019 [P] [US2] Create visual StatusBadge component for 'UP' and 'DOWN' statuses in src/components/ui/StatusBadge.tsx
- [x] T020 [P] [US2] Create HealthStatusCard component displaying subsystem diagnostics in src/components/ui/HealthStatusCard.tsx
- [x] T021 [US2] Implement healthService with getHealthStatus() method calling /api/v1/health using apiClient in src/services/health.ts
- [x] T022 [US2] Implement useHealthCheck custom hook managing HealthCheckUIState (isLoading, data, errorMessage, lastCheckedAt) and retry in src/hooks/useHealthCheck.ts
- [x] T023 [US2] Implement HomePage view displaying AlToque welcome hero and live health diagnostic cards in src/pages/HomePage.tsx
- [x] T024 [US2] Integrate HomePage into src/App.tsx and verify reactive state transitions

**Checkpoint**: User Stories 1 y 2 operativas e integradas.

---

## Phase 5: User Story 3 - Estructura base modular y configuración por variables de entorno (Priority: P2)

**Goal**: Garantizar separación estricta entre UI y servicios, ausencia de tipos `any`, resolución dinámica de `.env` y configuración de aliases de paths.

**Independent Test**: Modificar `VITE_API_BASE_URL` en `.env` y constatar que las peticiones se redirigen a la nueva URL sin tocar código fuente; ejecutar `npm run typecheck` con cero errores.

### Tests for User Story 3
- [x] T025 [P] [US3] Unit test validating environment variable loading and apiClient baseURL configuration in src/services/apiClient.test.ts

### Implementation for User Story 3
- [x] T026 [P] [US3] Configure path aliases (@/components, @/services, @/types, @/hooks) in vite.config.ts and tsconfig.json
- [x] T027 [US3] Add npm scripts typecheck (tsc --noEmit) and lint (eslint . --ext ts,tsx) in package.json
- [x] T028 [US3] Audit codebase to enforce strict typing without any across all files in src/

**Checkpoint**: Arquitectura limpia y gobernanza constitucional verificada.

---

## Phase 6: User Story 4 - Guía de puesta en marcha en README (Priority: P2)

**Goal**: Documentación paso a paso en `README.md` que permita a cualquier integrante del equipo clonar, configurar variables de entorno, instalar dependencias y levantar el proyecto sin asistencia externa.

**Independent Test**: Seguir las instrucciones del `README.md` desde una terminal limpia y verificar que el flujo de arranque funciona al primer intento.

### Implementation for User Story 4
- [x] T029 [US4] Update README.md with frontend tech stack details, Node.js and npm prerequisites, environment setup with .env.example, and command reference (npm run dev, build, test, lint)

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Mejoras transversales de empaquetado, exclusión y validación integral.

- [x] T030 [P] Setup optional Dockerfile for multi-stage build (Node build to Nginx alpine) in Dockerfile and docker-compose.yml
- [x] T031 [P] Configure .gitignore ensuring node_modules, dist, .env, and editor files are properly excluded in .gitignore
- [x] T032 Execute end-to-end validation scenarios documented in specs/00-frontend-inicio/quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sin dependencias previas - puede iniciarse de inmediato.
- **Foundational (Phase 2)**: Depende de Phase 1 (Setup) - **BLOQUEA** todas las historias de usuario.
- **User Story 1 (Phase 3 - P1)**: Depende de Phase 2. No tiene dependencias de otras historias (MVP).
- **User Story 2 (Phase 4 - P1)**: Depende de Phase 2 y consume componentes de Phase 3 (`App.tsx`).
- **User Story 3 (Phase 5 - P2)**: Depende de Phase 2; audita y optimiza configuraciones transversales.
- **User Story 4 (Phase 6 - P2)**: Depende de la estabilización de los comandos en historias previas.
- **Polish (Phase 7)**: Depende de la finalización de las historias de usuario.

### User Story Dependencies

```mermaid
graph TD
    P1[Phase 1: Setup] --> P2[Phase 2: Foundational]
    P2 --> US1[Phase 3: US1 - Local Dev MVP]
    P2 --> US2[Phase 4: US2 - Health Check & Diagnostics]
    US1 --> US2
    P2 --> US3[Phase 5: US3 - Modular Structure & Envs]
    US1 --> US4[Phase 6: US4 - README Documentation]
    US2 --> Polish[Phase 7: Polish & Quickstart]
    US3 --> Polish
    US4 --> Polish
```

---

## Parallel Execution Examples

### User Story 1 (Parallel Opportunities)
```bash
# Tareas de componentes atómicos y layout en paralelo:
Task: "T012 [P] [US1] Create atomic Button component with variant and size props in src/components/ui/Button.tsx"
Task: "T013 [P] [US1] Create layout Header component with AlToque branding in src/components/layout/Header.tsx"
Task: "T014 [P] [US1] Create layout Footer component in src/components/layout/Footer.tsx"
```

### User Story 2 (Parallel Opportunities)
```bash
# Tests y componentes UI de diagnóstico en paralelo:
Task: "T017 [P] [US2] Contract and unit test for healthService.getHealthStatus() in src/services/health.test.ts"
Task: "T018 [P] [US2] Unit test for StatusBadge and HealthStatusCard components in src/components/ui/HealthStatusCard.test.tsx"
Task: "T019 [P] [US2] Create visual StatusBadge component for 'UP' and 'DOWN' statuses in src/components/ui/StatusBadge.tsx"
Task: "T020 [P] [US2] Create HealthStatusCard component displaying subsystem diagnostics in src/components/ui/HealthStatusCard.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Completar **Phase 1: Setup** (T001 a T005).
2. Completar **Phase 2: Foundational** (T006 a T010).
3. Completar **Phase 3: User Story 1** (T011 a T016).
4. **Validación de Checkpoint**: Ejecutar `npm run dev` y comprobar que la aplicación carga y estiliza correctamente en el navegador. ¡MVP funcional!

### Incremental Delivery
1. Añadir **User Story 2**: Servicios y tarjetas de diagnóstico conectadas al backend `/api/v1/health`.
2. Añadir **User Story 3**: Verificación estricta de tipos TypeScript, aliases y variables de entorno.
3. Añadir **User Story 4**: Actualizar documentación en `README.md`.
4. Ejecutar **Phase 7: Polish** y validación final según `quickstart.md`.

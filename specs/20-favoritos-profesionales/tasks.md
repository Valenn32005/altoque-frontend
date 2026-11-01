---
description: "Task list for frontend implementation of US-20 Guardado de profesionales en Favoritos"
---

# Tasks: Guardado de profesionales en Favoritos (Frontend)

**Input**: Design documents from `specs/20-favoritos-profesionales/` (plan.md, spec.md, data-model.md, contracts/api-contracts.md, quickstart.md)

**Prerequisites**: plan.md, spec.md, data-model.md, contracts/api-contracts.md

**Organization**: Tasks follow the 6 implementation phases established in the implementation plan, grouped to ensure strict decoupling, full type safety, optimistic updates with rollback, role protection, and comprehensive tests.

## Format: `[ID] [P?] [Story] Description with exact file path`

- **[P]**: Can run in parallel (different files, no conflicting dependencies)
- **[Story]**: User story mapping from spec.md ([US1] Perfil Toggle, [US2] Consulta Listado, [US3] Quitar desde Listado)

---

## Phase 1: Tipos y Servicio API (Shared Infrastructure & Contracts)

**Purpose**: Define strict TypeScript DTOs and HTTP client service for the 4 backend endpoints using `apiClient`.

- [X] T001 [P] Create TypeScript interfaces (`FavoriteStatusResponse`, `FavoriteProfessionalItem`, `PaginatedFavoritesResponse`, `FavoriteState`, `FavoritesListState`) with zero `any` in `src/types/favorites.ts`
- [X] T002 [P] Create unit test suite mocking `apiClient` for all 4 favorites endpoints in `src/services/favoritesService.test.ts`
- [X] T003 Implement `favoritesService` (`checkIsFavorite`, `addFavorite`, `removeFavorite`, `getFavorites`) consuming `apiClient` in `src/services/favoritesService.ts`

---

## Phase 2: Foundational & Hook useFavorite (Optimistic Update & Rollback)

**Purpose**: Core state management hook for toggling favorites with optimistic update, immediate visual response, double-click prevention (`isToggling`), and automatic rollback on failure.

- [X] T004 [P] Create unit tests for `useFavorite` testing initial fetch, optimistic toggle, concurrent click blocking, error rollback, and non-CLIENT role protection in `src/hooks/useFavorite.test.ts`
- [X] T005 Implement `useFavorite` custom hook with optimistic update, rollback on rejection, `isToggling` guard, and role check via `useAuth` in `src/hooks/useFavorite.ts`

---

## Phase 3: User Story 1 - Alternar favorito desde el perfil público del profesional (Priority: P1) 🎯 MVP

**Goal**: Permitir al cliente autenticado alternar el estado de favorito desde el perfil público del profesional con feedback instantáneo (<100ms) y botón deshabilitado durante el procesamiento.

**Independent Test**: Navegar al perfil público de un profesional (`/profesionales/:id`) con sesión de cliente activa: hacer clic en el botón de favorito y comprobar cambio visual instantáneo (ícono lleno `fill-brand-red`), persistencia en backend (PUT 204), deshabilitación mientras procesa, y rollback a inactivo ante corte de red.

### Tests for User Story 1
- [X] T006 [P] [US1] Create unit tests for `FavoriteButton` verifying render states (active, inactive, toggling, unauthenticated redirect) and accessibility in `src/components/profile/FavoriteButton.test.tsx`
- [X] T007 [P] [US1] Create integration test verifying favorite button rendering and interaction inside the public professional profile in `src/pages/ProfessionalProfilePage.test.tsx`

### Implementation for User Story 1
- [X] T008 [US1] Create `FavoriteButton` component with Lucide `Heart` icon, brand colors (`fill-brand-red`, `hover:bg-brand-red-tint`), ARIA attributes (`aria-pressed`, `aria-label`), and non-CLIENT/unauthenticated redirection handling in `src/components/profile/FavoriteButton.tsx`
- [X] T009 [US1] Integrate `FavoriteButton` into `ProfileHeader` alongside professional header details in `src/components/profile/ProfileHeader.tsx`
- [X] T010 [US1] Pass `professionalId` and favorite handler props from `ProfessionalProfilePage` into `ProfileHeader` in `src/pages/ProfessionalProfilePage.tsx`

**Checkpoint**: User Story 1 (MVP) is fully functional and testable independently.

---

## Phase 4: User Story 2 & 3 - Hook useFavoritesList, Vista MyFavoritesPage y FavoriteCard (Priority: P2 & P3)

**Goal**: Permitir al cliente consultar su lista paginada de favoritos con soporte de estados (loading, empty, error) y quitar profesionales directamente desde cada tarjeta con remoción optimista.

**Independent Test**: Navegar a `/mis-favoritos` con sesión de cliente: comprobar que se listen las tarjetas con foto, nombre, oficios y botón quitar. Verificar estado vacío cuando no haya favoritos. Al pulsar "Quitar", verificar remoción optimista inmediata de la tarjeta en pantalla.

### Tests for User Story 2 & 3
- [X] T011 [P] [US2] Create unit tests for `useFavoritesList` verifying pagination fetching, page transitions, loading/error states, and optimistic removal in `src/hooks/useFavoritesList.test.ts`
- [X] T012 [P] [US3] Create unit tests for `FavoriteCard` testing render data, navigation link to profile, and remove action trigger in `src/components/favorites/FavoriteCard.test.tsx`
- [X] T013 [P] [US2] Create integration tests for `MyFavoritesPage` validating loading skeletons, empty state with CTA to `/buscar`, error state with retry button, and card rendering in `src/pages/MyFavoritesPage.test.tsx`

### Implementation for User Story 2 & 3
- [X] T014 [US2] Implement `useFavoritesList` custom hook supporting pagination (`page`, `pageSize`, `totalPages`, `totalElements`), loading/error handling, and optimistic `removeFavoriteFromList` in `src/hooks/useFavoritesList.ts`
- [X] T015 [US3] Create `FavoriteCard` component displaying professional avatar/initials, full name, trades tags, rating summary, link to profile, and remove button in `src/components/favorites/FavoriteCard.tsx`
- [X] T016 [US2] Implement `MyFavoritesPage` with skeleton loaders, empty state with search CTA, error banner with retry callback, paginated grid, and pagination controls in `src/pages/MyFavoritesPage.tsx`

**Checkpoint**: User Stories 2 and 3 are fully operational and testable.

---

## Phase 5: Rutas, Menú Header y Dashboard (Navigation & Discovery)

**Purpose**: Registrar la ruta protegida `/mis-favoritos`, agregar enlace directo en el menú de usuario para rol CLIENT y enlazar desde el Dashboard de cliente.

- [X] T017 [P] Define `FAVORITES_PATH = '/mis-favoritos'` in `src/constants/routes.ts`
- [X] T018 Register `/mis-favoritos` protected route (`ProtectedRoute allowedRoles={['CLIENT']}`) rendering `MyFavoritesPage` in `src/App.tsx`
- [X] T019 Add "Mis Favoritos" menu item in user dropdown strictly for authenticated users with `user.role === 'CLIENT'` in `src/components/layout/Header.tsx`
- [X] T020 Update `DashboardPage.tsx` client favorites section to link directly to `/mis-favoritos` and display empty/saved shortcut in `src/pages/DashboardPage.tsx`
- [X] T021 [P] Update navigation and header tests covering the "Mis Favoritos" menu item visibility in `src/components/layout/Header.test.tsx` and `src/App.test.tsx`

---

## Phase 6: Verificación, Accesibilidad y Tests Finales (Polish & Quality)

**Purpose**: Validar accesibilidad (ARIA labels, focus ring, contraste), manejo de sesión expirada (401), ejecución de suite completa de pruebas, linter y verificación de tipos.

- [X] T022 Execute and pass complete test suite for favorites (`favoritesService`, `useFavorite`, `useFavoritesList`, `FavoriteButton`, `FavoriteCard`, `MyFavoritesPage`) with `npm run test`
- [X] T023 Run typecheck with strict null checks (`npm run typecheck`) and resolve any TypeScript errors
- [X] T024 Run ESLint and Prettier check (`npm run lint`) to enforce clean code conventions
- [X] T025 Execute manual quickstart verification scenarios per `specs/20-favoritos-profesionales/quickstart.md` (toggle optimistic update, rollback offline, empty list CTA, client role enforcement)

### Verification notes (Phase 6)

- `npm run test`: 150 files / 1497 tests passing (favorites suite: 9 files / 95 tests).
- `npm run typecheck`: clean under strict mode.
- `npm run lint`: clean. Prettier is not part of the npm scripts and the existing repo baseline fails `prettier --check` on pre-existing files, so no repo-wide reformat was applied.
- `npm run build`: production build succeeds.
- T025: escenarios validados mediante equivalentes automatizados — toggle optimista y rollback (`useFavorite.test.ts`, `useFavoritesList.test.ts`), estado vacío con CTA (`MyFavoritesPage.test.tsx`), protección de rol y redirección de no autenticados (`App.test.tsx`, `FavoriteButton.test.tsx`, `ProfessionalProfilePage.test.tsx`). La verificación visual interactiva en navegador con backend real queda para firma humana (no hay credenciales de cliente sembradas y el registro exige verificación por email).

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Tipos & Servicio)**: Sin dependencias previas; base obligatoria para las siguientes fases.
- **Phase 2 (Foundational Hook useFavorite)**: Depende de Phase 1 (Tipos y Servicio).
- **Phase 3 (User Story 1 - FavoriteButton & Perfil)**: Depende de Phase 2 (Hook `useFavorite`).
- **Phase 4 (User Story 2 & 3 - useFavoritesList, MyFavoritesPage, FavoriteCard)**: Depende de Phase 1. Puede desarrollarse en paralelo con Phase 3.
- **Phase 5 (Rutas, Header & Dashboard)**: Depende de Phase 4 (`MyFavoritesPage`).
- **Phase 6 (Polish & Quality)**: Depende de completar las Fases 1 a 5.

### Parallel Opportunities
- **Phase 1**: `T001` (Tipos) y `T002` (Tests de Servicio) pueden ejecutarse en paralelo.
- **Phase 2**: `T004` (Tests de `useFavorite`) puede escribirse en paralelo con `T001`.
- **Phase 3 & 4**: Una vez terminada la Phase 1 y 2, `T006`/`T007` (Tests US1) y `T011`/`T012`/`T013` (Tests US2/US3) pueden ejecutarse en paralelo.
- **Phase 5**: `T017` (Constante de rutas) y `T021` (Tests de Header) pueden redactarse en paralelo.

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Completar Fase 1 (`src/types/favorites.ts`, `src/services/favoritesService.ts` y tests).
2. Completar Fase 2 (`src/hooks/useFavorite.ts` y tests).
3. Completar Fase 3 (`FavoriteButton.tsx` en `ProfileHeader.tsx` y tests).
4. **Validar MVP**: El cliente ya puede marcar/desmarcar favoritos en el perfil público del profesional con feedback inmediato y rollback.

### Incremental Delivery
1. Sumar Fase 4: Crear `useFavoritesList.ts`, `FavoriteCard.tsx` y `MyFavoritesPage.tsx`.
2. Sumar Fase 5: Registrar ruta `/mis-favoritos`, agregar ítem en el Header y enlazar desde el Dashboard.
3. Ejecutar Fase 6: Validar tests, linter, typecheck y guía de quickstart.

---
description: "Task list for US 23 — Ver Mis Cotizaciones (Frontend)"
---

# Tasks: US 23 — Ver Mis Cotizaciones (Frontend)

**Input**: Design documents from `specs/23-ver-mis-cotizaciones/` (`plan.md`, `spec.md`, `data-model.md`, `contracts/`, `research.md`, `quickstart.md`)

**Prerequisites**: React 19, TypeScript 5, Vite 8, React Router 7, Tailwind CSS, Vitest.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Exact file paths included in all descriptions

---

## Phase 1: Setup & Foundational (Shared Types & Contracts)

**Purpose**: Definición de tipos TypeScript, contratos OpenAPI y extensión de servicios base compartidos para todas las historias de usuario.

- [x] T001 [P] Definir tipos e interfaces de cotizaciones del profesional (`ProfessionalQuotationSummary`, `PagedProfessionalQuotationSummary`, `ProfessionalQuotationDetail`, `ProfessionalQuotationStatusFilter`) y type guards en `src/types/quotation.ts`
- [x] T002 [P] Agregar pruebas unitarias para type guards y validaciones de tipos de cotizaciones en `src/types/quotation.test.ts`
- [x] T003 Declarar métodos `listMyQuotations` y `getMyQuotationDetail` en `IQuotationService` e implementar llamadas HTTP y mapeo de errores en `src/services/quotationService.ts`
- [x] T004 [P] Implementar respuestas mock en memoria para `listMyQuotations` y `getMyQuotationDetail` en `src/services/quotationService.mock.ts`
- [x] T005 [P] Agregar pruebas unitarias del servicio de cotizaciones y del mock en `src/services/quotationService.test.ts` y `src/services/quotationService.mock.test.ts`
- [x] T006 Registrar la ruta `/mis-cotizaciones` en `src/constants/routes.ts` (`PROFESSIONAL_QUOTATIONS_PATH`)

**Checkpoint**: Base de tipos, servicios y mock lista. La implementación de historias de usuario puede comenzar.

---

## Phase 2: User Story 1 - Listar Mis Cotizaciones y Filtrar por Estado (Priority: P1) 🎯 MVP

**Goal**: Permitir que un profesional autenticado acceda a la lista de sus cotizaciones con badges de estado, montos formateados, datos del cliente y filtros por estado (`ALL`, `SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`).

**Independent Test**: Iniciar sesión como profesional, navegar a `/mis-cotizaciones` (o usar mock API), verificar que se listan las tarjetas de cotización con sus estados y montos, y comprobar que al cambiar el filtro de estado la lista se actualiza adecuadamente con estados de carga y empty state.

### Tests for User Story 1

- [x] T007 [P] [US1] Escribir prueba unitaria para hook `useProfessionalQuotations` cubriendo carga, filtrado por estado y errores en `src/hooks/useProfessionalQuotations.test.ts`
- [x] T008 [P] [US1] Escribir prueba de integración para la página `ProfessionalQuotationsPage` cubriendo renderizado de lista, filtros y estado vacío en `src/pages/ProfessionalQuotationsPage.test.tsx`

### Implementation for User Story 1

- [x] T009 [US1] Implementar hook personalizado `useProfessionalQuotations` para manejar estado asíncrono, filtro por estado (`ALL`, `SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`), paginación y refetch en `src/hooks/useProfessionalQuotations.ts`
- [x] T010 [P] [US1] Crear componente `QuotationStatusBadge` para renderizar el badge accesible con color correspondiente (`SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`) según diseño en `src/components/quotations/QuotationStatusBadge.tsx`
- [x] T011 [P] [US1] Crear componente `ProfessionalQuotationCard` para mostrar resumen de cotización (id, monto, tiempo estimado, fecha, cliente, solicitud y botón de ver detalle) en `src/components/quotations/ProfessionalQuotationCard.tsx`
- [x] T012 [P] [US1] Crear componente `QuotationStatusTabs` para botones/pills de filtrado por estado en `src/components/quotations/QuotationStatusTabs.tsx`
- [x] T013 [US1] Crear la página principal `ProfessionalQuotationsPage` integrando `DashboardLayout`, tabs de filtro, lista de tarjetas, estado de carga skeleton y estado vacío amigable en `src/pages/ProfessionalQuotationsPage.tsx`
- [x] T014 [US1] Registrar la ruta `/mis-cotizaciones` con `<ProtectedRoute allowedRoles={['PROFESSIONAL']}>` en `src/App.tsx`
- [x] T015 [US1] Agregar enlace de navegación hacia `/mis-cotizaciones` en la barra lateral de `src/components/layout/DashboardLayout.tsx` para rol profesional y en `src/components/layout/Header.tsx`

**Checkpoint**: User Story 1 completa y funcional. El profesional puede consultar y filtrar sus cotizaciones de manera autónoma.

---

## Phase 3: User Story 2 - Consultar Detalle Completo de una Cotización (Priority: P2)

**Goal**: Permitir que el profesional abra el detalle completo de una cotización para inspeccionar monto, tiempo de trabajo en minutos, notas explicativas, distancia en km, estado comercial y fechas de auditoría.

**Independent Test**: Desde el listado o invocando el diálogo de detalle, hacer clic en "Ver Detalle" de una cotización y comprobar que se visualiza toda la información técnica y comercial sin salir del flujo de trabajo.

### Tests for User Story 2

- [x] T016 [P] [US2] Escribir pruebas unitarias para hook `useProfessionalQuotationDetail` en `src/hooks/useProfessionalQuotationDetail.test.ts`
- [x] T017 [P] [US2] Escribir pruebas de componente para el modal/drawer de detalle de cotización en `src/components/quotations/ProfessionalQuotationDetailModal.test.tsx`

### Implementation for User Story 2

- [x] T018 [US2] Implementar hook personalizado `useProfessionalQuotationDetail` en `src/hooks/useProfessionalQuotationDetail.ts`
- [x] T019 [US2] Crear componente `ProfessionalQuotationDetailModal` que muestra nota, tiempo estimado, distancia calculada, fechas y detalles del cliente en `src/components/quotations/ProfessionalQuotationDetailModal.tsx`
- [x] T020 [US2] Integrar el modal de detalle en `src/pages/ProfessionalQuotationsPage.tsx` conectando el botón "Ver Detalle" de cada tarjeta

**Checkpoint**: User Stories 1 y 2 funcionando conjuntamente.

---

## Phase 4: User Story 3 - Navegar a la Solicitud Asociada (Priority: P3)

**Goal**: Permitir al profesional navegar fluidamente desde la cotización (tarjeta o modal) hacia la vista de detalle de la solicitud de servicio original (`/solicitudes/:id`).

**Independent Test**: Abrir una cotización, hacer clic en el enlace "Ver solicitud", y verificar que redirige a `/solicitudes/:id` mostrando el detalle del trabajo publicado.

### Tests for User Story 3

- [x] T021 [P] [US3] Agregar pruebas de navegación hacia `/solicitudes/:id` desde la tarjeta y modal en `src/pages/ProfessionalQuotationsPage.test.tsx`

### Implementation for User Story 3

- [x] T022 [US3] Agregar enlaces y botones de navegación a `professionalSolicitudDetailPath(serviceRequestId)` en `src/components/quotations/ProfessionalQuotationCard.tsx` y `src/components/quotations/ProfessionalQuotationDetailModal.tsx`
- [x] T023 [US3] Conectar acceso directo a `/mis-cotizaciones` desde la sección de presupuestos o accesos rápidos de profesionales en `src/pages/DashboardPage.tsx`

**Checkpoint**: Todas las historias de usuario integradas y navegables de punta a punta.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Verificación de calidad, linters, compilación estricta y suite completa de tests.

- [x] T024 [P] Ejecutar verificación estricta de TypeScript (`npm run typecheck`) y resolver cualquier discrepancia de tipos
- [x] T025 [P] Ejecutar linter del proyecto (`npm run lint`) y asegurar estilo de código consistente
- [x] T026 Ejecutar suite de pruebas completa (`npm run test`) asegurando que todos los tests de cotizaciones y regresión pasen
- [x] T027 Validar escenarios completos con la guía de verificación en `specs/23-ver-mis-cotizaciones/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup & Foundational (Phase 1)**: Base obligatoria sin dependencias previas.
- **User Story 1 (Phase 2)**: Depende de Phase 1. Representa el MVP troncal.
- **User Story 2 (Phase 3)**: Depende de Phase 1 y se integra sobre las tarjetas de Phase 2.
- **User Story 3 (Phase 4)**: Depende de Phase 2 y 3 para la navegación hacia `/solicitudes/:id`.
- **Polish (Phase 5)**: Depende de la finalización de todas las fases anteriores.

### Parallel Opportunities

- T001, T002, T004, T005 pueden desarrollarse en paralelo tras acordar los esquemas.
- T010, T011, T012 pueden crearse en paralelo mientras se implementa T009.
- T016, T017 pueden escribirse en paralelo.

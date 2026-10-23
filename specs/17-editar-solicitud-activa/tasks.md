# Tasks: US 17 - Editar Solicitud Activa (Frontend)

**Feature**: `17-editar-solicitud-activa` | **Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

## Phase 1: Servicio y reglas

- [x] T001 [P] Extend `src/services/solicitudService.ts` con `listMy`, `getMy`, `update` (multipart; `photos` solo si `!== null`) y casos de error 409/404 en el test (commit `4282971`)
- [x] T002 [P] Create `src/utils/solicitudStatus.ts`: `NON_EDITABLE_STATUSES`, `isEditableStatus`, `STATUS_LABELS`, `STATUS_BADGE_STYLES` (espejo del backend)

## Phase 2: Hooks

- [x] T003 [P] Create `src/hooks/useMisSolicitudes.ts` (listado + refresco + estados) + tests
- [x] T004 [P] Create `src/hooks/useSolicitudDetail.ts` (carga del detalle por id) — sin tests dedicados, cubierto por la suite de la página
- [x] T005 [P] Create `src/hooks/useUpdateSolicitud.ts` (envío con `isSubmittingRef`) + tests

## Phase 3: UI

- [x] T006 [P] Create `src/components/solicitudes/SolicitudStatusBadge.tsx` (label + clases por estado; sin tests dedicados, cubierto por la suite del listado)
- [x] T007 Create `src/pages/MisSolicitudesPage.tsx`: listado más recientes primero, badge, meta (oficio · ubicación · fecha · N fotos), acción Editar según `isEditableStatus`, `data-testid="not-editable-hint"` en no editables + tests `MisSolicitudesPage.test.tsx`
- [x] T008 Create `src/pages/EditSolicitudPage.tsx`: precarga del detalle con `SolicitudForm` (`initialValues` + `existingPhotos`), envío con `useUpdateSolicitud`, aviso "Cambios guardados", estados de error diferenciados y accesos `back-to-requests` / `cancel-edit` + tests `EditSolicitudPage.test.tsx`
- [x] T009 Register routes `/solicitudes` y `/solicitudes/:id/editar` in `src/App.tsx` (ProtectedRoute + DashboardLayout) y CTA `my-solicitudes-cta` en `DashboardPage`

## Phase 4: Verificación

- [x] T010 Correr `npm run test`, `npm run typecheck`, `npm run build` con las suites nuevas integradas
- [x] T011 Smoke manual: editar una solicitud Abierta con galería conservada y reemplazada; verificar bloqueo visual de no editables y mensaje 409 al forzar el caso.

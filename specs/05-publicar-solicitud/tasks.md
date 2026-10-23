# Tasks: US 5 - Crear Solicitud de Servicio (Frontend)

**Feature**: `05-publicar-solicitud` | **Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

## Phase 1: Fundaciones compartibles

- [x] T001 [P] Create types in `src/types/solicitud.ts`: `ServiceRequestStatus`, `ServiceRequestPhoto`, `ServiceRequest` (paridad con `ServiceRequestDTO`), `CreateServiceRequestRequest` y `ServiceRequestApiError`/`ServiceRequestErrorCode`
- [x] T002 [P] Create `src/utils/solicitudValidation.ts` con `validateRequiredText` y `validateSolicitudFiles` (límites 200/500/255/255, fotos 1–5, jpg/jpeg/png, 30 MB) + tests `solicitudValidation.test.ts`

## Phase 2: Servicio y hook

- [x] T003 [P] Create `src/services/solicitudService.ts`: `create` (FormData multipart hacia `/api/v1/clients/me/service-requests`, timeout 120 s, `trade_code` vale omitido, mapeo de errores por HTTP con prioridad del `message` del backend) y exporta además `listMy`, `getMy`, `update`, `cancel` para US 17/18; tests en `solicitudService.test.ts` (incluye interceptores de errores 400/401/403/409/413/415/red/5xx)
- [x] T004 [P] Create `src/hooks/useCreateSolicitud.ts` (estado form→success/error, bloqueo de doble envío con `isSubmittingRef`) + tests

## Phase 3: UI

- [x] T005 [P] Create `src/components/solicitudes/SolicitudForm.tsx`: campos con validación inline, catálogo de oficios (`useTradesCatalog` → `GET /api/v1/trades`), selector/preview de fotos con límites y estilo con tokens `brand-*`; reutilizable por la edición (phase del US 17)
- [x] T006 Create `src/pages/NewSolicitudPage.tsx` (flujo form → success "¡Solicitud publicada!" con accesos `see-my-requests` y `back-to-dashboard`) + tests `NewSolicitudPage.test.tsx`
- [x] T007 Register route `/solicitudes/nueva` in `src/App.tsx` (ProtectedRoute + DashboardLayout), excluir `/solicitudes*` del Header/Footer públicos y agregar CTAs del dashboard cliente (`my-solicitudes-cta`, `new-solicitud-cta`)

## Phase 4: Verificación

- [x] T008 Verificar suite completa: `npm run test`, `npm run typecheck`, `npm run build` (build con paridad visual de la página bajo dashboard)
- [x] T009 Smoke manual con backend local: publicar con/sin oficio y con/sin fotos; verificar 201 y el estado de confirmación (sin redirección automática).

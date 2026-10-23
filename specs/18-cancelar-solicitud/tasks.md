# Tasks: US 18 - Cancelar Solicitud (Frontend)

**Feature**: `18-cancelar-solicitud` | **Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

## Phase 1: Tipos y reglas

- [x] T001 [P] Agregar `ServiceRequestCancelReason`, `CANCEL_REASON_OPTIONS` y los campos `cancelReason`/`cancelledAt` a `ServiceRequest` en `src/types/solicitud.ts` (commit `cd1a00f`)
- [x] T002 [P] Agregar `NON_CANCELABLE_STATUSES` e `isCancelableStatus` en `src/utils/solicitudStatus.ts`

## Phase 2: Servicio y hook

- [x] T003 [P] Implementar `solicitudService.cancel(id, reason)` en `src/services/solicitudService.ts`: `POST /api/v1/clients/me/service-requests/{id}/cancel`, body JSON `{ cancel_reason }`, reuso de `mapError`
- [x] T004 [P] Crear `src/hooks/useCancelSolicitud.ts` (estados `idle/submitting/success/error`, `cancelled`, `isSubmittingRef`) + tests `useCancelSolicitud.test.ts`

## Phase 3: UI

- [x] T005 [P] Crear `src/components/solicitudes/CancelSolicitudDialog.tsx`: `role="dialog"`, `aria-modal`, radio group de 5 motivos, foco inicial/restaurado, Escape, `role="alert"` y bloqueo durante el envío + tests `CancelSolicitudDialog.test.tsx`
- [x] T006 Integrar el diálogo en `src/pages/MisSolicitudesPage.tsx`: estado `targetToCancel`, acción Cancelar deshabilitada fuera de estados activos, cierre + `reload()` tras el éxito
- [x] T007 Mostrar en la tarjeta el badge Cancelada, `data-testid="cancel-reason-info"` ("Cancelada por: ...") y el alert "Solicitud cancelada" + tests en `MisSolicitudesPage.test.tsx`

## Phase 4: Verificación

- [x] T008 Correr `npm run test`, `npm run typecheck` y `npm run build` con las suites nuevas
- [x] T009 Smoke manual: cancelar una solicitud Abierta con cada motivo, verificar recarga, badge/motivo y que las no cancelables queden deshabilitadas

## Brechas detectadas

- [ ] T010 Agregar un test directo de `solicitudService.cancel` en `src/services/solicitudService.test.ts` (hoy el método se cubre indirectamente vía `useCancelSolicitud` y `MisSolicitudesPage`; no hay caso de 400/409 en la capa de servicio).
- [ ] T011 La baja real de cotizaciones y la devolución de pagos dependen de `QuotationCancellationPort` / `PaymentRefundPort` del backend, que hoy solo registran logs (fuera del alcance del frontend).

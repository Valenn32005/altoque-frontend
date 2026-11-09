# Tasks: US 11 — Marcar trabajo como finalizado (Frontend)

**Input**: `specs/11-marcar-trabajo-finalizado/` (spec.md, plan.md)

**Estado**: todas las tareas completadas.

## 1. Tipos y servicio API

- [x] T001 Extender `ProfessionalServiceRequestStatus` con `HIRED`, `COMPLETED`, `CANCELLED`
- [x] T002 `ServiceCompletionResponse` + `isServiceCompletionResponse` en `src/types/professionalSolicitud.ts`
- [x] T003 Códigos `INVALID_CONFIRMATION_CODE` / `SERVICE_NOT_COMPLETABLE` y sus mensajes
- [x] T004 `professionalSolicitudService.complete(id, code)` con validación de ID/formato
- [x] T005 `mapCompleteError` para `400`/`409` conservando el resto del mapeo existente
- [x] T006 Mock `complete` con código `123456` y errores equivalentes

## 2. Hook y diálogo

- [x] T007 `useCompleteServiceRequest` con estados, `error`, `completion`, `reset` y anti-doble-envío
- [x] T008 `CompleteServiceDialog` con campo de 6 dígitos, validación local y mensajes
- [x] T009 Accesibilidad del diálogo: foco inicial, restauración, `Escape`, `role="dialog"`, `aria-modal`, `role="alert"`

## 3. Integración en dashboard

- [x] T010 Filtrar trabajos activos a cotización `ACCEPTED` + solicitud `HIRED`
- [x] T011 Acción “Marcar como finalizado” por trabajo
- [x] T012 Aviso de éxito descartable y `refetch` tras finalizar
- [x] T013 Mantener el diálogo abierto y mostrar el error ante fallos
- [x] T014 Ocultar el trabajo finalizado sin esperar la recarga

## 4. Tests

- [x] T015 `professionalSolicitudService.test.ts`: happy path, formato inválido, `400`, `409`, respuesta inválida, red
- [x] T016 `useCompleteServiceRequest.test.ts`: éxito, error, reset, doble envío
- [x] T017 `CompleteServiceDialog.test.tsx`: validación, error API, envío, cancelación, accesibilidad
- [x] T018 `ActiveJobsSection.test.tsx`: acción solo en `HIRED`, apertura, éxito, error, desaparición
- [x] T019 Suite completa `npm run test` en verde

## 5. Calidad

- [x] T020 `npm run typecheck`
- [x] T021 `npm run lint` (incluye limpieza de variables sin uso en `SolicitudForm.tsx`)
- [x] T022 `npm run build`

## Handoff

- La US del cliente debe mostrar el `confirmation_code` de la solicitud contratada.
- US 15 (“En disputa”) agregará el estado real; la UI ya muestra el mensaje `409` correspondiente sin cambios.

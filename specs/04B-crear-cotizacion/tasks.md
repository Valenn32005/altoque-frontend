# Tasks: US 4B — Crear Cotización / Presupuesto (Frontend)

**Input**: [spec.md](./spec.md) · [plan.md](./plan.md)

**Prerequisites**: US 4A (`/solicitudes` y `/solicitudes/:id`), `apiClient`, `AuthProvider`, sistema de diseño y mock en memoria existentes.

**Tests**: cada tarea debe dejar `npm run typecheck` y `npm run test` en verde. No se agregan dependencias.

---

## Phase 1: Tipos y contrato

- [x] T001 Create quotation types and error model in `src/types/quotation.ts`
  * **Description**: Definir `QuotationStatus`, `CreateQuotationRequest`, `QuotationResponse`, `ProfessionalQuotationPreview`, `QuotationErrorCode`, `QuotationApiError`, `QuotationUiError` y `QUOTATION_ERROR_MESSAGES`. Sin `any`.
  * **Tests**: `src/types/quotation.test.ts` con type guards y mensajes por código.
  * **Commit**: `feat(us4b): add quotation types`

- [x] T002 Extend professional request detail type in `src/types/professionalSolicitud.ts`
  * **Description**: Agregar `hasQuotation?: boolean` y `myQuotation?: ProfessionalQuotationPreview | null` como campos opcionales para mantener compatibilidad con respuestas previas.
  * **Tests**: actualizar `src/types/professionalSolicitud.test.ts`.
  * **Commit**: `feat(us4b): extend professional request detail type`

## Phase 2: Servicios y mock

- [x] T003 Implement `quotationService` real in `src/services/quotationService.ts`
  * **Description**: Interfaz `IQuotationService.submit(requestId, payload)`. Implementación sobre `apiClient.post` al endpoint del contrato. Mapear `400`, `401`, `403`, `404`, `409` (duplicado vs. no cotizable por `message`), `5xx` y errores de red. Validar `requestId`.
  * **Tests**: `src/services/quotationService.test.ts` verificando URL, cuerpo, respuesta y cada error.
  * **Commit**: `feat(us4b): add quotation service`

- [x] T004 Implement quotation mock and scenario selector
  * **Description**: `src/services/quotationService.mock.ts` con estado en memoria y 8 escenarios. `src/utils/quotationMockScenario.ts` con `sessionStorage` y opciones. `QuotationMockScenarioSelector` visible solo en desarrollo. `reset()` limpia datos y escenario.
  * **Tests**: `quotationService.mock.test.ts` y `QuotationMockScenarioSelector.test.tsx`.
  * **Commit**: `feat(us4b): add quotation mock scenarios`

## Phase 3: Hook y componentes

- [x] T005 Implement `useSubmitQuotation`
  * **Description**: Hook con estados `idle/submitting/success/error`, `submit(requestId, payload)` y anti-doble-envío con `useRef`. Expone `quotation` y `error`.
  * **Tests**: `useSubmitQuotation.test.ts` con éxito, error de validación, error de red, 401 y doble clic.
  * **Commit**: `feat(us4b): add quotation submit hook`

- [x] T006 Implement `QuotationFormDialog`
  * **Description**: Modal accesible con campos de monto, minutos y nota; validación local (requerido, positivo, hasta 2 decimales, minutos enteros); errores por campo con `role="alert"`; foco inicial/restaurado; cierre con ESC; estado de carga; advertencia al cerrar durante el envío; mensaje del backend y "Reintentar" para errores reintentables.
  * **Tests**: `QuotationFormDialog.test.tsx` con todas las validaciones, envío, loading, errores y accesibilidad.
  * **Commit**: `feat(us4b): add quotation form dialog`

- [x] T007 Implement `QuotationSentIndicator`
  * **Description**: Indicador "Presupuesto enviado" con monto formateado y minutos. Sin acciones de reenvío.
  * **Tests**: `QuotationSentIndicator.test.tsx`.
  * **Commit**: `feat(us4b): add quotation sent indicator`

## Phase 4: Integración en la página

- [x] T008 Integrate the quotation flow into `ProfessionalSolicitudDetailPage`
  * **Description**: Mostrar "Enviar presupuesto" solo si el estado es `OPEN`/`IN_QUOTATION`, la sesión es profesional y no existe cotización (`hasQuotation`). Abrir el modal, conectar el hook y manejar:
    - `201`: cierre, confirmación y reemplazo por indicador;
    - `400`: modal abierto con mensaje;
    - `409` duplicado: cierre e indicador;
    - `409` no cotizable: cierre y ocultamiento del botón;
    - `404`: panel con "Volver al listado";
    - `401`: `logout()` una sola vez;
    - `500`/red: modal abierto con "Reintentar".
    Añadir el selector de escenario de cotización solo en desarrollo. No mostrar `distanceKm` al profesional.
  * **Tests**: `ProfessionalSolicitudDetailPage.test.tsx` con todos los estados y regresiones de US 4A.
  * **Commit**: `feat(us4b): integrate quotation flow in request detail`

## Phase 5: Verificación

- [x] T009 Run `npm run typecheck` and `npm run test`
  * **Description**: Confirmar compilación TypeScript sin errores y suite completa en verde, sin regresiones en US 4A. Verificar que no hay `any` nuevos ni llamadas a `navigator.geolocation` en el flujo.
  * **Commit**: `chore(us4b): verify frontend typecheck and tests`

---

## Dependencies & Execution Order

1. T001 y T002 → T003 y T004.
2. T005 depende de T001 y T003.
3. T006 y T007 dependen de T001 y T005.
4. T008 depende de T002–T007.
5. T009 cierra la historia.

## User Story Mapping

- **US1 (envío exitoso)**: T001–T008.
- **US2 (validación local)**: T001, T006, T008.
- **US3 (errores del backend)**: T003, T005, T006, T008.
- **US4 (carga y accesibilidad)**: T005, T006, T007.
- **US5 (sesión y rol)**: T008.

## Notes

- Total: **9 tareas atómicas**.
- El escenario del mock de cotización usa una clave de `sessionStorage` independiente de US 4A.
- `hasQuotation` es opcional en el tipo para tolerar respuestas de backends previos.
- El flujo de cotización nunca invoca la Geolocation API.

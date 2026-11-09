# Plan: US 11 — Marcar trabajo como finalizado (Frontend)

**Branch**: `feature/11-marcar-trabajo-finalizado` | **Date**: 2026-11-08 | **Spec**: [spec.md](spec.md)

## Summary

Agrega en el panel del profesional una acción para finalizar trabajos `HIRED` mediante el código de confirmación del cliente. La implementación sigue el flujo `Componente → Hook → Servicio → API`, con validación local de 6 dígitos, anti-doble-envío, diálogo accesible y mensajes claros para errores `400/409`.

## Technical Context

- TypeScript 5 estricto, React 19, Vite 8, Tailwind CSS 3.
- Servicio HTTP existente `professionalSolicitudService` sobre `apiClient` (Axios + JWT).
- Datos del panel vía `useProfessionalQuotations` (filtro inicial `ACCEPTED`).
- Tests con Vitest + jsdom + React Testing Library.
- Sin configuración nueva ni variables de entorno.

## Constitution Check

- [x] **I. Component & Service Separation**: `ActiveJobsSection` y `CompleteServiceDialog` no hacen HTTP; consumen `useCompleteServiceRequest`, que delega en `professionalSolicitudService`.
- [x] **II. Strict Type Safety & DTO Parity**: `ServiceCompletionResponse` y type guard en `src/types/professionalSolicitud.ts`; sin `any`.
- [x] **III. Client-Side Form & State Validation**: validación `^\d{6}$` en servicio, hook y diálogo antes de enviar.
- [x] **IV. Environment-Driven Configuration**: se reutiliza `apiClient`/`VITE_API_BASE_URL`; nada hardcodeado.
- [x] **V. Developer Experience & Local Readiness**: `npm run test/typecheck/lint/build` disponibles y en verde.
- [x] **VI. Visual Fidelity & UI Reference Compliance**: se reutilizan `Button`, `Input`, `Alert`, tokens `brand-*`, `rounded-card` y tamaños táctiles existentes.

## Project Structure

**Nuevos:**
- `src/hooks/useCompleteServiceRequest.ts` + `.test.ts`
- `src/components/solicitudes/CompleteServiceDialog.tsx` + `.test.tsx`
- `specs/11-marcar-trabajo-finalizado/{spec,plan,tasks}.md`

**Modificados:**
- `src/types/professionalSolicitud.ts` (+ estados, respuesta, códigos/mensajes de error, type guard)
- `src/services/professionalSolicitudService.ts` (+ `complete`, mapeo 400/409)
- `src/services/professionalSolicitudService.mock.ts` (+ `complete`, código `123456`)
- `src/components/dashboard/ActiveJobsSection.tsx` (+ acción, diálogo, éxito, filtro `HIRED`)
- Tests: `ActiveJobsSection.test.tsx`, `professionalSolicitudService.test.ts`
- `src/components/solicitudes/SolicitudForm.tsx` (limpieza de variables sin uso para lint)

## Design Outline

### Servicio

- `complete(id, code)`: valida ID y formato; `POST ${BASE}/${id}/complete` con `{ confirmationCode }`; valida respuesta con `isServiceCompletionResponse`.
- `mapCompleteError`: `400 → INVALID_CONFIRMATION_CODE`, `409 → SERVICE_NOT_COMPLETABLE`, resto reutiliza `mapError` (401/403/404/red/5xx).

### Hook

- Estados `idle | submitting | success | error`, `error`/`completion` y `reset`.
- `isSubmittingRef` evita doble envío; retorna `null` si se ignora o falla.
- `reset` no interrumpe un envío en curso.

### Diálogo

- Campo `#completion-code` con `inputMode="numeric"`, `maxLength=6`, `autoComplete="one-time-code"`.
- Validación local: obligatorio y exactamente 6 dígitos.
- Foco inicial, restauración de foco al cerrar, cierre con `Escape`, `role="dialog"`, `aria-modal`, error con `role="alert"`.
- Botones “Cancelar” y “Marcar como finalizado” con estado de carga.

### Dashboard

- `activeJobs = quotations.filter(ACCEPTED && serviceRequest.status === 'HIRED' && not completed locally)`.
- Abrir diálogo resetea estado; al éxito se agrega el ID a `completedJobIds`, se muestra `Alert` de éxito y se ejecuta `refetch`.
- Un fallo deja el diálogo abierto con el mensaje del backend.

## Testing Strategy

- **Servicio** (`professionalSolicitudService.test.ts`): llamada correcta, normalización, formato inválido sin HTTP, `400`, `409`, respuesta inválida, red.
- **Hook** (`useCompleteServiceRequest.test.ts`): éxito, error, reset, anti-doble-envío.
- **Diálogo** (`CompleteServiceDialog.test.tsx`): validación local, error de API, envío, cancelación, accesibilidad.
- **Dashboard** (`ActiveJobsSection.test.tsx`): acción solo en `HIRED`, apertura, éxito, error, desaparición del trabajo.
- **Calidad**: `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## Dependencies & Risks

| Riesgo | Mitigación |
| --- | --- |
| Doble clic / doble petición | `isSubmittingRef` + botón deshabilitado |
| Código incorrecto deja el trabajo “colgado” visualmente | El trabajo solo se quita tras respuesta exitosa |
| Error del backend poco claro | Mapeo explícito de 400/409 con mensajes de negocio |
| Trabajo cambiado en otro dispositivo | `RefreshOnFocus` existente + `409` al intentar finalizar |

## Complexity Tracking

Sin desvíos constitucionales. Un servicio, un hook, un diálogo y una integración en un componente existente.

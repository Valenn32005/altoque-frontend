# Implementation Plan: US 18 - Cancelar Solicitud (Frontend)

**Branch**: `feature/us-5-17-18-modulo-solicitudes` | **Date**: 2026-10-23 | **Spec**: [spec.md](spec.md)

## Summary

Agregar la baja de solicitudes activas desde el listado "Mis solicitudes": un diálogo accesible con motivo predefinido obligatorio, un servicio que envía el motivo al backend, un hook con bloqueo de doble envío y la actualización del listado (badge Cancelada, motivo y aviso de éxito). Se reutilizan los tipos, el catálogo de errores y el layout de US 5/17.

## Technical Context

**Language/Version**: TypeScript 5 (React 19.3 + Vite).

**Primary Dependencies**: `react-router-dom` 7, `axios` (wrapper `apiClient` con Bearer token), Tailwind CSS 3 con tokens `brand-*`, `lucide-react`.

**Testing**: Vitest 5 + React Testing Library 16.

**Target Platform**: SPA web (build Vite, bundle en `dist/`).

**Constraints**:
- Constitución del Frontend: UI → hook → service → `apiClient`; el diálogo no llama a Axios directamente.
- Sin nuevas dependencias: el modal, el radio group y el manejo de foco se resuelven con React y Tailwind.
- El motivo es un enum predefinido compartido con el backend (no texto libre).
- El backend es la fuente de verdad del estado; el front deshabilita la acción con `isCancelableStatus`, pero igual maneja el 409.
- Los efectos sobre cotizaciones y pagos son responsabilidad del backend (puertos de logging); el front solo muestra el resultado.

**Scale/Scope**:
- 1 componente (`CancelSolicitudDialog`), 1 hook (`useCancelSolicitud`), 1 método de servicio (`cancel`), constantes/tipos y la integración en `MisSolicitudesPage`.
- Sin rutas nuevas: se usa `/solicitudes`.

## Phased Plan

1. **Tipos y reglas**: agregar `ServiceRequestCancelReason`, `CANCEL_REASON_OPTIONS`, `cancelReason`/`cancelledAt` a `ServiceRequest` y `NON_CANCELABLE_STATUSES`/`isCancelableStatus` en `solicitudStatus.ts`.
2. **Servicio**: `solicitudService.cancel(id, reason)` con `POST .../{id}/cancel`, body JSON `{ cancel_reason }` y reuso de `mapError`/`ServiceRequestApiError`.
3. **Hook**: `useCancelSolicitud` con estados `idle/submitting/success/error`, `cancelled` y `isSubmittingRef` para ignorar envíos concurrentes.
4. **Diálogo**: `CancelSolicitudDialog` con `role="dialog"`, `aria-modal`, radio group de 5 motivos, foco inicial/restaurado, Escape, `role="alert"` para errores y bloqueo durante el envío.
5. **Listado**: integrar el diálogo en `MisSolicitudesPage`, deshabilitar Cancelar fuera de estados activos, cerrar y recargar tras el éxito, mostrar badge/motivo/alert.
6. **Tests y verificación**: suites de diálogo, hook y página; `npm run test`, `npm run typecheck`, `npm run build`.

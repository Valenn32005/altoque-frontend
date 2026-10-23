# Implementation Plan: US 17 - Editar Solicitud Activa (Frontend)

**Branch**: `feature/us-5-17-18-modulo-solicitudes` | **Date**: 2026-10-23 | **Spec**: [spec.md](spec.md)

## Summary

Implementar la edición de solicitudes activas del cliente sobre las piezas de la US 5: un listado "Mis solicitudes" con estados y acciones según editabilidad, la pantalla de edición con formulario precargado desde el detalle del backend, reemplazo opcional de galería (`photos: null` conserva) y envío multipart sin doble ejecución.

## Technical Context

**Language/Version**: TypeScript 5 (React 19.3 + Vite).

**Primary Dependencies**: `react-router-dom` 7, `axios` (apiClient con Bearer), Tailwind 3 (tokens `brand-*`), `lucide-react`.

**Testing**: Vitest 5 + React Testing Library 16.

**Target Platform**: SPA web.

**Constraints**:
- Constitución del Frontend: UI → hook → service → apiClient (sin llamadas directas en componentes).
- La regla de editabilidad se evalúa local con `solicitudStatus.ts` (espejo del backend) para ocultar acciones, pero el backend sigue siendo la fuente de verdad (409).
- Reuso estricto de `SolicitudForm`, `ServiceRequestApiError` y `solicitudValidation.ts` ya existentes de la US 5.

**Scale/Scope**:
- 2 páginas (`MisSolicitudesPage`, `EditSolicitudPage`), 1 componente de badge, 3 hooks; rutas `/solicitudes` y `/solicitudes/:id/editar`.

## Phased Plan

1. **Service + reglas**: extender `solicitudService` (`listMy`, `getMy`, `update`) y agregar `solicitudStatus.ts` con `isEditableStatus`, labels y estilos de badge.
2. **Hooks**: `useMisSolicitudes`, `useSolicitudDetail`, `useUpdateSolicitud` (estado de páginas y bloqueo de doble envío).
3. **Listado**: `MisSolicitudesPage` respetando el orden descendente que devuelve el backend, badges, oficio/ubicación/fecha/fotos, acción de edición condicionada a `isEditableStatus` y `data-testid="not-editable-hint"` para estados no editables.
4. **Edición**: `EditSolicitudPage` con `SolicitudForm` precargado (`initialValues` + `existingPhotos`), gestión de "conservar fotos" (`photos: null`) vs. reemplazo, aviso "Cambios guardados", mensajes 409/404 y acceso "Volver" (`data-testid="back-to-requests"`).
5. **Rutas**: registro en `App.tsx` (`/solicitudes`, `/solicitudes/:id/editar` bajo `ProtectedRoute` + `DashboardLayout`), CTAs de entrada desde Dashboard.
6. **Tests**: suites de servicio, hooks y páginas con Vitest + RTL.

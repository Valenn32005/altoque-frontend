# Implementation Plan: US 5 - Crear Solicitud de Servicio (Frontend)

**Branch**: `feature/us-5-17-18-modulo-solicitudes` | **Date**: 2026-10-23 | **Spec**: [spec.md](spec.md)

## Summary

Implementar la pantalla de creación de solicitud para el cliente: formulario de publicación (datos + catálogo de oficios + fotos opcionales con preview), servicio HTTP multipart al backend, hook de envío sin doble ejecución, y ruta protegida `/solicitudes/nueva` bajo el layout de dashboard. Los límites de validación espejan `ServiceRequestRules` del backend para mantener comportamientos idénticos en ambos lados.

## Technical Context

**Language/Version**: TypeScript 5 (React 19.3 + Vite).

**Primary Dependencies**: `react-router-dom` 7, `axios` 1 (wrapper `apiClient` con Bearer token), `lucide-react` (iconografía), Tailwind CSS 3 con tokens `brand-*`.

**Testing**: Vitest 5 + React Testing Library 16.

**Target Platform**: SPA web (build Vite, bundle en `dist/`).

**Constraints**:
- Constitución del Frontend: flujo UI → hook → service → apiClient.
- Sin nuevas dependencias: el formulario se resuelve con estado `useState` local.

**Scale/Scope**:
- 1 página (`NewSolicitudPage`), 1 formulario compartido (`SolicitudForm`, reutilizables en edit), 1 hook, 1 util de validación, 1 servicio + tipos.
- Ruta `/solicitudes/nueva` + CTA de entrada en Dashboard del cliente.

## Phased Plan

1. **Types + validación**: `src/types/solicitud.ts` en paridad con `ServiceRequestDTO` y `src/utils/solicitudValidation.ts` con los límites compartidos, con tests.
2. **Service + hook**: `solicitudService.create` (FormData, timeout de subida 120 s, mapeo de errores `ServiceRequestApiError`) y `useCreateSolicitud` con `isSubmittingRef`, con tests.
3. **Componente**: `SolicitudForm` con previews de fotos (`URL.createObjectURL`), catálogo de oficios vía `useTradesCatalog` y mensajes de error enrioplatense.
4. **Página + rutas**: `NewSolicitudPage` (estado form → success "¡Solicitud publicada!"), registro `/solicitudes/nueva` en `App.tsx` con `ProtectedRoute` y `DashboardLayout`; exclusiones de Header/Footer para `/solicitudes*`; CTAs del Dashboard (`my-solicitudes-cta`, `new-solicitud-cta`).
5. **Tests de página y smoke de integración** con Vitest + RTL.

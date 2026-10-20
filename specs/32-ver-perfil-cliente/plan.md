# Implementation Plan: US 32 - Ver Perfil del Cliente (Frontend)

**Feature**: `32-ver-perfil-cliente` | **Date**: 2026-10-19 | **Spec**: [spec.md](spec.md)

## Summary

Implementación en el frontend de la visualización del perfil de un Cliente para profesionales en AlToque, cumpliendo con la Constitución del Frontend:
1. Definición de tipos DTO en `src/types/clientProfile.ts` idénticos a los del backend.
2. Interceptor de token Bearer en `src/services/apiClient.ts` y servicio `src/services/clientProfile.ts`.
3. Hook reactivo `src/hooks/useClientProfile.ts` que administra el ciclo de vida y traduce los estados de error con mensajes específicos.
4. Componentes visuales desacoplados en `src/components/profile/` (`ClientProfileHeader`, `ClientRatingSummary`, `ClientActivityMetrics`, `ClientReviewsList`, `ClientProfileErrorState`, `ClientProfileLoadingSkeleton`).
5. Vista de página `src/pages/ClientProfilePage.tsx` y enrutamiento SPA mediante `react-router-dom` con rutas `/clients/:clientId` y `/clientes/:clientId`.
6. Enlaces documentados y demostrativos para simular el acceso desde el detalle de una solicitud y desde un chat activo mientras dichas vistas estén en desarrollo.
7. Suite exhaustiva de pruebas unitarias y de integración con Vitest y React Testing Library.

## Constitution Check

| Principio Constitucional | Estado | Justificación |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | PASSED | Componentes visuales delegan en el hook `useClientProfile`, el cual consume `clientProfileService`, que a su vez utiliza `apiClient`. Cero llamadas Axios en componentes. |
| **II. Strict Type Safety & Backend DTO Parity** | PASSED | `ClientProfile`, `ClientReview` y `ApiErrorResponse` modelados en `src/types/clientProfile.ts` replicando exactamente `ClientProfileResponseDTO` y `ClientReviewDTO`. Cero `any`. |
| **III. Client-Side Form & State Validation** | PASSED | Validación client-side del parámetro `clientId` numérico (Long del backend) antes o durante el procesamiento y captura estructurada de códigos de error 400, 401, 403, 404 y red. |
| **IV. Environment-Driven Configuration** | PASSED | Todas las peticiones se realizan a través de `apiClient` con `VITE_API_BASE_URL`. |
| **V. Developer Experience & Local Readiness** | PASSED | Cobertura completa de tests con `npm test`, verificación tipada con `npm run typecheck` y linting con `npm run lint`. |

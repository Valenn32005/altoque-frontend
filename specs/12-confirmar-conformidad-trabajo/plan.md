# Implementation Plan: US 12 — Confirmar Conformidad del Trabajo

**Branch**: `feature/us-12-conformidad-trabajo` | **Date**: 2026-11-09 | **Spec**: [specs/12-confirmar-conformidad-trabajo/spec.md](spec.md)

**Input**: Feature specification from `specs/12-confirmar-conformidad-trabajo/spec.md`

---

## Summary

Implementar la experiencia de confirmación de conformidad de servicio y registro de disconformidad preliminar (US 12) para el Cliente en AlToque, reproduciendo fielmente las pantallas prototipo (`us12-1.png`, `us12-2.png`, `us12-3.png`).
La solución provee la vista de detalle de solicitud para el cliente (`ClientSolicitudDetailPage`) accesible desde `/solicitudes/:id` y desde "Mis solicitudes", con el bloque de cotización aceptada y chat directo, la tarjeta lateral con el código único de confirmación de 6 dígitos ("Solo vos podés verlo") y advertencias pedagógicas, el modal interactivo y accesible "Iniciar reclamo" para registrar disconformidad sin compartir el código (hasta 500 caracteres), y la actualización de estado a "En disputa" con bloqueo preventivo del código de confirmación y acceso a "Tu reclamo".

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto)

**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React

**Storage**: `localStorage` (sesión de usuario vía `AuthContext`)

**Testing**: Vitest 5, jsdom, React Testing Library (`@testing-library/react`), `@testing-library/user-event`

**Target Platform**: Navegador Web moderno (Responsive Desktop & Mobile)

**Project Type**: Single Page Application (SPA)

**Performance Goals**:
- Carga de la vista de detalle de solicitud con código de confirmación en < 800 ms
- Apertura del diálogo modal "Iniciar reclamo" instantánea (< 50 ms)
- Feedback reactivo y transición de estado ante el envío de reclamo en < 300 ms

**Constraints**:
- Respetar rigurosamente el desacoplamiento `Component (UI) -> Hook -> Service (API Client) -> Backend API` (Constitución Principio I)
- Cero uso de `any`; paridad estricta de DTOs con la API backend (`ServiceRequestDTO`, `ServiceConfirmationCodeResponseDTO`, `InitiateClaimResponseDTO`) (Constitución Principio II)
- Validación de formulario en el cliente (límite 500 caracteres, sanitización y control de doble envío) (Constitución Principio III)
- Paridad visual estricta con las pantallas prototipo (`us12-1.png`, `us12-2.png`, `us12-3.png`) y sistema de tokens de AlToque (Constitución Principio VI)
- Mantener retrocompatibilidad y coexistencia con la vista de detalle del profesional en `/solicitudes/:id`

**Scale/Scope**: 1 vista de página de detalle para cliente (`ClientSolicitudDetailPage`), 1 enrutador polimórfico (`SolicitudDetailRouterPage`), 3 componentes modulares (`SolicitudConfirmationPanel`, `InitiateClaimDialog`, `SolicitudAcceptedQuotationCard`), 1 hook especializado (`useClientSolicitudDetail`), actualización a `solicitudService.ts` / mock y suite exhaustiva de tests unitarios y de integración.

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Justification / Implementation Detail |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | ✅ PASS | Los componentes UI (`ClientSolicitudDetailPage`, `SolicitudConfirmationPanel`, `InitiateClaimDialog`) no invocan `apiClient` ni `axios` directamente. La comunicación de red se encapsula en `solicitudService.ts` y se orquesta a través del hook `useClientSolicitudDetail`. |
| **II. Strict Type Safety & Backend DTO Parity** | ✅ PASS | Definición explícita de `ServiceConfirmationCodeResponse`, `InitiateClaimRequest`, `InitiateClaimResponse` y campos de US 12 en `ServiceRequest` (`src/types/solicitud.ts`). Cero uso de `any`. |
| **III. Client-Side Form & State Validation** | ✅ PASS | Validación de hasta 500 caracteres en la descripción del problema en el cliente, prevención de doble envío concurrente y feedback visual claro en el modal. |
| **IV. Environment-Driven Configuration** | ✅ PASS | Reutiliza la configuración centralizada de `apiClient` con `VITE_API_BASE_URL` y variables de entorno. |
| **V. Developer Experience & Local Readiness** | ✅ PASS | Implementación de mocks para `getConfirmationCode` e `initiateClaim` en `solicitudService.mock.ts` y escenarios reproducibles documentados en `quickstart.md`. |
| **VI. Visual Fidelity & UI Reference Compliance** | ✅ PASS | Cumplimiento pixel-level con los prototipos `us12-1.png`, `us12-2.png` y `us12-3.png`: disposición de dos columnas, tarjetas redondeadas con bordes `border-brand-line`, código destacado en caja verde suave, modal centrado y banner de notificación verde. |

---

## Project Structure

### Documentation (this feature)

```text
specs/12-confirmar-conformidad-trabajo/
├── spec.md              # Especificación funcional de requerimientos y criterios
├── plan.md              # Este plan de implementación
├── research.md          # Fase 0: Decisiones técnicas y arquitectura
├── data-model.md        # Fase 1: Modelos de datos, interfaces y transiciones de estado
├── quickstart.md        # Fase 1: Guía de ejecución y validación
├── contracts/           # Fase 1: Contratos REST y de componentes UI
│   └── api-contracts.md
├── checklists/
│   └── requirements.md  # Validación de calidad de la especificación
└── tasks.md             # Fase 2: Tareas de implementación (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── types/
│   └── solicitud.ts                        # DTOs y tipos: confirmationCode, claimInitiated, InitiateClaimRequest/Response
├── services/
│   ├── solicitudService.ts                 # getConfirmationCode, initiateClaim
│   └── solicitudService.mock.ts            # Mocks locales para US 12
├── hooks/
│   └── useClientSolicitudDetail.ts         # Orquestador de detalle de solicitud, cotización aceptada y estado de reclamo
├── components/
│   └── solicitudes/
│       ├── SolicitudConfirmationPanel.tsx  # Panel lateral: código de confirmación o bloqueo y reclamo
│       ├── SolicitudConfirmationPanel.test.tsx
│       ├── InitiateClaimDialog.tsx         # Modal accesible para redactar y confirmar disconformidad
│       ├── InitiateClaimDialog.test.tsx
│       ├── SolicitudAcceptedQuotationCard.tsx # Tarjeta de cotización contratada con acceso a chat
│       └── SolicitudAcceptedQuotationCard.test.tsx
├── pages/
│   ├── ClientSolicitudDetailPage.tsx       # Pantalla de detalle para Cliente (us12-1 y us12-3)
│   ├── ClientSolicitudDetailPage.test.tsx
│   ├── SolicitudDetailRouterPage.tsx       # Enrutador por rol para /solicitudes/:id
│   └── MisSolicitudesPage.tsx              # Enlace/acceso hacia /solicitudes/:id
└── App.tsx                                 # Actualización de ruta /solicitudes/:id para ambos roles
```

**Structure Decision**: Se mantiene la arquitectura por capas estándar del proyecto (`types` -> `services` -> `hooks` -> `components` -> `pages`), reutilizando `DashboardLayout`, tokens de Tailwind y componentes comunes (`Button`, `Alert`) sin introducir librerías de terceros innecesarias.

---

## Complexity Tracking

> **Sin violaciones a la constitución.** Todos los principios y estándares técnicos fueron cumplidos sin introducir complejidad accidental.

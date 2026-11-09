# Implementation Plan: Notificaciones dentro de la app para Profesional

**Branch**: `27-notificaciones-profesional` | **Date**: 2026-11-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/27-notificaciones-profesional/spec.md` y diseño de referencia `docs/ui-reference/Us27.png`.

## Summary

Implementar la experiencia de notificaciones en la aplicación para el usuario con rol Profesional, adaptando el centro de notificaciones existente (campana en Header/Sidebar, popover flotante, filtrado y gestión de lectura) para soportar las categorías específicas de profesional (`Todas`, `Cotizaciones`, `Estado de solicitudes`, `Pagos`), las variantes visuales diferenciadas para avisos urgentes (`URGENTE` con fondo suave y punto rojo), cotizaciones aceptadas (fondo azul y punto azul) y pagos liberados (icono `$`), garantizando fidelidad del 100% con `docs/ui-reference/Us27.png`.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)
**Primary Dependencies**: React 19, React Router 7, Tailwind CSS 3, Lucide React, Axios
**Storage**: LocalStorage (`al_toque_session`), React state y caché local de notificaciones
**Testing**: Vitest + React Testing Library (`@testing-library/react`)
**Target Platform**: Web responsive (escritorio y móviles)
**Project Type**: Single Page Application (SPA)
**Performance Goals**: Despliegue de popover < 100ms, filtrado instantáneo en memoria (< 50ms), marcado de lectura con respuesta optimista
**Constraints**: Cumplimiento irrestricto de la Constitución AlToque (separación UI/Servicios, TypeScript estricto sin `any`, tokens visuales y tipografía Poppins/Figtree de `docs/ui-reference/base.html`)
**Scale/Scope**: Componentes reutilizados y adaptados en `src/components/layout/`, `src/utils/notificationUtils.ts`, `src/types/notification.ts`, `src/services/notificationService.mock.ts` y tests.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Principle I: Component & Service Separation**: CUMPLIDO. Las peticiones y mutaciones se canalizan a través de `notificationService` y el hook `useNotifications`. La UI (`NotificationCard`, `NotificationPopover`, `NotificationBell`) solo consume estado y despacha eventos.
- **Principle II: Strict Type Safety & Backend DTO Parity**: CUMPLIDO. Modelos tipados e inmutables en `src/types/notification.ts`, uso de type guards sin `any`.
- **Principle III: Client-Side Form & State Validation**: CUMPLIDO. Validaciones y transiciones de estado de lectura en cliente con soporte resiliente de errores.
- **Principle IV: Environment-Driven Configuration**: CUMPLIDO. Utilización de variables `VITE_` y paths relativos en cliente HTTP.
- **Principle V: Developer Experience & Local Readiness**: CUMPLIDO. Mocks disponibles para desarrollo y testing sin backend obligatorio levantado.
- **Principle VI: Visual Fidelity & UI Reference Compliance**: CUMPLIDO. Réplica exacta de `docs/ui-reference/Us27.png` (colores, espaciados, badges, tipografías y sombras).

## Project Structure

### Documentation (this feature)

```text
specs/27-notificaciones-profesional/
├── plan.md              # Plan de implementación
├── research.md          # Hallazgos de investigación y arquitectura
├── data-model.md        # Definición de tipos y entidades
├── quickstart.md        # Guía de validación
├── contracts/           # Contratos de API
│   └── notifications-api.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
src/
├── types/
│   └── notification.ts               # Tipos extendidos (URGENT_REQUEST_ALERT, isUrgent, etc.)
├── utils/
│   └── notificationUtils.ts          # Categorías según rol (CLIENT vs PROFESSIONAL) y lógica de conteo
├── services/
│   └── notificationService.mock.ts   # Fixtures de profesional fieles a Us27.png
├── components/
│   └── layout/
│       ├── NotificationCard.tsx      # Soporte visual para variantes urgentes, cotización y pagos
│       ├── NotificationCategoryPills.tsx # Tabs dinámicas por rol
│       ├── NotificationPopover.tsx   # Panel flotante adaptado
│       └── NotificationBell.tsx      # Ruteo contextual según rol y click en notificaciones
└── test/
    ├── useNotifications.test.ts
    └── NotificationBell.test.tsx
```

# Implementation Plan: Notificaciones dentro de la app para Cliente (US-26)

**Branch**: `26-notificaciones-cliente` | **Date**: 2026-11-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/26-notificaciones-cliente/spec.md` y diseño visual de referencia en `docs/ui-reference/Us-26.png`.

## Summary

Implementar la experiencia completa de notificaciones in-app para usuarios Cliente con diseño fiel 1:1 a `docs/ui-reference/Us-26.png`. Incluye:
1. Menú desplegable/panel flotante refinado con cabecera de acciones, chips de filtro categorizados con contadores ("Todas", "Mensajes", "Cotizaciones", "Estado de solicitudes", "Pagos"), tarjetas de notificación enriquecidas con iconos, estados de lectura, enlaces directos a solicitudes/chats, y botón inferior "Ver todas las notificaciones".
2. Sincronización de badges numéricos en Header y Sidebar de `DashboardLayout`.
3. Simulador interactivo en el Dashboard ("Demo (solo prototipo)") con botones para disparar eventos entrantes ("Nueva cotización", "Trabajo finalizado", "Mensaje de chat", "Pago liberado", "Reiniciar") garantizando testabilidad inmediata en frontend.
4. Integración desacoplada respetando la Constitución de AlToque: Componentes -> Hooks -> Servicios -> API / SSE.

## Technical Context

**Language/Version**: TypeScript 5 (Strict mode)

**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Lucide React, Tailwind CSS 3

**Storage**: Local state, Session via localStorage (`al_toque_session`), SSE stream vía `chatStream`

**Testing**: Vitest 5 + jsdom + React Testing Library

**Target Platform**: Web (Desktop y Mobile responsive)

**Project Type**: Single Page Application (SPA Frontend)

**Performance Goals**: Apertura y renderizado de notificaciones en < 100ms, filtrado instantáneo en cliente, feedback en < 200ms al marcar lectura.

**Constraints**: Respetar tokens de color, tipografía y diseño de `docs/ui-reference/Us-26.png` y `docs/ui-reference/base.html`. Compatibilidad estricta con endpoints de backend existentes (`/api/v1/notifications`).

**Scale/Scope**: Vista de Dashboard de cliente, componente de cabecera/sidebar, soporte para decenas de notificaciones con scroll y filtros.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. Component & Service Separation**: La lógica de red se mantiene en `notificationService.ts`, el estado en `useNotifications.ts` y la presentación en `NotificationBell.tsx`, `NotificationPopover.tsx` y `NotificationDemoBar.tsx`.
- [x] **II. Strict Type Safety & Backend DTO Parity**: Extensión tipada de `AppNotification` y enums en `src/types/notification.ts`. Sin uso de `any`.
- [x] **III. Client-Side Form & State Validation**: Manejo seguro de listas vacías, transiciones de estados de lectura y fallbacks visuales ante errores de red.
- [x] **IV. Environment-Driven Configuration**: Reutilización de configuración base y variables `VITE_` sin hardcodear URLs absolutas.
- [x] **V. Developer Experience & Local Readiness**: Scripts estándar `npm run dev`, `npm run typecheck`, `npm run test` totalmente operativos.
- [x] **VI. Visual Fidelity & UI Reference Compliance**: Alineación absoluta con `docs/ui-reference/Us-26.png` (colores, espaciados, bordes redondeados, badges, tipografía e iconografía).

## Project Structure

### Documentation (this feature)

```text
specs/26-notificaciones-cliente/
├── spec.md              # Especificación funcional y criterios de aceptación
├── plan.md              # Este documento de planificación técnica
├── research.md          # Investigación de arquitectura y decisiones técnicas
├── data-model.md        # Entidades, tipados y máquinas de estados
├── quickstart.md        # Guía de validación y escenarios de prueba
├── contracts/
│   └── notifications-api.md  # Contrato de endpoints y contratos de componentes UI
└── checklists/
    └── requirements.md  # Checklist de calidad y completitud
```

### Source Code (repository root)

```text
src/
├── types/
│   └── notification.ts              # Tipos extendidos de notificación y filtros
├── services/
│   ├── notificationService.ts       # Cliente REST para notificaciones
│   └── notificationService.mock.ts  # Soporte mock y datos iniciales del prototipo US-26
├── hooks/
│   ├── useNotifications.ts          # Hook principal de notificaciones y eventos en tiempo real
│   └── useNotifications.test.ts     # Pruebas unitarias de hook
├── components/
│   ├── layout/
│   │   ├── DashboardLayout.tsx      # Integración de badges en Topbar y Sidebar
│   │   ├── NotificationBell.tsx     # Botón disparador con badge y popover anclado
│   │   ├── NotificationBell.test.tsx# Pruebas de integración del componente
│   │   └── NotificationPopover.tsx  # Panel flotante con filtros, lista y pie
│   └── dashboard/
│       └── NotificationDemoBar.tsx  # Barra de simulación interactiva según US-26
└── pages/
    └── NotificationsPage.tsx        # Página de historial completo ("Ver todas las notificaciones")
```

**Structure Decision**: Se mantiene la arquitectura modular existente del frontend de AlToque, extendiendo los módulos actuales de notificaciones sin alterar contratos preexistentes e incorporando los componentes visuales necesarios para coincidir al 100% con `Us-26.png`.

## Complexity Tracking

*No violations detected. Zero exceptions to the Constitution required.*

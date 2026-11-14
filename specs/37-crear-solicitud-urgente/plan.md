# Implementation Plan: Creación de Solicitud de Servicio Urgente (US 37)

**Branch**: `feature/us-37-Creacion-de-solicitudes-urgentes` | **Date**: 2026-11-13 | **Spec**: [specs/37-crear-solicitud-urgente/spec.md](spec.md)

**Input**: Feature specification from `/specs/37-crear-solicitud-urgente/spec.md`

## Summary

Habilitar en el frontend del Cliente el flujo completo de creación de una solicitud urgente: un acceso dedicado y visualmente diferenciado en el dashboard, un formulario en modo urgente (sin selección de fechas futuras y con disponibilidad fija "Lo antes posible"), un aviso obligatorio de tarifas diferenciadas y pago previo de la visita técnica con confirmación final, y la publicación de la solicitud marcada como urgente con insignia "Urgente" en confirmación, listado, detalle y feed profesional. Se reutiliza la arquitectura `página -> hook -> servicio -> apiClient`, el formulario compartido de solicitudes y la capacidad de urgencia del backend. El resultado de la notificación se informa con `notifiedProfessionalsCount`; las reglas de elegibilidad y notificación se definen exclusivamente en `contracts/service-requests-urgent.md`.

## Technical Context

**Language/Version**: TypeScript 5.x en modo estricto + React 19

**Primary Dependencies**: React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React, Vitest 5 + React Testing Library + jsdom

**Storage**: Backend REST (`/api/v1/clients/me/service-requests`) con persistencia en PostgreSQL; sesión JWT en `localStorage` (`al_toque_session`)

**Testing**: Vitest + React Testing Library; tests colocados (`Componente.tsx` → `Componente.test.tsx`), `MemoryRouter` y mocks de servicios

**Target Platform**: Navegador web responsive (desktop y mobile), SPA servida por Vite / Nginx

**Project Type**: Frontend SPA (módulo de solicitudes del Cliente)

**Performance Goals**: Publicación confirmada en menos de 2 minutos para el 90% de los usuarios; insignia visible de inmediato tras la respuesta; alertas disparadas por el backend en un máximo de 10 segundos cuando existe al menos un profesional elegible

**Constraints**: Sin llamadas HTTP desde componentes; tipos inmutables en paridad con los DTO del backend; validación client-side antes de enviar; bloqueo de doble envío; timeout global de API de 120 s sin modificar; fidelidad a los tokens visuales `brand-*` y a la maqueta del dashboard; no se agregan checkboxes para activar la urgencia

**Scale/Scope**: 1 ruta nueva (`/solicitudes/urgente`), 1 página, 1 variante del formulario compartido, 1 diálogo de confirmación, 1 badge reutilizable, 1 CTA de dashboard y los tests asociados

## Constitution Check

*GATE: Evaluado en pre-diseño y re-evaluado post-diseño.*

- [x] **Principio I: Component & Service Separation (NON-NEGOTIABLE)**
  *Cumple*: `NewUrgentSolicitudPage` y los componentes visuales no llaman a `axios`/`fetch`. La publicación se realiza mediante `useCreateSolicitud` → `solicitudService.create`, y la confirmación de condiciones vive en la capa de UI.
- [x] **Principio II: Strict Type Safety & Backend DTO Parity (NON-NEGOTIABLE)**
  *Cumple*: se extienden las interfaces inmutables de `src/types/solicitud.ts` (`CreateServiceRequestRequest.isUrgent`, `ServiceRequest.isUrgent` y el resultado de creación con `notifiedProfessionalsCount`) en paridad con `contracts/service-requests-urgent.md`. Sin `any`; los errores se manejan con `ServiceRequestApiError` y `unknown`.
- [x] **Principio III: Client-Side Form & State Validation (NON-NEGOTIABLE)**
  *Cumple*: se reutilizan las validaciones existentes de título, descripción, ubicación y fotos; en modo urgente se omiten las validaciones de días/franjas y se exige confirmación explícita de costos antes de enviar. El hook mantiene la protección anti-doble-envío (`isSubmittingRef`).
- [x] **Principio IV: Environment-Driven Configuration (12-Factor App)**
  *Cumple*: se reutiliza `apiClient` y `VITE_API_BASE_URL`; no se introducen URLs absolutas ni configuración hardcodeada.
- [x] **Principio V: Developer Experience & Local Readiness**
  *Cumple*: el flujo se ejecuta con `npm run dev`, se valida con `npm run lint`, `npm run typecheck`, `npm run test` y no requiere infraestructura adicional.
- [x] **Principio VI: Visual Fidelity & UI Reference Compliance (NON-NEGOTIABLE)**
  *Cumple*: no existen mockups específicos de US 37; el CTA urgente, el aviso de costos y el badge se construyen con los tokens `brand-*`, tipografías y patrones de tarjeta/estado del dashboard existente (`docs/ui-reference/dashboard-layout.html`), sin estilos ad-hoc.

## Backend Dependency

Las reglas de elegibilidad, notificación y comportamiento ante cero profesionales se definen exclusivamente en `contracts/service-requests-urgent.md` (§3). El backend ya implementa el alta con `is_urgent` y el despacho de alertas; esta feature requiere completar el contrato con `isUrgent` en los DTO de consulta/detalle y `notifiedProfessionalsCount` en la respuesta de creación, según §1–§2 del mismo archivo. La adecuación debe coordinarse con el repo backend, que comparte la misma rama.

## Project Structure

### Documentation (this feature)

```text
specs/37-crear-solicitud-urgente/
├── plan.md              # Este plan de implementación
├── research.md          # Decisiones técnicas y alternativas (Fase 0)
├── data-model.md        # Tipos, validaciones y máquina de estados (Fase 1)
├── quickstart.md        # Guía de validación end-to-end (Fase 1)
├── contracts/
│   └── service-requests-urgent.md  # Contrato de alta/listado con urgencia
├── checklists/
│   └── requirements.md  # Checklist de calidad de la especificación
└── tasks.md             # Generado por /speckit.tasks
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── dashboard/
│   │   ├── DashboardQuickActions.tsx        # Se renderiza también para Cliente (CTA convencional)
│   │   └── UrgentRequestCta.tsx             # NUEVO: acceso urgente diferenciado
│   └── solicitudes/
│       ├── SolicitudForm.tsx                # Se extiende con variante urgente
│       ├── UrgentBadge.tsx                  # NUEVO: insignia "Urgente" reutilizable
│       ├── UrgentConditionsDialog.tsx       # NUEVO: confirmación de costos y condiciones
│       ├── ProfessionalSolicitudCard.tsx    # Reutiliza UrgentBadge (feed profesional)
│       └── SolicitudSummaryHeader.tsx       # Reutiliza UrgentBadge (vista de detalle)
├── constants/
│   └── routes.ts                            # NEW_URGENT_SOLICITUD_PATH
├── hooks/
│   └── useCreateSolicitud.ts                # Recibe isUrgent y expone el conteo en created
├── pages/
│   ├── DashboardPage.tsx                    # CTA urgente + accesos rápidos del Cliente
│   ├── NewUrgentSolicitudPage.tsx           # NUEVO: página urgente, error/reintento y mensaje según conteo
│   ├── NewSolicitudPage.tsx                 # Sin cambios funcionales
│   └── MisSolicitudesPage.tsx               # Badge "Urgente" en el listado
├── services/
│   ├── solicitudService.ts                  # Envía is_urgent y tipa el conteo de notificados
│   └── solicitudService.mock.ts             # Propaga isUrgent y notifiedProfessionalsCount en modo mock
├── types/
│   └── solicitud.ts                         # isUrgent y notifiedProfessionalsCount
└── App.tsx                                  # Ruta protegida /solicitudes/urgente (CLIENT)
```

**Structure Decision**: se mantiene la estructura modular vigente del repositorio. La página nueva vive en `src/pages/`, los componentes reutilizables en `src/components/solicitudes/`, el acceso del dashboard en `src/components/dashboard/` y la ruta protegida se registra en `src/App.tsx` con el helper de `src/constants/routes.ts`. El formulario compartido se parametriza en lugar de duplicarse.

## Complexity Tracking

*No hay violaciones constitucionales que requieran justificación.*

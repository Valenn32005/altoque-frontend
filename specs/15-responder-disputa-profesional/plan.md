# Implementation Plan: US 15 — Responder a Disputa Iniciada por un Cliente (Profesional)

**Branch**: `us-15-responder-a-disputa` | **Date**: 2026-11-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/15-responder-disputa-profesional/spec.md`

## Summary

Permitir a los profesionales revisar reclamos iniciados por sus clientes, visualizar el estado del pago retenido ("Pendiente de Liberación"), supervisar el temporizador de 72 horas para ejercer su descargo, y presentar sus evidencias fotográficas (previas y posteriores) junto con registros de conversación, con validación exhaustiva en cliente y manejo de expiración de plazo, conforme al diseño `docs/ui-reference/US-15`.

## Technical Context

**Language/Version**: TypeScript 5.x (Strict mode: `strictNullChecks`, `noImplicitAny`, `useUnknownInCatchVariables`)
**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React (iconografía)
**Storage**: N/A (Frontend SPA consumiendo API REST / Mock Service)
**Testing**: Vitest 5, React Testing Library, jsdom
**Target Platform**: Navegadores Web Desktop / Responsive (Vite en puerto `4173`)
**Project Type**: React SPA (Marketplace de servicios)
**Performance Goals**: Carga de pantalla instantánea (< 1s local), validación de archivos e imágenes sin latencia de red, carga de fotos con feedback de progreso
**Constraints**:
- Respetar separación estricta: `Componente -> Hook -> Servicio -> API Client`.
- Respetar paleta y tokens de la Constitución (`docs/ui-reference/US-15` y `AlToque_flujo_completo_v2.html`).
- Validación estricta en cliente de tamaños (máx 5 MB por foto), formatos (.jpg, .png) y textos (500 chars descargo, 1000 chars chat).
- Soporte dual: Servicio real (`disputeService.real.ts`) y Mock (`disputeService.mock.ts`) conmutado por `VITE_ENABLE_MOCK_API`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Principle I: Component & Service Separation**: La lógica HTTP reside exclusivamente en `src/services/disputeService.real.ts` y `disputeService.mock.ts`. Los componentes consumen servicios a través de hooks o funciones del servicio.
- [x] **Principle II: Strict Type Safety & Backend DTO Parity**: Tipos explícitos definidos en `src/types/dispute.ts` sin uso de `any`.
- [x] **Principle III: Client-Side Form & State Validation**: Formularios validados antes de realizar peticiones HTTP (descargo <= 500 chars, chat <= 1000 chars, fotos 1-10 válidas <= 5 MB c/u).
- [x] **Principle IV: Environment-Driven Configuration**: Uso de variables Vite (`VITE_ENABLE_MOCK_API`, `VITE_API_BASE_URL`).
- [x] **Principle V: Developer Experience & Local Readiness**: Ejecutable con `npm run dev` y suite de tests con `npm run test`.
- [x] **Principle VI: Visual Fidelity & UI Reference Compliance**: Diseño derivado 1:1 de las capturas de `docs/ui-reference/US-15` (US15 · 01 a 06).

## Project Structure

### Documentation (this feature)

```text
specs/15-responder-disputa-profesional/
├── spec.md              # Especificación funcional validada
├── plan.md              # Este plan de implementación
├── research.md          # Registro de decisiones técnicas y arquitectónicas
├── data-model.md        # Definición de entidades, interfaces y diagramas
├── quickstart.md        # Guía de verificación manual y automatizada
├── contracts/           # Definición de contratos de API REST
│   └── dispute-professional-api.md
└── checklists/
    └── requirements.md  # Checklist de calidad de la especificación
```

### Source Code Layout

```text
src/
├── types/
│   └── dispute.ts                       # Extensión de interfaces y DTOs de disputa profesional
├── services/
│   ├── disputeService.real.ts           # Implementación real (getProfessionalDispute, submitDisputeEvidence)
│   ├── disputeService.mock.ts           # Implementación mock con datos de prueba
│   └── disputeService.ts                # Conmutador singleton según VITE_ENABLE_MOCK_API
├── hooks/
│   ├── useProfessionalDispute.ts        # Hook para cargar y gestionar estado de la disputa
│   └── useDisputeCountdown.ts          # Hook para cálculo regresivo del plazo de 72 horas
├── components/
│   └── disputes/
│       ├── DisputeCountdownTimerCard.tsx   # Tarjeta con temporizador regresivo de 72 horas
│       ├── DisputeRetainedPaymentCard.tsx   # Tarjeta lateral de pago retenido / pendiente de liberación
│       ├── DisputeImpartialReviewCard.tsx   # Tarjeta lateral de revisión imparcial del mediador
│       ├── DisputeEvidencePhotoUploader.tsx # Uploader de fotos previas/posteriores con validaciones
│       ├── DisputeChatLogSection.tsx       # Sección de texto / archivo .txt de chat
│       └── DisputeSubmittedSummaryCard.tsx # Resumen de evidencias confirmadas
├── pages/
│   └── disputes/
│       ├── ProfessionalDisputeNotificationPage.tsx  # Vista US15-01: Notificación inicial y detalle
│       ├── ProfessionalSubmitEvidencePage.tsx        # Vistas US15-02, 03, 04, 06: Formulario, errores y plazo vencido
│       └── ProfessionalDisputeSubmittedPage.tsx      # Vista US15-05: Confirmación de descargo enviado
├── constants/
│   └── routes.ts                        # Rutas canónicas para las páginas del profesional
└── App.tsx                              # Inclusión de rutas protegidas para rol 'PROFESSIONAL'
```

---

## Plan Phases

### Phase 0: Outline & Research
- Realizada y documentada en [`research.md`](./research.md).
- Resueltas las decisiones de ruteo (`/profesional/disputas/:disputeId/...`), DTOs de respuesta, uploader de fotos y temporizador de 72 horas.

### Phase 1: Design & Contracts
- Realizada y documentada en:
  - [`data-model.md`](./data-model.md): Estructuras de datos, estados y reglas de validación.
  - [`contracts/dispute-professional-api.md`](./contracts/dispute-professional-api.md): Endpoints `GET` y `POST` para la disputa y evidencias del profesional.
  - [`quickstart.md`](./quickstart.md): Guía de validación y escenarios de prueba.

### Phase 2: Tasks Preparation
- La siguiente etapa generará el plan de tareas ordenado y atómico en `tasks.md` mediante el comando `/speckit-tasks`.

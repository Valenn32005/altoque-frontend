# Implementation Plan: US 14 — Iniciar Reclamo o Disputa sobre un Trabajo

**Branch**: `US-014-Iniciar-reclamos-o-disputas` | **Date**: 2026-11-16 | **Spec**: [spec.md](file:///home/fedesavone/Escritorio/gestion/Frontend_AlToque/specs/14-iniciar-reclamo-disputa-trabajo/spec.md)

## Summary

Implementar la experiencia de usuario completa para que el Cliente pueda iniciar un reclamo o disputa formal sobre un servicio contratado, basado estrictamente en el diseño y los flujos documentados en `docs/ui-reference/US14_01.png` a `US14_08.png`.

El desarrollo abarca:
1. **Detalle del Servicio (`ClientSolicitudDetailPage`)**: visualización condicional del botón de reclamo según el estado del trabajo ("Realizado" con contador de 48h vs. vencido > 48h, y estado "Pendiente"), tarjeta pedagógica "Tu pago está protegido" y estado "En disputa".
2. **Página de Reclamo (`ClientInitiateClaimPage`)**: formulario estructurado de dos pasos (selección de motivo excluyente entre 4 opciones y carga de 1 a 10 fotografías con validación estricta en cliente de formato y peso individual de hasta 5 MB), resumen lateral del servicio y protección de pago.
3. **Página de Confirmación y Seguimiento (`ClientDisputeDetailPage` / estado post-envío)**: vista "Tu reclamo está en marcha" con código #REC-XXXX, estado de retención y bloque informativo de próximos pasos (72 h para descargo del profesional, revisión del mediador).
4. **Capa de Servicios (`disputeService.ts`)**: comunicación desacoplada con el backend de AlToque (`/api/v1/client/service-requests/{requestId}/dispute-eligibility`, `/api/v1/client/service-requests/{requestId}/disputes` con `multipart/form-data`, y `/api/v1/disputes/{disputeId}`), con soporte completo para mocks (`disputeService.mock.ts`).

## Technical Context

**Language/Version**: TypeScript 5.x (Strict mode)
**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Lucide React, Tailwind CSS 3
**Storage**: Backend REST API (`Backend_AlToque` en `http://localhost:8080`) / Local session storage (`al_toque_session`)
**Testing**: Vitest 5, React Testing Library, jsdom
**Target Platform**: Navegadores Web modernos (Desktop y Mobile responsive)
**Project Type**: React SPA (Frontend AlToque)
**Performance Goals**: Carga inmediata de formularios, validación instantánea de archivos en cliente (< 100 ms) sin congelar la UI.
**Constraints**:
- Respeto irrestricto de la Constitución: Desacoplamiento de componentes, servicios y hooks.
- Validación de archivos en el cliente antes de invocar a la API (solo formatos .jpg, .jpeg, .png y límite de 5 MB por foto).
- Fidelidad visual total con las referencias `US14_01.png` a `US14_08.png` usando tokens de Tailwind (`brand-green`, `brand-ink`, `brand-muted`, `brand-ice`, etc.).

## Constitution Check

- [x] **Principle I: Component & Service Separation**: La UI (`src/pages/ClientInitiateClaimPage.tsx`, etc.) consumirá hooks (`src/hooks/useDispute.ts`), los cuales delegarán en `src/services/disputeService.ts`. No habrá llamadas HTTP directas en componentes.
- [x] **Principle II: Strict Type Safety & Backend DTO Parity**: Interfaces definidas en `src/types/dispute.ts` con mapeo 1:1 de los esquemas OpenAPI del backend (`DisputeEligibilityResponseDTO`, `JobDisputeDetailResponseDTO`, etc.).
- [x] **Principle III: Client-Side Form & State Validation**: Se valida que haya al menos 1 motivo seleccionado y entre 1 y 10 fotos válidas (< 5MB, tipos mime permitidos) antes de realizar la petición HTTP.
- [x] **Principle IV: Environment-Driven Configuration**: Endpoints gestionados a través de `apiClient` respetando `VITE_API_BASE_URL` y soporte de `VITE_ENABLE_MOCK_API`.
- [x] **Principle V: Developer Experience & Local Readiness**: Implementación completa de mocks (`disputeService.mock.ts`) para que el flujo sea 100% testeable localmente aún sin backend activo.
- [x] **Principle VI: Visual Fidelity & UI Reference Compliance**: Diseño píxel a píxel alineado a `US14_01.png` - `US14_08.png`, usando componentes estándar (`DashboardLayout`, `Button`, `PageContainer`).

## Project Structure

### Documentation (this feature)

```text
specs/14-iniciar-reclamo-disputa-trabajo/
├── plan.md              # This file
├── research.md          # Technical research & decisions
├── data-model.md        # Entities, DTOs and state transitions
├── quickstart.md        # Step-by-step validation guide
├── contracts/
│   └── dispute-client-api.yaml # API contracts
└── checklists/
    └── requirements.md
```

### Source Code Layout

```text
src/
├── types/
│   └── dispute.ts                     # Modelos y DTOs de reclamos / disputas
├── services/
│   ├── disputeService.ts              # Switch singleton real / mock
│   ├── disputeService.real.ts         # Implementación HTTP Axios
│   ├── disputeService.mock.ts         # Implementación Mock para desarrollo y test
│   └── disputeService.test.ts         # Tests unitarios del servicio
├── hooks/
│   ├── useDisputeEligibility.ts       # Hook para verificar plazo y elegibilidad
│   ├── useInitiateDispute.ts          # Hook para gestión del formulario y fotos
│   └── useDisputeDetail.ts            # Hook para consulta de reclamo activo
├── components/
│   └── disputes/
│       ├── DisputeReasonSelector.tsx  # Selector de los 4 motivos
│       ├── DisputePhotoUploader.tsx   # Zona de carga y lista de fotos con validación
│       ├── DisputeServiceSummary.tsx  # Tarjeta lateral con detalle del servicio
│       ├── DisputeProtectedPaymentCard.tsx # Tarjeta "Tu pago está protegido"
│       └── DisputeNextStepsCard.tsx   # Bloque "Qué sigue" (72h, mediador, etc.)
├── pages/
│   ├── ClientInitiateClaimPage.tsx    # Pantalla principal de inicio de reclamo
│   ├── ClientInitiateClaimPage.test.tsx
│   ├── ClientDisputeDetailPage.tsx    # Pantalla de confirmación "Tu reclamo está en marcha"
│   └── ClientDisputeDetailPage.test.tsx
├── constants/
│   └── routes.ts                      # Nuevas rutas: /solicitudes/:id/reclamo, /solicitudes/:id/reclamo/:disputeId
└── App.tsx                            # Registro de rutas protegidas (ROL: CLIENT)
```

## Implementation Phases

### Phase 0: Outline & Research
- [x] Identificar contratos en el backend (`job-disputes-api.yaml` y controllers).
- [x] Analizar referencias visuales (`US14_01.png` a `US14_08.png`).
- [x] Documentar decisiones técnicas en `research.md`.

### Phase 1: Design & Contracts
- [x] Diseñar modelo de entidades y estados en `data-model.md`.
- [x] Crear especificación OpenAPI local en `contracts/dispute-client-api.yaml`.
- [x] Definir guía de prueba y validación rápida en `quickstart.md`.

### Phase 2: Implementation (Scheduled for `/speckit-tasks`)
- Tipos TypeScript e interfaces en `src/types/dispute.ts`.
- Servicio `disputeService` (real, mock y tests).
- Componentes UI modulares para formulario, fotos y resumen lateral.
- Páginas `ClientInitiateClaimPage` y `ClientDisputeDetailPage`.
- Enlace e integración en `ClientSolicitudDetailPage` (cálculo de 48h, tarjeta protegida y navegación).
- Rutas y protecciones en `routes.ts` y `App.tsx`.
- Tests unitarios y de integración con Vitest y Testing Library.

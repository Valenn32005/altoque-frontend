# Implementation Plan: US 08 — Comparar Cotizaciones Recibidas por Solicitud (Frontend)

**Branch**: `08-comparar-cotizaciones` | **Date**: 2026-11-03 | **Spec**: [specs/08-comparar-cotizaciones/spec.md](spec.md)

**Input**: Feature specification from `specs/08-comparar-cotizaciones/spec.md`

---

## Summary

Implementar la pantalla y flujo de visualización y comparación de cotizaciones recibidas por el Cliente para su solicitud de servicio, alineándose estrictamente con las referencias de diseño `docs/ui-reference/` (8.0, 8.1, 8.2 y 8.3). La experiencia incluye la cabecera contextual de la solicitud (`#ID · Activa`, contador `N cotizaciones`, datos y metadatos con iconos), el listado comparativo de tarjetas de cotización (precio, plazo, reputación ⭐, botón "Ver perfil completo" y botón "Aceptar cotización"), la vista de detalle ampliada en 2 columnas con antecedentes/reseñas y oferta (8.2), el estado vacío con reloj de arena (8.3), controles de ordenamiento/filtrado y la integración con las notificaciones de nuevas propuestas (8.1).

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto)

**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React

**Storage**: `localStorage` (sesión de usuario autenticado vía `AuthContext`)

**Testing**: Vitest 5, jsdom, React Testing Library (`@testing-library/react`), `@testing-library/user-event`

**Target Platform**: Navegador Web moderno (Responsive Desktop & Mobile)

**Project Type**: Single Page Application (SPA)

**Performance Goals**:
- Renderizado inicial completo de la lista de cotizaciones en < 1 segundo
- Transición entre vista de listado (8.0) y vista de detalle (8.2) en < 150 ms
- Reordenación optimista de cotizaciones en memoria en < 100 ms

**Constraints**:
- Respetar rigurosamente el desacoplamiento `Component (UI) -> Service (API Client) -> Backend API` (Constitución Principio I)
- Cero uso de `any`; paridad estricta de DTOs con la API backend (Constitución Principio II)
- Cumplimiento visual con la referencia de diseño `docs/ui-reference/` 8.0, 8.1, 8.2 y 8.3 y tokens de AlToque (Constitución Principio VI)
- Preservar la compatibilidad y no romper flujos preexistentes (US 19C de distancia y US 9 de aceptación de cotización)

**Scale/Scope**: 1 vista principal con subvista de detalle en 2 columnas, 4 subcomponentes modulares reutilizables, 1 hook orquestador y mocks en memoria actualizados.

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Justification / Implementation Detail |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | ✅ PASS | Componentes UI (`ClientQuotationsPage`, `ClientQuotationCard`, `ClientQuotationDetailView`) no invocan `apiClient` directamente. Se delega toda la comunicación HTTP a `quotationService.ts` y la orquestación a hooks (`useClientQuotations`, `useAcceptQuotation`). |
| **II. Strict Type Safety & Backend DTO Parity** | ✅ PASS | Definición explícita de `QuotationSummary`, `ServiceRequestQuotationsResponse`, `QuotationSortBy` y type guards en `src/types/quotation.ts`. Cero `any`. |
| **III. Client-Side Form & State Validation** | ✅ PASS | Validación de `requestId`, estados y parámetros de ordenamiento antes del despacho HTTP y control preventivo de errores. |
| **IV. Environment-Driven Configuration** | ✅ PASS | Reutiliza `apiClient` con `VITE_API_BASE_URL` y soporte de mocks vía `VITE_ENABLE_MOCK_API`. |
| **V. Developer Experience & Local Readiness** | ✅ PASS | Mock completo en memoria actualizado en `quotationService.mock.ts` permitiendo pruebas completas offline de las pantallas 8.0, 8.2 y 8.3 sin backend. Guía en `quickstart.md`. |
| **VI. Visual Fidelity & UI Reference Compliance** | ✅ PASS | Reproduce fielmente las pantallas 8.0 (listado con metadatos y tarjetas), 8.1 (notificación), 8.2 (detalle en 2 columnas con reseñas) y 8.3 (estado vacío con reloj de arena) respetando la paleta de Cliente y tokens de AlToque. |

---

## Project Structure

### Documentation (this feature)

```text
specs/08-comparar-cotizaciones/
├── plan.md              # Este plan de implementación
├── research.md          # Fase 0: Decisiones técnicas y matriz de componentes
├── data-model.md        # Fase 1: DTOs, modelos de vista y estados
├── quickstart.md        # Fase 1: Guía de ejecución y validación manual
├── contracts/           # Fase 1: Contrato OpenAPI de la API
│   └── client-quotations-api.yaml
└── checklists/
    └── requirements.md  # Checklist de calidad de especificación
```

### Source Code Layout

```text
src/
├── types/
│   └── quotation.ts                              # DTOs: QuotationSortBy, ServiceRequestQuotationsResponse, campos rating/reviews
├── services/
│   ├── quotationService.ts                       # Métodos listForRequest con soporte de ordenamiento y nuevo DTO
│   └── quotationService.mock.ts                  # Mock en memoria con escenarios para 8.0, 8.2 y 8.3
├── hooks/
│   └── useClientQuotations.ts                    # Hook orquestador de cotizaciones, ordenamiento, filtros y detalle
├── components/solicitudes/
│   ├── SolicitudSummaryHeader.tsx                # Tarjeta de cabecera (#ID · Activa, badge cotizaciones, metadatos 8.0/8.3)
│   ├── ClientQuotationCard.tsx                   # Tarjeta de cotización recibida (8.0) con rating, precio, plazo y acciones
│   ├── ClientQuotationDetailView.tsx             # Vista de detalle en 2 columnas (8.2): bio/reseñas + cotización/aceptar
│   ├── ClientQuotationsEmptyState.tsx            # Estado vacío con icono Hourglass (8.3)
│   └── ClientQuotationSortFilter.tsx             # Barra de ordenamiento (precio, rating, tiempo, fecha) y filtro
└── pages/
    ├── ClientQuotationsPage.tsx                  # Página orquestadora de cotizaciones para el Cliente
    ├── ClientQuotationsPage.test.tsx             # Tests unitarios e integración del listado y ordenamiento
    └── ClientQuotationsDetail.test.tsx           # Tests unitarios de la vista de detalle (8.2)
```

---

## Complexity Tracking

*No constitution violations or unjustified architectural patterns identified. All implementations leverage existing AlToque architectural abstractions.*

---

## Post-Design Constitution Re-Evaluation

Tras la culminación de la Fase 1 (Research, Data Model, Contracts y Quickstart), el diseño técnico:
- Mantiene estricto desacoplamiento UI-Servicio sin filtración de llamadas de red a los componentes.
- Garantiza cobertura total de tipado TypeScript estricto compatible tanto con el backend actual como con la extensión de US 08.
- Garantiza la fidelidad visual total con las referencias `8.0`, `8.1`, `8.2` y `8.3`.
- Habilita desarrollo y testeo continuo en modo offline mediante `quotationService.mock.ts`.

# Implementation Plan: US 23 — Ver Mis Cotizaciones (Frontend)

**Feature Branch**: `23-ver-mis-cotizaciones`
**Created**: 2026-10-31
**Status**: Ready
**Specification**: [spec.md](spec.md)

---

## Technical Context

- **Stack**: React 19, TypeScript 5 (strict), Vite 8, React Router 7, Tailwind CSS 3, Lucide React, Vitest.
- **Backend API Endpoints**:
  - `GET /api/v1/professionals/me/quotations?status={status}&page={page}&size={size}`
  - `GET /api/v1/professionals/me/quotations/{id}`
- **Mocking System**: Soporte con `VITE_ENABLE_MOCK_API` en `src/services/quotationService.mock.ts`.
- **Architectural Pattern**:
  - Presentation: `src/pages/ProfessionalQuotationsPage.tsx`, `src/components/quotations/`
  - Custom Hooks: `src/hooks/useProfessionalQuotations.ts`, `src/hooks/useProfessionalQuotationDetail.ts`
  - Services: `src/services/quotationService.ts`, `src/services/quotationService.mock.ts`
  - Types: `src/types/quotation.ts`

---

## Constitution Check

*Gate evaluation against `.specify/memory/constitution.md`:*

- [x] **Principle I: Component & Service Separation**: No direct API calls in UI components. Logic cleanly separated into `quotationService.ts` and React hooks.
- [x] **Principle II: Strict Type Safety & Backend DTO Parity**: Full TypeScript interfaces matching OpenAPI specification from backend US 23. Zero `any`.
- [x] **Principle III: Client-Side Form & State Validation**: Filter parameters and IDs validated before querying.
- [x] **Principle IV: Environment-Driven Configuration**: Uses configured `apiClient` relying on environment variables.
- [x] **Principle V: Developer Experience & Local Readiness**: Full mock implementation provided in `quotationService.mock.ts` for offline/isolated development.
- [x] **Principle VI: Visual Fidelity & UI Reference Compliance**: Uses `DashboardLayout` ('professional' variant), AlToque design tokens (`brand-*`), Lucide icons and responsive cards.

---

## Phases & Deliverables

### Phase 0: Research & Alignment (Complete)
- [x] `research.md`: Decisión de rutas (`/mis-cotizaciones`), iconos, endpoints y navegación.

### Phase 1: Design & Contracts (Complete)
- [x] `data-model.md`: DTOs `ProfessionalQuotationSummary`, `PagedProfessionalQuotationSummary`, `ProfessionalQuotationDetail`, `ProfessionalQuotationStatusFilter`.
- [x] `contracts/quotation-client-contract.md`: Firma del servicio y mapeo de errores HTTP.
- [x] `quickstart.md`: Procedimiento de verificación automatizada y manual.

### Phase 2: Implementation (Scheduled for `/speckit-tasks` & `/speckit-implement`)
1. **Types**: Expandir `src/types/quotation.ts` con DTOs y type guards para listado y detalle del profesional.
2. **Services & Mocks**:
   - Extender `src/services/quotationService.ts` con `listMyQuotations` y `getMyQuotationDetail`.
   - Extender `src/services/quotationService.mock.ts` con mocks realistas en memoria.
   - Tests unitarios de servicios y mocks.
3. **Hooks**:
   - `src/hooks/useProfessionalQuotations.ts` con soporte de filtrado por estado, paginación y manejo de errores.
   - `src/hooks/useProfessionalQuotationDetail.ts` para carga del detalle.
   - Tests de hooks con React Testing Library y Vitest.
4. **UI Components & Pages**:
   - Componentes para tarjetas de cotización (`ProfessionalQuotationCard`), badge de estado y modal/panel de detalle (`ProfessionalQuotationDetailModal`).
   - `src/pages/ProfessionalQuotationsPage.tsx` con tabs de filtro, estados vacío/loading/error y layout profesional.
   - Integración de rutas en `src/constants/routes.ts` y `src/App.tsx`.
   - Acceso desde `DashboardLayout` y `Header`.
   - Tests de integración de la página.

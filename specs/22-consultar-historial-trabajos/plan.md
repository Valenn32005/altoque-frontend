# Implementation Plan: US 22 — Consultar Historial de Trabajos y Liquidaciones

**Branch**: `feature/us-22-historial-trabajo` | **Date**: 2026-11-13 | **Spec**: [specs/22-consultar-historial-trabajos/spec.md](spec.md)

**Input**: Feature specification from `/specs/22-consultar-historial-trabajos/spec.md` y prototipos visuales `us-22-1.png` a `us-22-10.png`.

## Summary

Implementar en el frontend de AlToque la experiencia completa para que los usuarios con rol Profesional puedan consultar su historial de trabajos y el detalle financiero de liquidación de cada servicio:
1. **Historial de Trabajos (`/mis-trabajos`)**: Vista con pestañas mutuamente excluyentes "En curso" (`HIRED`) y "Completados" (`COMPLETED`), contadores dinámicos, tarjetas con datos clave del servicio (`#SRV-...`, cliente, fecha, descripción), barra de período temporal con modal para seleccionar "Este mes" o "Rango personalizado", y estados vacíos/errores con opción de reintento.
2. **Liquidación del Servicio (`/mis-trabajos/:id/liquidacion`)**: Acceso directo desde cada tarjeta que muestra el total cobrado, el desglose de visita técnica (arancelada o no aplicada) y el cobro de cierre al concluir (cobrado o pendiente), tarjeta de contexto del servicio y navegación de retorno preservando el estado previo.
3. **Capa de Servicios y Mocks**: Cliente HTTP modular en `workHistoryService.ts` alineado estrictamente a los DTOs del backend (`PagedProfessionalWorkHistoryDTO`, `WorkFinancialSummaryDTO`), con implementación mock completa para desarrollo desacoplado (`workHistoryService.mock.ts`).

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto: `strictNullChecks`, `noImplicitAny`, `useUnknownInCatchVariables`).

**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React (iconos).

**Storage**: `localStorage` para persistencia de sesión JWT (`al_toque_session`). Memoria en React (`useState`/`useCallback`) para filtros y paginación.

**Testing**: Vitest 5 + jsdom + React Testing Library.

**Target Platform**: Navegador Web moderno (Desktop / Mobile responsivo).

**Project Type**: Single Page Application (SPA) React con Vite 8.

**Performance Goals**: Renderizado de listados y conmutación de pestañas en < 1 segundo; feedback inmediato en cambios de filtro; sin flashes ni recargas completas de página.

**Constraints**:
- Cumplimiento de la constitución de AlToque (desacoplamiento estricto Component -> Hook -> Service -> apiClient).
- Cero uso de `any` en modelos de datos.
- Coherencia visual total con los prototipos `us-22-1.png` a `us-22-10.png` usando Tailwind y tokens `brand-*`.
- Manejo resiliente de fallos de red con estados de error y botón de reintento.

**Scale/Scope**: 2 pantallas principales (`ProfessionalWorkHistoryPage`, `WorkSettlementDetailPage`), 1 modal (`DatePeriodFilterModal`), 4 componentes visuales específicos (`WorkHistoryCard`, `WorkHistorySummaryCard`, `WorkHistoryEmptyState`, `WorkHistoryErrorState`), 1 servicio (`workHistoryService` + mock), 2 hooks (`useWorkHistory`, `useWorkFinancialSummary`), y suites de pruebas asociadas.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Cumplimiento |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | **PASS** | Las páginas y componentes no invocan `apiClient` ni `axios` directamente. La comunicación de red se encapsula en `workHistoryService.ts` y la orquestación en los hooks `useWorkHistory` y `useWorkFinancialSummary`. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASS** | Tipos explícitos e inmutables en `src/types/workHistory.ts` con paridad 1:1 respecto a los DTOs del backend de `022-profesional-historial-trabajos` (`ProfessionalWorkHistoryItemDTO`, `PagedProfessionalWorkHistoryDTO`, `WorkFinancialSummaryDTO`). Cero `any`. |
| **III. Client-Side Form & State Validation** | **PASS** | El selector de rango personalizado valida exhaustivamente que `Desde` y `Hasta` sean fechas válidas y que `Desde <= Hasta` antes de permitir despachar la consulta. |
| **IV. Environment-Driven Configuration** | **PASS** | Utiliza `apiClient` con la URL base de entorno y el flag `VITE_ENABLE_MOCK_API` para alternar entre el servicio real y el servicio mock en memoria. |
| **V. Developer Experience & Local Readiness** | **PASS** | Soporta ejecución offline/local inmediata mediante `workHistoryService.mock.ts` y ejecución de tests colocados mediante `npm run test`. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASS** | Diseñado respetando pixel a pixel la paleta de colores institucional del profesional (azul `--brand-blue`, sin verde de cliente), tipografías, tarjetas y componentes visuales exhibidos en los prototipos `us-22-1.png` a `us-22-10.png` dentro de `DashboardLayout`. |

## Project Structure

### Documentation (this feature)

```text
specs/22-consultar-historial-trabajos/
├── spec.md                  # Especificación funcional de requisitos
├── plan.md                  # Plan de implementación técnica (este archivo)
├── research.md              # Investigación de arquitectura y decisiones
├── data-model.md            # Modelado de datos, DTOs y validaciones
├── quickstart.md            # Guía rápida de validación interactiva y tests
├── contracts/
│   ├── work-history-api.md  # Contrato de endpoints HTTP del backend
│   └── ui-contracts.md      # Contratos de componentes, hooks y rutas
├── checklists/
│   └── requirements.md      # Checklist de validación de calidad de la spec
└── tasks.md                 # Desglose de tareas ejecutables (fase siguiente)
```

### Source Code Layout

```text
src/
├── types/
│   └── workHistory.ts                               # DTOs, interfaces y tipos de estado/filtro
├── services/
│   ├── workHistoryService.ts                        # Servicio real con apiClient
│   ├── workHistoryService.mock.ts                   # Simulación en memoria para mock mode
│   ├── workHistoryService.test.ts                   # Tests unitarios del servicio HTTP
│   └── workHistoryService.mock.test.ts              # Tests de coherencia del mock
├── hooks/
│   ├── useWorkHistory.ts                            # Hook para listado, pestañas y filtros
│   ├── useWorkHistory.test.ts                       # Tests del hook de historial
│   ├── useWorkFinancialSummary.ts                   # Hook para liquidación del servicio
│   └── useWorkFinancialSummary.test.ts              # Tests del hook de liquidación
├── components/
│   ├── workHistory/
│   │   ├── WorkHistoryCard.tsx                      # Tarjeta de trabajo en el historial
│   │   ├── WorkHistoryCard.test.tsx                 # Tests de la tarjeta
│   │   ├── WorkHistorySummaryCard.tsx               # Panel lateral "Tu actividad, al día"
│   │   ├── DatePeriodFilterModal.tsx                # Modal selector de período (Este mes / Rango)
│   │   ├── DatePeriodFilterModal.test.tsx           # Tests del modal de filtro
│   │   ├── WorkHistoryEmptyState.tsx                # Estado vacío con restablecer período
│   │   └── WorkHistoryErrorState.tsx                # Estado de error con reintento
│   ├── settlements/
│   │   ├── ServiceSettlementHeroCard.tsx            # Tarjeta de total cobrado (en curso / completado)
│   │   └── ServiceSettlementBreakdownCard.tsx       # Desglose de visita técnica y cierre
│   └── layout/
│       └── FloatingSidebar.tsx                      # Adición del ítem "Historial de trabajos"
├── pages/
│   ├── ProfessionalWorkHistoryPage.tsx              # Pantalla principal: /mis-trabajos
│   ├── ProfessionalWorkHistoryPage.test.tsx         # Tests de la pantalla de historial
│   ├── WorkSettlementDetailPage.tsx                 # Pantalla de liquidación: /mis-trabajos/:id/liquidacion
│   └── WorkSettlementDetailPage.test.tsx            # Tests de la pantalla de liquidación
├── constants/
│   └── routes.ts                                    # Rutas PROFESSIONAL_WORK_HISTORY_PATH y helpers
└── App.tsx                                          # Registro de rutas y layouts protegidos
```

**Structure Decision**: Sigue la arquitectura estándar del proyecto AlToque, ubicando DTOs en `types/`, llamadas en `services/`, lógica asíncrona en `hooks/`, componentes reutilizables en `components/workHistory/` y vistas en `pages/`, manteniendo los tests colocados (`.test.tsx` / `.test.ts`) junto a cada unidad.

## Complexity Tracking

> **No se identifican violaciones a la constitución de AlToque.** Todos los principios arquitectónicos y de separación de capas se cumplen de forma estricta.

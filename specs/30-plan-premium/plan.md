# Implementation Plan: Plan Premium (US 30)

**Branch**: `30-plan-premium` | **Date**: 2026-11-17 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/30-plan-premium/spec.md`, contratos del backend verificados en `../Backend_AlToque/specs/030-plan-premium/contracts/*.json`, y el contrato real implementado en `SubscriptionPlanController`, `ProfessionalSubscriptionController` y `ProfessionalMetricsController`.

---

## Summary

Implementar en el frontend de AlToque la experiencia completa de Planes Premium (US 30): comparativa de planes desde el menú Corona, checkout simulado con medios de pago amigables, gestión del plan activo y cancelación de renovación, límite de oficios por plan en registro/onboarding/edición de perfil, insignia "Profesional PRO", comisión de visita ajustada por plan, y panel de métricas exclusivo de Plan Max con vista de acceso bloqueado ante `403 PLAN_UPGRADE_REQUIRED`.

La solución se integra al stack existente (**React 19, TypeScript estricto, Vite 8, Tailwind CSS 3, React Router DOM 7, Axios 1.x, Lucide React, Vitest 5 + React Testing Library + jsdom**) sin dependencias nuevas y respetando el contrato de capas de la constitución: `components/pages → hooks → services → apiClient`.

Piezas principales:

1. **Servicio y tipos nuevos**: `subscriptionService` (+ mock) con catálogo de planes, suscripción propia, checkout, cancelación de renovación y métricas; tipos inmutables en `src/types/subscription.ts` con paridad exacta de DTOs.
2. **Página de planes** (`/planes`) bajo `DashboardLayout` con `allowedRoles: ['PROFESIONAL']`, tres tarjetas comparativas, alternador Mensual/Anual y estado del plan activo.
3. **Checkout modal** de 3 pasos (plan/ciclo → medio de pago → confirmación) que mapea la selección amigable a `APRO`/`WALLET` y refresca el plan sin reiniciar sesión.
4. **Límite de oficios por plan** en tres superficies: registro (tope fijo de 2 del Plan Estándar), onboarding y edición de perfil (tope desde `maxTrades` de la suscripción), con bloqueo preventivo y manejo del `409 SUBSCRIPTION_LIMIT_EXCEEDED` como red de seguridad.
5. **Insignia PRO/MAX** en tarjetas de búsqueda, cotizaciones y ficha pública (los tres DTOs exponen `badge`; el perfil público se agregó en el backend para esta feature).
6. **Comisión de visita ajustada por plan** informada por el backend en `effectiveCommissionRate`, con derivación del catálogo solo como fallback.
7. **Panel de métricas** (`/metricas`) visible para todos los profesionales, con vista de "acceso bloqueado" + CTA "Hacete Max" cuando el backend responde `403 PLAN_UPGRADE_REQUIRED`.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto: `strictNullChecks`, `noImplicitAny`, `useUnknownInCatchVariables`) / ECMAScript 2022 / Node.js 18+ (Docker usa `node:20-alpine`)

**Primary Dependencies**:
- React 19
- React Router DOM 7
- Axios 1.x (cliente centralizado en `src/services/apiClient.ts`, timeout global de 120 s)
- Tailwind CSS 3 (tokens `brand-*`)
- Lucide React (íconos, incluido `Crown`)
- Vitest 5 + React Testing Library + jsdom

**Build Tool / Bundler**: Vite 8 (`npm run build` ejecuta `tsc` antes de `vite build`)

**Package Manager**: npm

**Storage**:
- `localStorage` para la sesión (`al_toque_session`).
- Mock en memoria por servicio cuando `VITE_ENABLE_MOCK_API === 'true'`.
- Token Bearer inyectado por `apiClient`; no se agrega persistencia nueva.

**Testing**:
- `npm run test` (Vitest, tests colocados `Foo.tsx` → `Foo.test.tsx`).
- Componentes con `MemoryRouter`; servicios mockeados con `vi.mock`, sin golpear `apiClient`.
- Orden de cierre: `npm run lint` → `npm run typecheck` → `npm run test`.

**Target Platform**: navegadores web modernos, responsive desde 360 px.

**Project Type**: Single Page Application (SPA).

**Performance Goals**:
- El alternador Mensual/Anual actualiza los importes en menos de 100 ms sin recargar (SC-002).
- Una sola petición de suscripción por pantalla montada; el catálogo se pide una vez y se reutiliza en las tarjetas.
- Cero checkout duplicado por doble submit (bloqueo reactivo del botón + guard de referencia).
- El límite de oficios se resuelve en memoria a partir de datos ya cargados; sin requests extra por cada oficio del catálogo.

**Constraints**:
- **Sin dependencias nuevas**: sin librerías de formularios, validación ni MSW.
- **Contrato de capas**: ningún componente llama `axios`/`fetch`; el estado asíncrono vive en hooks.
- **Paridad de DTOs**: requests/responses tipados en `src/types/subscription.ts`; prohibido `any`.
- **Sin precios ni beneficios hardcodeados**: todo sale de `GET /api/v1/subscriptions/plans`.
- **Clave de error US 30**: los bodies de error usan la clave `error` (no `code`); el mapeo debe leer `error` y `message`.
- **Timeout global intacto**: no se modifica el `120000` ms de `apiClient`; el checkout no necesita timeout propio.
- **SSE y chat intactos**: esta feature no toca `chatStream` ni el bus de eventos.
- **Mock con paridad funcional**: el mock debe reproducir límites, códigos de rechazo y `403` de métricas para que los tests de UI sean significativos.

**Scale/Scope**:
- 1 feature, 2 rutas nuevas (`/planes`, `/metricas`).
- ~8 componentes nuevos, 1 servicio nuevo + mock, 4 hooks, 1 utilidad de beneficios y 1 de errores.
- 3 superficies existentes modificadas por el límite de oficios (registro, onboarding, edición de perfil) y 3 por la insignia/comisión (tarjeta de búsqueda, cotizaciones, aviso de comisión).
- ~35 archivos tocados, sin migraciones ni cambios de backend pendientes: `badge` en la ficha pública y `effectiveCommissionRate` en la suscripción ya se implementaron en `../Backend_AlToque` (rama `feature/us-30-plan-premium`).

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :---: | :--- |
| **I. Component & Service Separation** | PASSED | Todas las llamadas HTTP quedan en `src/services/subscriptionService.ts` (+ `.mock.ts`) y en los servicios existentes (`professionalService`, `authService`). El estado asíncrono se orquesta en `useSubscriptionPlans`, `useMySubscription`, `useCheckoutSubscription` y `usePlanBenefits`. Las páginas y componentes solo renderizan y capturan eventos. |
| **II. Strict Type Safety & Backend DTO Parity** | PASSED | `src/types/subscription.ts` replica los DTOs verificados: `SubscriptionPlanResponse` (`maxTrades: number \| null`, `badge: 'PRO' \| 'MAX' \| null`), `ProfessionalSubscriptionResponse` (fechas ISO nullable, `activeTradesCount`, `maxTrades`, `badge`, `effectiveCommissionRate: number \| null`), `SubscriptionCheckoutRequest/Response`, `CancelRenewalResponse`, `ProfessionalMetricsResponse`. Sin `any`; errores tipados con `SubscriptionServiceError` (`status`, `code`, `message`). |
| **III. Client-Side Form & State Validation** | PASSED | El checkout valida medio de pago, plan y ciclo antes de enviar; el límite de oficios se bloquea preventivamente con `maxTrades` y `activeTradesCount`, dejando el `409` como red de seguridad. La cancelación de renovación exige confirmación explícita en el diálogo. |
| **IV. Environment-Driven Configuration** | PASSED | No se agregan URLs absolutas: todo pasa por `apiClient` (base URL por `VITE_API_BASE_URL`) y por el proxy de Vite en desarrollo. El mock se activa con `VITE_ENABLE_MOCK_API`. |
| **V. Developer Experience & Local Readiness** | PASSED | Sin pasos nuevos: `npm run dev`, `npm run test`, `npm run typecheck` y `npm run lint` alcanzan. El mock permite validar la feature sin backend. `quickstart.md` documenta ambos caminos. |
| **VI. Visual Fidelity & UI Reference Compliance** | PASSED | La maquetación sigue `docs/ui-reference/planes.jpg` y `dashboard-layout.html`, con tokens `brand-*`, tipografías Poppins/Figtree y estados hover/focus/disabled existentes. No se introducen estilos ad-hoc. |

**Post-design re-check (Phase 1)**: sin cambios de estado; los artefactos de diseño no agregan dependencias ni rompen el contrato de capas.

---

## Project Structure

### Documentation (this feature)

```text
specs/30-plan-premium/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones y divergencias verificadas
├── data-model.md        # Fase 1: entidades, tipos y transiciones
├── quickstart.md        # Fase 1: validación end-to-end
├── contracts/
│   ├── backend-subscription-api.yaml   # Contrato OpenAPI de los endpoints US 30
│   └── ui-contracts.md                 # Contratos de UI y de límite de oficios
├── checklists/requirements.md
└── spec.md
```

### Source Code (repository root)

```text
src/
├── types/
│   └── subscription.ts                     # NUEVO: DTOs US 30 y beneficios derivados
├── services/
│   ├── subscriptionService.ts              # NUEVO: catálogo, suscripción, checkout, cancelación, métricas
│   ├── subscriptionService.mock.ts         # NUEVO: mock en memoria con paridad de errores
│   ├── professionalService.ts              # EXTENDER: tipo de error del 409 y límite en mock
│   └── professionalService.mock.ts         # EXTENDER: aplicar tope de oficios por plan
├── hooks/
│   ├── useSubscriptionPlans.ts             # NUEVO: catálogo comparativo
│   ├── useMySubscription.ts                # NUEVO: suscripción propia + refetch
│   ├── useCheckoutSubscription.ts          # NUEVO: checkout + cancelación de renovación
│   ├── usePlanBenefits.ts                  # NUEVO: beneficios derivados del plan vigente
│   └── useMyProfessionalProfile.ts         # EXTENDER: exponer error de límite al perfil
├── pages/
│   ├── PlansPage.tsx                       # NUEVO: comparativa + estado del plan + cancelación
│   └── ProfessionalMetricsPage.tsx         # NUEVO: métricas Max + vista bloqueada
├── components/
│   ├── plans/
│   │   ├── PlanCard.tsx                    # NUEVO: tarjeta comparativa + CTA por estado
│   │   ├── BillingCycleToggle.tsx          # NUEVO: Mensual / Anual
│   │   ├── PlanBenefitsList.tsx            # NUEVO: bullets derivados del catálogo
│   │   ├── CheckoutModal.tsx               # NUEVO: selección de plan/ciclo/medio de pago
│   │   ├── CancelRenewalDialog.tsx         # NUEVO: confirmación de cancelación
│   │   └── TradeLimitNotice.tsx            # NUEVO: aviso de límite + CTA a /planes
│   ├── metrics/
│   │   ├── MetricsPanel.tsx                # NUEVO: tarjetas de precios promedio y tendencia
│   │   └── MetricsLockedView.tsx           # NUEVO: preview + CTA "Hacete Max"
│   ├── search/ProfessionalSearchCard.tsx   # EXTENDER: insignia PRO/MAX
│   ├── quotations/…                        # EXTENDER: insignia en cotización
│   ├── auth/professional/ProfessionalRegistrationFlow.tsx  # EXTENDER: tope de 2 oficios
│   ├── onboarding/OnboardingWizard.tsx     # EXTENDER: bloqueo preventivo por plan
│   └── profile/edit/ProfessionalProfileEditForm.tsx        # EXTENDER: bloqueo preventivo por plan
├── utils/
│   ├── planBenefits.ts                     # NUEVO: bullets, formato de precio y límite
│   ├── subscriptionErrorMessages.ts        # NUEVO: mapeo de errores US 30
│   ├── authErrorMessages.ts                # EXTENDER: case SUBSCRIPTION_LIMIT_EXCEEDED
│   ├── profileErrorMessages.ts             # EXTENDER: rama 409 con mensaje del backend
│   └── visitCostCommission.ts              # EXTENDER: tasa efectiva según plan
├── constants/routes.ts                     # EXTENDER: PLANS_PATH, METRICS_PATH
├── App.tsx                                 # EXTENDER: rutas /planes y /metricas
└── components/layout/FloatingSidebar.tsx   # EXTENDER: ítem Corona para profesionales
```

**Structure Decision**: SPA única con la estructura existente del repositorio. No se crean capas nuevas ni carpetas por feature: los artefactos siguen la convención actual (`components/<dominio>`, `hooks/use*.ts`, `services/*Service.ts`, `types/*.ts`, `utils/*.ts`) y los tests se colocan junto a cada archivo.

---

## Complexity Tracking

> Sin violaciones constitucionales. No se requiere justificación adicional.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

---

## External Dependencies & Flagged Divergences

Decisiones tomadas contra el backend real (ver `research.md` para el detalle y la evidencia). Los puntos 1 y 4 ya se resolvieron con cambios de backend en la rama `feature/us-30-plan-premium`; el punto 2 requiere confirmación de producto y el 3 exige enmendar la spec.

1. **Insignia en perfil público (resuelto)**: `ProfessionalProfileResponse` ahora expone `badge` resolviendo el plan vigente con `SubscriptionBenefitService.resolveForProfessional(...).badge()`. El frontend lo tipa como `'PRO' | 'MAX' | null` y lo renderiza cuando llega.
2. **Etiqueta "Anual (Ahorrá 20%)"**: los precios del backend implican ~16,7 % de ahorro (Pro $4.999/mes vs $49.990/año). Se respeta la etiqueta literal de FR-003 y los importes se muestran tal como llegan; la discrepancia queda para confirmación de producto.
3. **Downgrade**: el backend activa el plan nuevo de inmediato (cierra la suscripción vigente y abre un período nuevo), sin prorrateo ni diferimiento al fin de ciclo. El diálogo de checkout informa que el cambio es inmediato; el edge case de la spec que describe diferimiento debe enmendarse.
4. **Comisión efectiva (resuelto)**: `ProfessionalSubscriptionResponse` ahora expone `effectiveCommissionRate` (escala 4, HALF_UP), calculada por el backend como `baseRate * (1 - visitCommissionDiscountPct / 100)`. El frontend la consume directamente y solo deriva del catálogo si el campo llega `null` (configuración base no disponible).

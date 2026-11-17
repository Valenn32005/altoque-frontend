# Tasks: Plan Premium (US 30)

**Input**: Design documents from `/specs/30-plan-premium/`
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md), `.specify/memory/constitution.md`
**Tests**: Incluidos porque la spec define un *Independent Test* por historia y la convención del repositorio es TDD. Escribir primero, verificar que fallan (RED), implementar (GREEN), refactorizar.

**Organization**: Las tareas se agrupan por user story para permitir implementación y testeo independientes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias de tareas incompletas)
- **[Story]**: Etiqueta de historia de usuario; requerida solo en las fases de usuario
- Incluir rutas de archivo exactas en cada descripción

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Constantes de ruta y tipos compartidos. El proyecto es una SPA existente: no se inicializa stack ni se agregan dependencias.

- [X] T001 Add `PLANS_PATH = '/planes'` and `METRICS_PATH = '/metricas'` plus any path helpers to `src/constants/routes.ts`
- [X] T002 Create `src/types/subscription.ts` with immutable DTO parity: `SubscriptionPlan` (`maxTrades: number | null` where `null` = ilimitado, `badge: 'PRO' | 'MAX' | null`), `ProfessionalSubscription` (`badge: 'PRO' | 'MAX' | null`, `effectiveCommissionRate: number | null`), `SubscriptionCheckoutRequest/Response`, `CancelRenewalResponse`, `ProfessionalMetricsResponse`, `PlanBenefits`, `TradeLimitState`, `EffectiveCommission`; error type `SubscriptionServiceError` with `status`, `code` read from `body.error` (never `body.code`), `message`, `isNetworkError`

**Checkpoint**: Tipos y rutas disponibles para todas las historias.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Servicio, hooks y utilidades de los que dependen todas las historias. ⚠️ Ninguna historia puede empezar hasta completar esta fase.

- [X] T003 [P] Implement `src/services/subscriptionService.ts` (catalog, my subscription, checkout, cancel renewal, metrics) using `apiClient` only; map business errors from `body.error` and preserve `body.message` verbatim
- [X] T004 [P] Implement `src/services/subscriptionService.mock.ts` with the `VITE_ENABLE_MOCK_API === 'true'` switch: seeded catalog, Estándar by default, `APRO` approved, `WALLET` approved, `FUND` → 422 `INSUFFICIENT_FUNDS`, `OTHE` → 400 `PAYMENT_DECLINED`, same-plan checkout idempotent, cancel renewal 409, metrics 403 `PLAN_UPGRADE_REQUIRED` for non-Max, and 409 `SUBSCRIPTION_LIMIT_EXCEEDED` when trades exceed `maxTrades`
- [X] T005 [P] Create `src/utils/subscriptionErrorMessages.ts` mapping `SUBSCRIPTION_LIMIT_EXCEEDED` (render backend `message` unchanged), `PLAN_UPGRADE_REQUIRED`, `INSUFFICIENT_FUNDS`, `PAYMENT_DECLINED`, `SUBSCRIPTION_CONFLICT` and the network fallback "No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente."
- [X] T006 [P] Extend `src/utils/authErrorMessages.ts` so `mapProfessionalRegistrationError` handles `SUBSCRIPTION_LIMIT_EXCEEDED` from `body.error` and associates it with `fieldErrors.trades` without CTA
- [X] T007 [P] Extend `src/utils/profileErrorMessages.ts` with a 409 branch that returns the backend `message` verbatim instead of the generic network message
- [X] T008 Create `src/hooks/useSubscriptionPlans.ts` (fetch catalog once, expose `plans`, `isLoading`, `error`, `retry`)
- [X] T009 [P] Create `src/hooks/useMySubscription.ts` (fetch `GET /api/v1/professionals/me/subscription` once per mounted screen, expose `subscription`, `isLoading`, `error`, `refetch`)
- [X] T010 [P] Create `src/hooks/useCheckoutSubscription.ts` (map "Tarjeta de crédito/débito" → `APRO` and "Billetera virtual" → `WALLET` inside the service layer, guard against double submit, expose `checkout` and `cancelRenewal`)
- [X] T011 [P] Create `src/hooks/usePlanBenefits.ts` combining subscription + catalog into `PlanBenefits`; default fallback Estándar: `maxTrades = 2`, `visitCommissionDiscountPct = 0`, `hasMetricsDashboard = false`, `badge = null`
- [X] T012 [P] Create `src/utils/planBenefits.ts` deriving card bullets from catalog fields (`maxTrades`, `visitCommissionDiscountPct`, `hasEarlyAlerts`, `hasUrgentPriority`, `hasMetricsDashboard`, `badge`) and formatting prices with `src/utils/paymentFormat.ts`; no price or benefit text hardcoded
- [X] T013 [P] Extend `src/types/professional.ts` so `ProfessionalProfileResponse` includes the new `badge: 'PRO' | 'MAX' | null` field exposed by the backend
- [X] T014 [P] Extend `src/utils/visitCostCommission.ts` so the commission notice uses `effectiveCommissionRate` from `ProfessionalSubscription` (scale 4, HALF_UP) and only derives `baseRate * (1 - discountPct / 100)` when that field is `null`

**Checkpoint**: Foundation ready — user stories can now proceed in priority order.

---

## Phase 3: User Story 1 — Acceso y Comparación de Planes (Priority: P1) 🎯 MVP

**Goal**: Acceso Corona a `/planes` con tres tarjetas comparativas, alternador Mensual/Anual e indicador del plan activo.

**Independent Test**: Iniciar sesión como profesional, hacer clic en el ícono de corona, verificar `/planes`, las 3 tarjetas, el alternador y el indicador "Tu Plan Actual".

### Tests for User Story 1

> RED primero: escribir y ejecutar antes de la implementación.

- [X] T015 [P] [US1] Create `src/pages/PlansPage.test.tsx`: título "Elegí tu Plan Premium", subtítulo "Potenciá tu trabajo y conseguí más clientes", 3 tarjetas con precios del catálogo, CTA "Tu Plan Actual" deshabilitado en el vigente, sin sección de fechas para Estándar
- [X] T016 [P] [US1] Create `src/components/plans/PlanCard.test.tsx`: badge "¡Más Popular!" en Pro, ícono dorado en Max, bullets derivados de `maxTrades` ("Hasta 2 oficios activos" / "Oficios ilimitados"), CTA deshabilitado con `aria-disabled="true"`
- [X] T017 [P] [US1] Create `src/components/plans/BillingCycleToggle.test.tsx`: opciones "Mensual" y "Anual (Ahorrá 20%)" literal; el cambio no dispara un nuevo fetch del catálogo

### Implementation for User Story 1

- [X] T018 [P] [US1] Create `src/components/plans/PlanCard.tsx` consuming `PlanBenefits` and `planBenefits.ts`
- [X] T019 [P] [US1] Create `src/components/plans/BillingCycleToggle.tsx` as an accessible radiogroup
- [X] T020 [P] [US1] Create `src/components/plans/PlanBenefitsList.tsx` from the derived bullets
- [X] T021 [US1] Create `src/pages/PlansPage.tsx` with loading/error states and `BillingCycleToggle` + `PlanCard` composition
- [X] T022 [US1] Register `/planes` in `src/App.tsx` with `ProtectedRoute allowedRoles={['PROFESSIONAL']}` inside the dashboard layout; non-professional users get the contextual exclusivity message
- [X] T023 [US1] Add the Corona entry with `Crown` and `aria-label="Planes Premium"` to the professional items in `src/components/layout/FloatingSidebar.tsx`

**Checkpoint**: US1 independently functional and testable (MVP).

---

## Phase 4: User Story 2 — Suscripción y Procesamiento de Pago (Priority: P1)

**Goal**: Checkout de 3 pasos que mapea medios amigables a `APRO`/`WALLET`, confirma con referencia y actualiza el plan sin reiniciar sesión.

**Independent Test**: Desde `/planes`, contratar Pro, confirmar, ver el mensaje con `transactionReference` y la tarjeta Pro como plan activo; forzar rechazo y verificar que el plan no cambia.

### Tests for User Story 2

- [X] T024 [P] [US2] Create `src/components/plans/CheckoutModal.test.tsx`: máximo 3 pasos, importe exacto del catálogo, sin códigos técnicos visibles, botón deshabilitado en vuelo, éxito con `refetch`, rechazo 422/400 mantiene modal abierto y permite reintentar
- [X] T025 [P] [US2] Create `src/services/subscriptionService.test.ts`: mapeo `APRO`/`WALLET`, idempotencia del mismo plan, lectura de `body.error`, preservación de `body.message`

### Implementation for User Story 2

- [X] T026 [US2] Create `src/components/plans/CheckoutModal.tsx` (plan/ciclo → medio de pago → confirmación), advirtiendo que el cambio de plan es inmediato
- [X] T027 [US2] Wire the `PlanCard` CTAs to `CheckoutModal` and call `useMySubscription.refetch` on success in `src/pages/PlansPage.tsx`

**Checkpoint**: US1 y US2 funcionan de forma independiente.

---

## Phase 5: User Story 3 — Límite y Desbloqueo de Oficios (Priority: P1)

**Goal**: Tope de 2 oficios en registro (Estándar) y tope desde `maxTrades`/`activeTradesCount` en onboarding y perfil, con bloqueo preventivo y `409` como red de seguridad.

**Independent Test**: Registro con 2 oficios deshabilita el resto sin CTA; con Estándar en perfil/onboarding se deshabilita el resto y aparece "Elegí tu Plan Premium"; con Pro/Max no hay tope.

### Tests for User Story 3

- [X] T028 [P] [US3] Create `src/components/plans/TradeLimitNotice.test.tsx`: aviso literal y CTA solo cuando `showUpgradeCta` es `true`
- [X] T029 [P] [US3] Extend `src/components/auth/professional/ProfessionalRegistrationFlow.test.tsx`: tope fijo 2 (reemplaza el hardcode 8), aviso "El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max", sin CTA; deseleccionar rehabilita opciones
- [X] T030 [P] [US3] Create/extend `src/components/onboarding/OnboardingWizard.test.tsx`: tope desde `maxTrades`, CTA a `/planes`, `maxTrades === null` no bloquea
- [X] T031 [P] [US3] Extend `src/components/profile/edit/ProfessionalProfileEditForm.test.tsx`: bloqueo preventivo y `409 SUBSCRIPTION_LIMIT_EXCEEDED` con `message` del backend tal cual, selección conservada y sin nueva firma de declaración

### Implementation for User Story 3

- [X] T032 [P] [US3] Create `src/components/plans/TradeLimitNotice.tsx`
- [X] T033 [US3] Update `src/components/auth/professional/ProfessionalRegistrationFlow.tsx` (`handleToggleTrade`) with the fixed 2-trade limit and notice; no `/planes` CTA
- [X] T034 [US3] Update `src/components/onboarding/OnboardingWizard.tsx` trade step using `maxTrades`/`activeTradesCount` and the upgrade CTA
- [X] T035 [US3] Update `src/components/profile/edit/ProfessionalProfileEditForm.tsx` trade selector with the same limit, verbatim 409 message and declaration-not-signed invariant
- [X] T036 [US3] Extend `src/hooks/useMyProfessionalProfile.ts` to expose the 409/plan-limit error to the profile form

**Checkpoint**: Las tres superficies de oficios respetan el plan vigente.

---

## Phase 6: User Story 4 — Insignia "Profesional PRO" (Priority: P2)

**Goal**: Insignia visible en búsqueda, cotizaciones y ficha pública, con texto accesible "Profesional PRO"/"Profesional MAX".

**Independent Test**: Profesional Pro/Max muestra insignia en tarjeta de búsqueda, cotización y perfil público; Estándar no muestra nada.

### Tests for User Story 4

- [X] T037 [P] [US4] Create `src/components/plans/ProBadge.test.tsx`: no renderiza con `null`, texto accesible según `PRO`/`MAX`
- [X] T038 [P] [US4] Extend `src/components/search/ProfessionalSearchCard.test.tsx` for the badge from `ProfessionalSummaryResponse.badge`
- [X] T039 [P] [US4] Extend `src/pages/ProfessionalProfilePage.test.tsx` for the badge now exposed by `ProfessionalProfileResponse.badge`

### Implementation for User Story 4

- [X] T040 [P] [US4] Create the shared `src/components/plans/ProBadge.tsx`
- [X] T041 [US4] Render the badge in `src/components/search/ProfessionalSearchCard.tsx`
- [X] T042 [US4] Render the badge in `src/components/quotations/ProfessionalQuotationCard.tsx` and `src/components/quotations/ProfessionalQuotationDetailModal.tsx`
- [X] T043 [US4] Render the badge in `src/pages/ProfessionalProfilePage.tsx`

**Checkpoint**: Insignia consistente en las tres superficies.

---

## Phase 7: User Story 5 — Comisión Diferenciada por Visita (Priority: P2)

**Goal**: El aviso de comisión informa `effectiveCommissionRate` del plan vigente (10 % / 5 % / 0 %), con derivación del catálogo solo como fallback.

**Independent Test**: Con Estándar el aviso dice 10 %, con Pro 5 %, con Max 0 %; si el campo es `null`, cae a la tasa base sin bloquear el formulario.

### Tests for User Story 5

- [X] T044 [P] [US5] Extend `src/utils/visitCostCommission.test.ts` for the backend-provided rate, the derivation fallback and scale 4 HALF_UP semantics

### Implementation for User Story 5

- [X] T045 [US5] Replace the commission notice in `src/components/onboarding/OnboardingWizard.tsx` with the effective rate (sequential after T034: same file)
- [X] T046 [US5] Replace the commission notice in `src/components/profile/edit/ProfessionalProfileEditForm.tsx` with the effective rate (sequential after T035: same file)

**Checkpoint**: El aviso refleja el beneficio económico real del plan.

---

## Phase 8: User Story 6 — Métricas Exclusivas de Plan Max (Priority: P2)

**Goal**: `/metricas` visible para todos los profesionales; panel con datos para Max y vista bloqueada con CTA "Hacete Max" ante `403 PLAN_UPGRADE_REQUIRED`.

**Independent Test**: Con Max ver precios promedio, mediana, rango, solicitudes, tiempo de adjudicación y tendencia; con Estándar/Pro ver el bloqueo por 403.

### Tests for User Story 6

- [X] T047 [P] [US6] Create `src/pages/ProfessionalMetricsPage.test.tsx`: 200 renderiza el panel; 403 `PLAN_UPGRADE_REQUIRED` renderiza la vista bloqueada con CTA a `/planes`
- [X] T048 [P] [US6] Create `src/components/metrics/MetricsLockedView.test.tsx`: preview y CTA "Hacete Max"

### Implementation for User Story 6

- [X] T049 [P] [US6] Create `src/components/metrics/MetricsPanel.tsx` con valores nulos mostrados como "Sin datos"
- [X] T050 [P] [US6] Create `src/components/metrics/MetricsLockedView.tsx`
- [X] T051 [US6] Create `src/pages/ProfessionalMetricsPage.tsx` con estados de carga, error de red/reintento y bloqueo por plan
- [X] T052 [US6] Register `/metricas` in `src/App.tsx` and add the navigation entry in `src/components/layout/FloatingSidebar.tsx` (sequential after T022/T023: same files)

**Checkpoint**: Métricas operativas para Max y oportunidad de upgrade para el resto.

---

## Phase 9: User Story 7 — Cancelación de Renovación (Priority: P2)

**Goal**: Cancelar la renovación con confirmación explícita, mostrando "Cancelada (Vigente hasta {fecha})" y manteniendo beneficios hasta `endDate`.

**Independent Test**: Desde `/planes` con Pro/Max activo, cancelar y confirmar; ver el estado cancelado sin acciones de cobro; forzar 409 y ver el `message` del backend.

### Tests for User Story 7

- [X] T053 [P] [US7] Create `src/components/plans/CancelRenewalDialog.test.tsx`: confirmación explícita requerida, fecha de fin de beneficios, éxito y 409 `SUBSCRIPTION_CONFLICT`

### Implementation for User Story 7

- [X] T054 [US7] Create `src/components/plans/CancelRenewalDialog.tsx`
- [X] T055 [US7] Integrate the cancel action and `CANCELLED_PENDING_EXPIRATION` state into `src/pages/PlansPage.tsx` (sequential after T021/T027: same file)

**Checkpoint**: Ciclo de vida de la suscripción cubierto en la UI.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Validación integral y consistencia documental.

- [X] T056 [P] Verify `specs/30-plan-premium/contracts/ui-contracts.md`, `data-model.md`, `research.md` and `plan.md` match the implemented UI, including `badge` en ficha pública y `effectiveCommissionRate`
- [X] T057 Run the `lint`, `typecheck` and `test` scripts declared in `package.json` (`npm run lint`, `npm run typecheck`, `npm run test`); fix regressions in `src/` before closing
- [X] T058 [P] Run the differential check from the test-first policy: compare stdout/stderr/exit code of existing flows sharing changed code against a clean base copy in a `mktemp -d` scratch outside the worktree; any unrequested difference is a regression to pin with a test
- [ ] T059 Validate scenarios S1–S12 from `specs/30-plan-premium/quickstart.md` in mock mode and, if the backend is up, in real mode
- [X] T060 Confirm no hardcoded prices (`4.999`/`9.999`) remain in `src/`, no `axios`/`fetch` in components, and no scratch/dependency artifacts left in the worktree

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sin dependencias
- **Foundational (Phase 2)**: Depende de Setup; BLOCKS todas las historias
- **User Stories (Phase 3–9)**: Dependen de Foundational; se ejecutan en orden de prioridad (US1/US2/US3 P1 → US4/US5/US6/US7 P2)
- **Polish (Phase 10)**: Depende de las historias incluidas

### User Story Dependencies

- **US1 (P1)**: Sin dependencias entre historias. Provee `PlansPage`, `PlanCard` y el layout usado por US2 y US7
- **US2 (P1)**: Depende de US1 para el CTA; testeable de forma aislada con el modal
- **US3 (P1)**: Independiente; toca superficies existentes de registro/onboarding/perfil
- **US4 (P2)**: Independiente; solo agrega presentación sobre DTOs existentes
- **US5 (P2)**: Requiere T034/T035 porque comparte archivos con US3 (no paralelizable con esas tareas)
- **US6 (P2)**: Independiente; comparte `App.tsx`/`FloatingSidebar.tsx` con US1 (T052 secuencial)
- **US7 (P2)**: Requiere T021/T027 porque comparte `PlansPage.tsx` con US1/US2 (T055 secuencial)

### Within Each User Story

1. Tests primero: escribir, verificar RED y solo después implementar
2. Tipos y utilidades antes que hooks; hooks antes que componentes; componentes antes que integración en página/rutas
3. Un checkpoint por historia: validar de forma independiente antes de pasar a la siguiente

### Parallel Opportunities

- Phase 2: T003–T007 y T009–T014 son paralelizables entre sí (archivos distintos)
- Cada historia: todos sus tests marcados [P] pueden escribirse en paralelo
- US1: T015–T020 y T023 pueden ejecutarse en paralelo; T021 y T022 son secuenciales
- US4: T037–T040 son paralelizables; T041–T043 son secuenciales por integración
- US6: T047–T050 son paralelizables
- Historias distintas pueden avanzar en paralelo si hay capacidad, salvo las dependencias explícitas de archivo compartido

---

## Parallel Example: User Story 1

```bash
# Tests primero (RED):
Task: "T015 Create src/pages/PlansPage.test.tsx"
Task: "T016 Create src/components/plans/PlanCard.test.tsx"
Task: "T017 Create src/components/plans/BillingCycleToggle.test.tsx"

# Componentes aislados:
Task: "T018 Create src/components/plans/PlanCard.tsx"
Task: "T019 Create src/components/plans/BillingCycleToggle.tsx"
Task: "T020 Create src/components/plans/PlanBenefitsList.tsx"
```

---

## Implementation Strategy

### MVP First (US1 + US2 + US3)

Las tres historias P1 son el núcleo comercial: catálogo, checkout y límite de oficios.

1. Completar Phase 1 y Phase 2 (CRÍTICO: bloquea todo)
2. Completar Phase 3 (US1) → validar de forma independiente
3. Completar Phase 4 (US2) → validar el flujo transaccional
4. Completar Phase 5 (US3) → validar el límite en las tres superficies
5. **STOP and VALIDATE**: ejecutar S1–S8 del quickstart
6. Recién entonces avanzar con P2

### Incremental Delivery

1. MVP: US1 + US2 + US3
2. Incremento Commercial: US4 (insignia) + US5 (comisión efectiva)
3. Incremento Analítico: US6 (métricas)
4. Incremento de Ciclo de Vida: US7 (cancelación)
5. Polish & validación final con `quickstart.md`

### Parallel Team Strategy

Con varios desarrolladores, después de Foundational:

- Dev A: US1 → US2 → US7 (comparte `PlansPage`)
- Dev B: US3 → US5 (comparte onboarding/perfil)
- Dev C: US4 → US6 (insignia y métricas)

---

## Notes

- `[P]` = archivos distintos, sin dependencias entre sí
- La etiqueta `[Story]` permite trazabilidad hacia la spec
- Cada historia debe poder completarse y testearse de forma independiente
- Verificar que los tests fallan antes de implementar
- Commits por unidad de trabajo lógica, tests y docs junto con el comportamiento
- Los dos campos nuevos del backend ya están disponibles: `ProfessionalProfileResponse.badge` y `ProfessionalSubscriptionResponse.effectiveCommissionRate`; el frontend los consume y solo deriva la comisión si el segundo llega `null`

# Research — Plan Premium (US 30)

**Fecha**: 2026-11-17 | **Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Todas las decisiones se verificaron contra el backend real en `../Backend_AlToque` (código y contratos), no contra supuestos del prototipo.

---

## R-01 — Fuente de precios y beneficios: catálogo del backend

- **Decision**: Consumir `GET /api/v1/subscriptions/plans` y renderizar `monthlyPrice`, `annualPrice` y los flags/valores de beneficios tal como llegan. Ningún precio ni lista de beneficios se escribe en el frontend.
- **Rationale**: El contrato implementado (`SubscriptionPlanController`, `SubscriptionPlanResponse`) expone `maxTrades`, `visitCommissionDiscountPct`, `searchPriorityWeight`, `hasEarlyAlerts`, `hasUrgentPriority`, `hasMetricsDashboard` y `badge`, pero **no** una lista de textos de beneficios. Derivar los bullets de esos campos mantiene una única fuente de verdad (FR-002 y clarificación del 2026-11-17).
- **Alternatives considered**: (a) hardcodear los textos del prototipo — descartado: contradice FR-002 y se desincroniza del catálogo; (b) agregar un campo `benefits` al backend — descartado: fuera de alcance del frontend y del contrato ya implementado.

## R-02 — Alternador Mensual/Anual y etiqueta "Ahorrá 20%"

- **Decision**: El alternador cambia entre `monthlyPrice` (por mes) y `annualPrice` (por año) sin recálculo aritmético en el cliente. La etiqueta se mantiene literal: `Anual (Ahorrá 20%)` (FR-003). Los importes se formatean con `formatCurrency` de `src/utils/paymentFormat.ts` (es-AR).
- **Rationale**: El descuento anual ya está aplicado en `annualPrice`; recalcular un porcentaje en el cliente duplicaría la regla comercial y podría contradecir al backend.
- **Alternatives considered**: (a) calcular el porcentaje real desde los precios (≈16,7 % con los valores sembrados) — descartado por ahora: contradice la etiqueta fijada en FR-003 y es una decisión de producto; queda flagueado en `plan.md`.
- **Evidence**: `V141__create_subscription_plans_and_subscriptions.sql` siembra Pro $4.999/mes y $49.990/año; `SubscriptionPlanServiceImpl` devuelve esos valores.

## R-03 — Mapeo de medios de pago

- **Decision**: La UI ofrece "Tarjeta de crédito/débito" → `APRO` y "Billetera virtual" → `WALLET`. El mapeo vive en la capa de servicio; el usuario nunca ve códigos técnicos.
- **Rationale**: `ProfessionalSubscriptionServiceImpl.validateCheckoutInput` acepta `APRO`, `FUND`, `OTHE` o `WALLET`; solo los dos primeros son medios elegibles por el usuario (`FUND`/`OTHE` son simulaciones de rechazo de la pasarela).
- **Alternatives considered**: exponer los cuatro códigos — descartado: rompe la UX y expone detalles técnicos (clarificación del 2026-11-15).

## R-04 — Contrato de errores US 30 (clave `error`, no `code`)

- **Decision**: El servicio lanza `SubscriptionServiceError` con `status`, `code` (leído de `body.error`), `message` y `isNetworkError`. Un mapeador nuevo (`src/utils/subscriptionErrorMessages.ts`) traduce a copy de UI; `mapProfessionalRegistrationError` suma el case `SUBSCRIPTION_LIMIT_EXCEEDED` y `getProfileErrorMessage` suma la rama `409`.
- **Rationale**: `SubscriptionErrorBody` documenta explícitamente que el código de negocio viaja en `error`. Los mapeadores actuales leen `code` (`readError` en `authErrorMessages.ts`) y no contemplan `409` (`profileErrorMessages.ts` cae en `default` → "no fue posible conectar"), por lo que hoy el usuario vería un error genérico.
- **Alternatives considered**: (a) reutilizar `getProfileErrorMessage` sin cambios — descartado: muestra un mensaje de red falso; (b) leer el código desde `message` — descartado: frágil y dependiente de textos.

## R-05 — Fuente del límite de oficios por superficie

- **Decision**:
  - **Registro** (`ProfessionalRegistrationFlow`): tope fijo de 2, tomado de `ESTANDAR.maxTrades` del catálogo público; si el catálogo no cargó, fallback constante `2`. Sin CTA a `/planes`.
  - **Onboarding y edición de perfil**: tope desde `maxTrades` de `GET /api/v1/professionals/me/subscription` (`null` = ilimitado); el conteo actual viene de `activeTradesCount`. CTA "Elegí tu Plan Premium" hacia `/planes`.
- **Rationale**: En el registro el backend valida con `professionalId = null`, es decir, siempre Plan Estándar (`ProfessionalRegistrationServiceImpl` líneas 143, 194, 313 y 442). El catálogo es público, así que el registro no necesita sesión. En onboarding/perfil el plan vigente sí existe y el endpoint de suscripción ya expone `maxTrades`/`activeTradesCount` (`ProfessionalSubscriptionServiceImpl.toResponse`).
- **Alternatives considered**: (a) hardcodear `2` en las tres superficies — descartado: ignora planes Pro/Max; (b) permitir seleccionar y esperar el `409` — descartado por la clarificación del 2026-11-17 (bloqueo preventivo).

## R-06 — El límite también aplica al firmar una nueva declaración jurada

- **Decision**: La edición de perfil trata el límite y la declaración como una sola operación: si el tope falla, se muestra el mensaje del backend junto al selector y **no** se considera firmada la declaración nueva. El frontend bloquea antes de enviar, pero conserva el manejo del `409`.
- **Rationale**: `ProfessionalProfileServiceImpl.changeMyTrades` valida la declaración (`declarationValidator.validate`) y después `assertTradesWithinPlan(professional.getId(), ...)`, todo dentro de `@Transactional`: un rechazo no persiste ni oficios ni firma. El test `ProfessionalTradeLimitTest` lo cubre.
- **Alternatives considered**: separar la firma del cambio de oficios — descartado: el endpoint es único y el backend no lo permite.

## R-07 — Checkout: mismo plan, upgrade y downgrade

- **Decision**: La tarjeta del plan vigente muestra "Tu Plan Actual" deshabilitado (nunca se envía un checkout redundante). Al contratar otro plan, el modal confirma el importe y advierte que el cambio es **inmediato**: el backend cierra la suscripción vigente y activa la nueva con un período nuevo desde hoy.
- **Rationale**: `ProfessionalSubscriptionServiceImpl.checkout` responde de forma idempotente si el plan pedido es el vigente, y en caso contrario marca la anterior como `EXPIRED`, la cierra con `endDate = now` y crea la nueva. No hay prorrateo ni programación al fin de ciclo.
- **Alternatives considered**: prometer prorrateo o diferimiento (texto del edge case de la spec) — descartado: el backend no lo implementa y la UI mentiría sobre el cobro. Divergencia flagueada en `plan.md` para enmendar la spec.

## R-08 — Códigos de rechazo de pago

- **Decision**: `422 INSUFFICIENT_FUNDS` → "Fondos insuficientes en el medio de pago seleccionado"; `400 PAYMENT_DECLINED` (u otro código) → "El pago fue rechazado por el emisor". En ambos casos el plan actual no cambia, se permite reintentar y se conserva el formulario abierto.
- **Rationale**: `rejectedCheckout` traduce `REJECTED_INSUFFICIENT_FUNDS` a `422 INSUFFICIENT_FUNDS` y el resto a `400` con el código del gateway. El contrato documenta ambos casos.
- **Alternatives considered**: un único mensaje genérico — descartado: el contrato distingue los casos y el spec exige informar el motivo (US2 escenario 3).

## R-09 — Estado del plan: hook por pantalla, sin store global

- **Decision**: `useMySubscription` obtiene la suscripción al montar cada superficie que la necesita y expone `refetch`. Tras un checkout o una cancelación exitosa, la pantalla llama `refetch` y el resultado se propaga a la UI sin reiniciar sesión. No se agrega contexto global ni store.
- **Rationale**: El proyecto no usa store global; los hooks por pantalla son el patrón vigente (`useMyProfessionalProfile`, `useCommissionRate`). Las superficies que necesitan el plan son acotadas (planes, onboarding, edición de perfil, aviso de comisión, métricas).
- **Alternatives considered**: (a) `SubscriptionProvider` global — descartado: agrega estado compartido y acopla el layout a la feature; (b) cache en módulo — descartado: complica la invalidación tras checkout.

## R-10 — Beneficios derivados para el límite y la comisión

- **Decision**: `usePlanBenefits` combina la suscripción vigente (`planCode`) con el catálogo para obtener `maxTrades`, `visitCommissionDiscountPct`, `hasMetricsDashboard` y `badge`. La tasa efectiva de comisión se toma de `effectiveCommissionRate` que ya devuelve `GET /api/v1/professionals/me/subscription` (backend, US 30); solo si llega `null` se deriva como `baseRate * (1 - visitCommissionDiscountPct / 100)` con la misma semántica del backend (redondeo a 4 decimales de la tasa, importe a 2).
- **Rationale**: `ProfessionalSubscriptionServiceImpl.toResponse` calcula la tasa efectiva con la fórmula de `PaymentContractConfirmationServiceImpl` y la expone, así que el frontend consume una única fuente de verdad y deja de duplicar la regla comercial. La derivación queda como respaldo para no bloquear el aviso si el campo falta.
- **Alternatives considered**: (a) seguir derivándola siempre del catálogo — descartado: duplica la regla del backend y puede desincronizarse; (b) seguir mostrando la tasa base global — descartado: el aviso diría 10 % a un profesional Pro que paga 5 %.

## R-11 — Panel de métricas y bloqueo por plan

- **Decision**: La entrada "Métricas" es visible para todos los profesionales en la navegación del dashboard. La página pide `GET /api/v1/professionals/me/metrics`; con `200` renderiza el panel y con `403 PLAN_UPGRADE_REQUIRED` renderiza `MetricsLockedView` (preview + CTA "Hacete Max" hacia `/planes`).
- **Rationale**: `ProfessionalMetricsServiceImpl.getMyMetrics` lanza `PlanUpgradeRequiredException` con ese código cuando el plan no tiene `hasMetricsDashboard`; el `403` es la capa de seguridad real y la vista bloqueada el mecanismo UX (clarificación del 2026-11-15).
- **Alternatives considered**: ocultar la entrada a no-Max — descartado: el spec exige mostrarla y convertir el bloqueo en oportunidad de upgrade.

## R-12 — Insignia PRO/MAX: superficies

- **Decision**: Renderizar la insignia desde `badge` en las tres superficies: tarjetas de búsqueda (`ProfessionalSummaryResponse.badge`), cotizaciones (`QuotationResponseDTO.badge`) y ficha pública del profesional (`ProfessionalProfileResponse.badge`, expuesto por el backend en esta iteración).
- **Rationale**: Verificado que `ProfessionalSummaryResponse` y `QuotationResponseDTO` ya lo exponían (`ProfessionalSearchServiceImpl.resolveBadges`, `QuotationServiceImpl` línea 432) y que `ProfessionalProfileResponse` no; se agregó al backend resolviendo el plan vigente con `SubscriptionBenefitService.resolveForProfessional(...).badge()`, igual que la búsqueda. El tipo del frontend sigue siendo `'PRO' | 'MAX' | null` para tolerar que el campo falte en despliegues anteriores.
- **Alternatives considered**: (a) inferir la insignia desde otro endpoint en el perfil público — descartado: no existe un endpoint público de suscripción; (b) dejar la ficha pública sin insignia — descartado: FR-008 la exige en el perfil.

## R-13 — Prioridad de búsqueda

- **Decision**: Sin trabajo de frontend. El orden de resultados lo resuelve el backend con `searchPriorityWeight`; el frontend solo muestra la insignia.
- **Rationale**: `ProfessionalSearchServiceImpl` aplica la ponderación y el orden en la consulta; FR-009 no requiere lógica de cliente.
- **Alternatives considered**: reordenar en el cliente — descartado: rompería la paginación y duplicaría la regla.

## R-14 — Estrategia de mock

- **Decision**: `subscriptionService` sigue el patrón `xxxServiceReal` + `xxxService.mock.ts` con el switch `VITE_ENABLE_MOCK_API === 'true'`. El mock reproduce: catálogo sembrado, suscripción Estándar por defecto, checkout con `APRO` aprobado, `FUND` → `422`, `OTHE` → `400`, idempotencia del mismo plan, cancelación de renovación, `403 PLAN_UPGRADE_REQUIRED` para no-Max y `409 SUBSCRIPTION_LIMIT_EXCEEDED` al exceder `maxTrades` en `professionalService.changeMyTrades`.
- **Rationale**: Es el mecanismo vigente del repositorio (no hay interceptor global) y permite tests de UI significativos sin backend.
- **Alternatives considered**: MSW — descartado: dependencia nueva prohibida por el proyecto.

## R-15 — Navegación y rutas

- **Decision**: Agregar `PLANS_PATH = '/planes'` y `METRICS_PATH = '/metricas'` en `src/constants/routes.ts`; registrar ambas en `App.tsx` con `ProtectedRoute allowedRoles={['PROFESSIONAL']}` dentro del layout de dashboard. La entrada Corona se agrega a los ítems del profesional en `FloatingSidebar` con el ícono `Crown`.
- **Rationale**: El layout de dashboard es independiente del Header público (clarificación del 2026-11-15) y `FloatingSidebar` ya arma los ítems por rol.
- **Alternatives considered**: ícono en el Header público — descartado por la clarificación y porque el Header no se renderiza en las vistas de dashboard.

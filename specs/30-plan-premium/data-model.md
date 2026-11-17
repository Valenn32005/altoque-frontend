# Data Model — Plan Premium (US 30)

**Fecha**: 2026-11-17 | **Feature**: [spec.md](./spec.md) | **Contratos**: [contracts/](./contracts)

Modelo de datos del frontend: tipos inmutables con paridad exacta de los DTOs del backend, más los modelos derivados que alimentan la UI. Ningún campo se inventa: todo proviene de los endpoints verificados.

---

## 1. Entidades del backend (DTOs)

### 1.1 `SubscriptionPlan` — catálogo comercial

Origen: `GET /api/v1/subscriptions/plans` (público) → `SubscriptionPlanResponse`.

| Campo | Tipo TS | Nullable | Reglas |
| :--- | :--- | :---: | :--- |
| `code` | `'ESTANDAR' \| 'PRO' \| 'MAX'` | No | Enum cerrado del backend |
| `name` | `string` | No | Nombre visible ("Plan Pro") |
| `description` | `string \| null` | Sí | Texto comercial |
| `monthlyPrice` | `number` | No | ARS, 2 decimales; `0` en Estándar |
| `annualPrice` | `number` | No | ARS, total anual; `0` en Estándar |
| `maxTrades` | `number \| null` | Sí | `null` = oficios ilimitados |
| `visitCommissionDiscountPct` | `number` | No | `0` / `50` / `100` |
| `searchPriorityWeight` | `number` | No | `0` / `10` / `20` |
| `hasEarlyAlerts` | `boolean` | No | Alertas anticipadas |
| `hasUrgentPriority` | `boolean` | No | Prioridad en urgencias |
| `hasMetricsDashboard` | `boolean` | No | Acceso al panel de métricas |
| `badge` | `'PRO' \| 'MAX' \| null` | Sí | Insignia visible; `null` en Estándar |

**Invariantes**:
- `maxTrades === null` ⇒ la UI no bloquea la selección de oficios.
- `badge !== null` ⇒ el plan es premium (`monthlyPrice > 0`).
- El catálogo siempre incluye los tres planes activos; si falta uno, la tarjeta correspondiente no se renderiza y se registra el caso como catálogo incompleto.

### 1.2 `ProfessionalSubscription` — suscripción vigente

Origen: `GET /api/v1/professionals/me/subscription` → `ProfessionalSubscriptionResponse`.

| Campo | Tipo TS | Nullable | Reglas |
| :--- | :--- | :---: | :--- |
| `id` | `number \| null` | Sí | `null` cuando no hay suscripción premium (Estándar implícito) |
| `planCode` | `'ESTANDAR' \| 'PRO' \| 'MAX'` | No | Plan vigente |
| `planName` | `string` | No | Nombre visible |
| `billingCycle` | `'MENSUAL' \| 'ANUAL' \| null` | Sí | `null` en Estándar |
| `status` | `'ACTIVE' \| 'CANCELLED_PENDING_EXPIRATION' \| 'EXPIRED' \| null` | Sí | `ACTIVE` en Estándar implícito |
| `startDate` | `string \| null` | Sí | ISO-8601 UTC |
| `endDate` | `string \| null` | Sí | ISO-8601 UTC; fin de beneficios |
| `autoRenew` | `boolean` | No | `false` en Estándar |
| `nextBillingDate` | `string \| null` | Sí | `null` en Estándar o tras cancelar |
| `badge` | `'PRO' \| 'MAX' \| null` | Sí | Insignia del plan vigente |
| `activeTradesCount` | `number` | No | Oficios activos actuales |
| `maxTrades` | `number \| null` | Sí | Tope del plan; `null` = ilimitado |
| `effectiveCommissionRate` | `number \| null` | Sí | Tasa efectiva de comisión de visitas ya ajustada por el plan (escala 4, HALF_UP); `null` si la configuración base no está disponible |

**Reglas de presentación**:
- `planCode === 'ESTANDAR'` ⇒ la tarjeta Estándar muestra solo "Tu Plan Actual" (deshabilitado) y se omiten fechas, ciclo y renovación.
- `status === 'CANCELLED_PENDING_EXPIRATION'` ⇒ estado "Cancelada (Vigente hasta `endDate`)" y se oculta la acción de cancelar.
- `autoRenew === false && planCode !== 'ESTANDAR'` ⇒ no se ofrece cancelar renovación.
- `effectiveCommissionRate` es la fuente primaria del aviso de comisión (ver §2.3); `null` obliga al fallback derivado.

### 1.3 `SubscriptionCheckout` — contratación

Origen: `POST /api/v1/professionals/me/subscription/checkout`.

**Request** (`SubscriptionCheckoutRequest`):

| Campo | Tipo TS | Reglas |
| :--- | :--- | :--- |
| `planCode` | `'PRO' \| 'MAX'` | Estándar no es contratable; el backend responde `400` |
| `billingCycle` | `'MENSUAL' \| 'ANUAL'` | Obligatorio |
| `paymentMethodCode` | `'APRO' \| 'WALLET'` | Mapeado desde la selección amigable |

**Response** (`SubscriptionCheckoutResponse`): `subscriptionId: number`, `planCode: string`, `status: string`, `transactionReference: string`, `paymentStatus: string`, `amount: number`, `startDate: string`, `endDate: string`, `message: string`.

**Errores**:

| HTTP | `error` | Significado | UI |
| :---: | :--- | :--- | :--- |
| 400 | `PAYMENT_DECLINED` | Rechazo del emisor | Mensaje del backend + reintentar |
| 400 | `VALIDATION_ERROR` | Payload inválido | Mensaje del backend |
| 422 | `INSUFFICIENT_FUNDS` | Fondos insuficientes | Mensaje del backend + reintentar |
| 401 | — | Sesión inválida | Redirigir a login |

### 1.4 `CancelRenewal` — baja de renovación

Origen: `POST /api/v1/professionals/me/subscription/cancel-renewal`.

**Response** (`CancelRenewalResponse`): `subscriptionId: number`, `planCode: string`, `status: string`, `autoRenew: boolean`, `endDate: string`, `message: string`.

**Error**: `409 SUBSCRIPTION_CONFLICT` cuando no hay suscripción premium vigente o la renovación ya está cancelada; se muestra el `message` del backend.

### 1.5 `MarketInsights` — métricas Plan Max

Origen: `GET /api/v1/professionals/me/metrics` → `ProfessionalMetricsResponse`.

| Campo | Tipo TS | Nullable | Reglas |
| :--- | :--- | :---: | :--- |
| `tradeCode` | `string \| null` | Sí | Oficio activo evaluado |
| `tradeName` | `string \| null` | Sí | Nombre visible del oficio |
| `zoneName` | `string \| null` | Sí | Zona de cobertura |
| `averageQuotationPrice` | `number` | No | Requerido por el contrato |
| `medianPrice` | `number \| null` | Sí | |
| `minPrice` | `number \| null` | Sí | |
| `maxPrice` | `number \| null` | Sí | |
| `totalCompletedRequestsInZone` | `number` | No | Requerido por el contrato |
| `averageAwardTimeHours` | `number \| null` | Sí | |
| `demandTrend` | `'BAJA' \| 'MEDIA' \| 'ALTA' \| null` | Sí | Se renderiza como etiqueta |

**Error**: `403 PLAN_UPGRADE_REQUIRED` ⇒ `MetricsLockedView` con CTA "Hacete Max".

### 1.6 `ProfessionalProfile` — insignia del plan

Origen: `GET /api/professionals/{id}` y `GET /api/v1/professionals/me/profile` → `ProfessionalProfileResponse`.

| Campo | Tipo TS | Nullable | Reglas |
| :--- | :--- | :---: | :--- |
| `badge` | `'PRO' \| 'MAX' \| null` | Sí | Insignia del plan vigente; `null` en Estándar |

**Regla**: el backend resuelve la insignia con `SubscriptionBenefitService.resolveForProfessional(...).badge()`. El frontend la tipa como opcional para tolerar despliegues previos y no renderiza nada cuando es `null`.

---

## 2. Modelos derivados (solo frontend)

### 2.1 `PlanBenefits` — beneficios del plan vigente

Combinación de `ProfessionalSubscription` + catálogo (`usePlanBenefits`).

```ts
interface PlanBenefits {
  readonly planCode: 'ESTANDAR' | 'PRO' | 'MAX';
  readonly planName: string;
  readonly maxTrades: number | null;        // null = ilimitado
  readonly activeTradesCount: number;
  readonly visitCommissionDiscountPct: number;
  readonly hasMetricsDashboard: boolean;
  readonly badge: 'PRO' | 'MAX' | null;
}
```

**Reglas**:
- Si el catálogo no cargó, se usa un fallback explícito de Estándar: `maxTrades = 2`, `visitCommissionDiscountPct = 0`, `hasMetricsDashboard = false`, `badge = null`.
- Si `planCode` no aparece en el catálogo, se usa el fallback y se registra el caso.

### 2.2 `TradeLimitState` — estado del límite de oficios

```ts
interface TradeLimitState {
  readonly maxTrades: number | null;   // null = ilimitado
  readonly selectedCount: number;
  readonly isAtLimit: boolean;         // maxTrades !== null && selectedCount >= maxTrades
  readonly isOverLimit: boolean;       // maxTrades !== null && selectedCount > maxTrades
  readonly notice: string | null;      // aviso a mostrar junto al selector
  readonly showUpgradeCta: boolean;    // true solo en contexto autenticado
}
```

**Reglas por superficie**:

| Superficie | Fuente del tope | CTA a `/planes` | Copy del aviso |
| :--- | :--- | :---: | :--- |
| Registro | `ESTANDAR.maxTrades` del catálogo público (fallback `2`) | No | "El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max" |
| Onboarding | `subscription.maxTrades` | Sí | Aviso del límite + CTA "Elegí tu Plan Premium" |
| Edición de perfil | `subscription.maxTrades` | Sí | Aviso del límite + CTA "Elegí tu Plan Premium" |

**Invariantes**:
- Al alcanzar el tope, las opciones restantes del catálogo se deshabilitan; las ya seleccionadas siguen deseleccionables.
- Deseleccionar por debajo del tope vuelve a habilitar opciones.
- Un `409 SUBSCRIPTION_LIMIT_EXCEEDED` nunca descarta la selección del usuario ni la declaración ya tipeada.

### 2.3 `EffectiveCommission` — comisión informativa

```ts
interface EffectiveCommission {
  /** Tasa ya ajustada que informa el backend en `effectiveCommissionRate`. */
  readonly effectiveRate: number;
  /** true cuando el backend no informó la tasa y hubo que derivarla. */
  readonly isDerived: boolean;
  readonly baseRate: number | null;   // fracción, desde /platform/commission-rate
  readonly discountPct: number | null; // 0 | 50 | 100 del catálogo
}
```

**Regla**: la fuente primaria es `effectiveCommissionRate` de `GET /api/v1/professionals/me/subscription` (tasa redondeada a 4 decimales, HALF_UP, calculada por el backend con la semántica de `PaymentContractConfirmationServiceImpl`). Solo si llega `null` se deriva como `baseRate * (1 - discountPct / 100)` con la tasa de `/platform/commission-rate` y el `visitCommissionDiscountPct` del plan. El aviso de comisión del onboarding/perfil muestra la tasa efectiva, no la base.

### 2.4 `PlanCardViewModel` — tarjeta comparativa

```ts
interface PlanCardViewModel {
  readonly plan: SubscriptionPlan;
  readonly isCurrent: boolean;
  readonly ctaLabel: string;   // "Tu Plan Actual" | "Suscribirse" | "Hacete Max"
  readonly ctaDisabled: boolean;
  readonly benefits: readonly string[]; // derivados de R-01
  readonly displayPrice: number;        // monthlyPrice o annualPrice según el ciclo
  readonly priceSuffix: string;         // "/mes" o "/año"
}
```

**Derivación de `benefits`** (en este orden):
1. `maxTrades === null` → "Oficios ilimitados"; si es numérico → `Hasta ${maxTrades} oficios activos`.
2. `visitCommissionDiscountPct === 0` → "Comisión estándar en visitas técnicas"; `50` → "Comisión reducida al 50 % en visitas técnicas"; `100` → "0 % de comisión en visitas técnicas".
3. `hasEarlyAlerts` → "Alertas anticipadas de nuevas solicitudes".
4. `hasUrgentPriority` → "Prioridad máxima en búsquedas y urgencias".
5. `hasMetricsDashboard` → "Panel de métricas e insights de tu zona".
6. `badge !== null` → insignia "Profesional PRO" visible en perfil, búsquedas y cotizaciones.

---

## 3. Transiciones de estado

### 3.1 Suscripción

```text
(sin suscripción) --checkout OK--> ACTIVE
ACTIVE --cancel-renewal--> CANCELLED_PENDING_EXPIRATION --fin de endDate (job backend)--> EXPIRED
ACTIVE --checkout otro plan OK--> EXPIRED (cerrada ahora) + nueva ACTIVE
ACTIVE --checkout mismo plan--> ACTIVE (idempotente, sin cobro)
```

**Reglas de UI por estado**:

| Estado | Tarjeta del plan | Acciones |
| :--- | :--- | :--- |
| Estándar implícito | "Tu Plan Actual" en Estándar | Suscribirse a Pro/Max |
| `ACTIVE` Pro/Max | "Tu Plan Actual" en el plan vigente | Upgrade al otro plan; "Cancelar renovación" |
| `CANCELLED_PENDING_EXPIRATION` | "Tu Plan Actual" + "Cancelada (Vigente hasta `endDate`)" | Sin cancelar; permite cambiar de plan |
| `EXPIRED` (histórico) | No aplica: el backend ya devuelve el plan vigente | — |

### 3.2 Límite de oficios

```text
selección < maxTrades  --seleccionar--> selección = maxTrades (resto deshabilitado)
selección = maxTrades  --deseleccionar--> selección < maxTrades (resto habilitado)
guardar con selección > maxTrades  --409--> mensaje junto al selector, selección conservada
```

---

## 4. Validaciones de cliente

| Regla | Dónde | Mensaje |
| :--- | :--- | :--- |
| Plan contratable ∈ {PRO, MAX} | Checkout | "El Plan Estándar no requiere suscripción." |
| Ciclo ∈ {MENSUAL, ANUAL} | Checkout | "Elegí una frecuencia de facturación." |
| Medio de pago ∈ {tarjeta, billetera} | Checkout | "Elegí un medio de pago." |
| `selectedCount <= maxTrades` | Registro / onboarding / perfil | Aviso de límite (R-05) |
| Declaración jurada aceptada | Registro / onboarding / perfil | "Debés aceptar la declaración jurada." |
| Confirmación explícita de cancelación | Diálogo de cancelación | Botón deshabilitado hasta confirmar |

---

## 5. Modelo de errores del cliente

```ts
class SubscriptionServiceError extends Error {
  readonly status: number | null;
  readonly code: string | null;      // body.error
  readonly isNetworkError: boolean;
}
```

**Mapeo a UI** (`subscriptionErrorMessages.ts`):

| `code` / condición | Copy |
| :--- | :--- |
| `SUBSCRIPTION_LIMIT_EXCEEDED` | `message` del backend tal cual, junto al selector de oficios (+ CTA solo autenticado) |
| `PLAN_UPGRADE_REQUIRED` | Vista bloqueada de métricas + CTA "Hacete Max" |
| `INSUFFICIENT_FUNDS` | `message` del backend + reintentar |
| `PAYMENT_DECLINED` | `message` del backend + reintentar |
| `SUBSCRIPTION_CONFLICT` | `message` del backend (p. ej. "ya está cancelada") |
| Sin respuesta / red | "No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente." |

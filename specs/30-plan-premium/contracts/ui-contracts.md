# UI Contracts — Plan Premium (US 30)

**Fecha**: 2026-11-17 | **Feature**: [spec.md](../spec.md) | **API**: [backend-subscription-api.yaml](./backend-subscription-api.yaml)

Contratos de comportamiento observable de la UI. Cada bloque define estados, textos literales, acciones y criterios verificables por tests.

---

## UC-01 — Pantalla de planes (`/planes`)

**Ruta**: `PLANS_PATH = '/planes'`, registrada en `App.tsx` con `ProtectedRoute allowedRoles={['PROFESIONAL']}` dentro del layout de dashboard.

**Estados**:

| Estado | Condición | Render |
| :--- | :--- | :--- |
| Cargando | catálogo o suscripción en vuelo | Esqueletos de las 3 tarjetas, sin saltos de layout |
| Listo | ambos 200 | Título "Elegí tu Plan Premium", subtítulo "Potenciá tu trabajo y conseguí más clientes", 3 tarjetas, alternador |
| Error de catálogo | falla `GET /plans` | Aviso con reintento; no se muestran precios parciales |
| Error de suscripción | falla `GET /me/subscription` | Tarjetas sin estado "actual" + aviso de reintento; las acciones de contratación quedan deshabilitadas |

**Reglas**:
- El plan activo se indica con "Tu Plan Actual" deshabilitado en su tarjeta (FR-004).
- Plan Estándar: `endDate`, `billingCycle` y `nextBillingDate` nulos ⇒ no se renderiza bloque de fechas.
- Plan pago: se muestran inicio, fin, ciclo y próxima facturación (`formatDateTime`).
- `status === 'CANCELLED_PENDING_EXPIRATION'` ⇒ texto "Cancelada (Vigente hasta {fecha})".
- El acceso Corona aparece solo para profesionales autenticados, en `FloatingSidebar`, con ícono `Crown` y `aria-label="Planes Premium"`.
- Usuario no profesional que entra por URL a `/planes` ⇒ mensaje contextual de exclusividad + opción de postularse como profesional.

---

## UC-02 — Tarjeta de plan (`PlanCard`)

| `planCode` | CTA | Estado |
| :--- | :--- | :--- |
| `ESTANDAR` | "Tu Plan Actual" | Deshabilitado si es el plan vigente; "Suscribirse" nunca aplica al Estándar |
| `PRO` | "Suscribirse" o "Tu Plan Actual" | Deshabilitado si es el vigente |
| `MAX` | "Hacete Max" o "Tu Plan Actual" | Deshabilitado si es el vigente |

**Contenido**: nombre, precio según ciclo (`$4.999/mes` o `$49.990/año`), badge "¡Más Popular!" en Pro, ícono dorado en Max, y bullets de `benefits` (ver `data-model.md` §2.4).

**Accesibilidad**: cada tarjeta es un `article` con `aria-labelledby` al nombre del plan; el CTA deshabilitado expone `aria-disabled="true"` y no dispara checkout.

---

## UC-03 — Alternador de facturación (`BillingCycleToggle`)

- Dos opciones: "Mensual" y "Anual (Ahorrá 20%)".
- Cambiar de opción actualiza todos los precios en < 100 ms sin recargar ni volver a pedir el catálogo (SC-002).
- El estado es local a la pantalla; no se persiste.
- El toggle es un grupo de radio accesible (`role="radiogroup"`, flechas del teclado).

---

## UC-04 — Checkout (`CheckoutModal`)

**Pasos** (máximo 3, SC-003):

1. **Plan y ciclo**: muestra plan elegido, ciclo seleccionado e importe exacto (`formatCurrency` del valor del catálogo).
2. **Medio de pago**: "Tarjeta de crédito/débito" (→ `APRO`) y "Billetera virtual" (→ `WALLET`). Nunca se muestran códigos técnicos.
3. **Confirmación**: resumen + botón "Confirmar pago".

**Reglas**:
- El botón de confirmar se deshabilita mientras la petición está en vuelo (sin doble submit).
- Éxito: mensaje de confirmación con `transactionReference`, se cierra el modal y `refetch` de la suscripción actualiza el plan en toda la pantalla sin reiniciar sesión (US2 esc. 2).
- Rechazo `422 INSUFFICIENT_FUNDS` / `400 PAYMENT_DECLINED`: el modal permanece abierto, muestra el `message` del backend, no cambia el plan y permite reintentar con otro medio (US2 esc. 3).
- El modal advierte que el cambio de plan es inmediato (ver `research.md` R-07).
- Cerrar con Escape o backdrop no deja la petición huérfana: si ya se envió, el resultado se refleja igual.

---

## UC-05 — Cancelar renovación (`CancelRenewalDialog`)

- Visible solo con `planCode !== 'ESTANDAR'`, `status === 'ACTIVE'` y `autoRenew === true`.
- El diálogo detalla que los beneficios se mantienen hasta `endDate` y exige confirmación explícita (FR-012/FR-013).
- Éxito: la tarjeta pasa a "Cancelada (Vigente hasta {fecha})" y desaparece la acción de cancelar.
- `409 SUBSCRIPTION_CONFLICT`: se muestra el `message` del backend y se refresca la suscripción.

---

## UC-06 — Límite de oficios (registro, onboarding, edición de perfil)

Contrato compartido; difiere solo en la fuente del tope y el CTA (`data-model.md` §2.2).

**Comportamiento**:

1. Al cargar, se resuelve `maxTrades` (registro: catálogo Estándar; autenticado: suscripción).
2. Al alcanzar el tope, las opciones no seleccionadas del catálogo se deshabilitan y aparece el aviso.
3. Deseleccionar vuelve a habilitar opciones.
4. Con tope `null` (Pro/Max) no se deshabilita nada ni se muestra aviso.
5. Enviar por encima del tope (estado desactualizado) ⇒ `409 SUBSCRIPTION_LIMIT_EXCEEDED`:
   - Se muestra el `message` del backend tal cual, junto al selector de oficios.
   - Se conserva la selección y la declaración tipeada.
   - Se refresca la suscripción.
   - CTA "Elegí tu Plan Premium" solo en onboarding/perfil; nunca en registro.

**Textos literales**:

- Registro (aviso preventivo): `El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max`
- Backend (`409`): `El <Plan> permite un máximo de <N> oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.`
- CTA autenticado: `Elegí tu Plan Premium`

**Superficies**:

| Archivo | Punto de integración |
| :--- | :--- |
| `src/components/auth/professional/ProfessionalRegistrationFlow.tsx` | `handleToggleTrade` (reemplaza el tope actual de 8) |
| `src/components/onboarding/OnboardingWizard.tsx` | paso de oficios (`selectedTradeCodes`) |
| `src/components/profile/edit/ProfessionalProfileEditForm.tsx` | selector de oficios + `changeTrades` |

---

## UC-07 — Insignia "Profesional PRO"

- Componente compartido que recibe `badge: 'PRO' | 'MAX' | null` y no renderiza nada si es `null`.
- Superficies activas: `ProfessionalSearchCard` (`badge` de `ProfessionalSummaryResponse`), cotización (`badge` de `QuotationResponseDTO`) y ficha pública del profesional (`badge` de `ProfessionalProfileResponse`).
- Texto accesible: "Profesional PRO" (Pro) / "Profesional MAX" (Max); nunca solo color.

---

## UC-08 — Comisión informativa por plan

- El aviso de comisión de visita en onboarding y edición de perfil usa `effectiveCommissionRate` de la suscripción vigente (`data-model.md` §2.3), no la tasa base.
- Texto: `Se aplicará una comisión del {porcentaje} sobre el valor de la visita técnica.`
- Ejemplos: Estándar `10%`, Pro `5%`, Max `0%`.
- Si `effectiveCommissionRate` llega `null`, se deriva del catálogo (`baseRate * (1 - visitCommissionDiscountPct / 100)`) sin bloquear el formulario.

---

## UC-09 — Métricas Plan Max (`/metricas`)

- `METRICS_PATH = '/metricas'`, `allowedRoles={['PROFESIONAL']}`, entrada visible para todos los profesionales.
- `200`: tarjetas de precio promedio, mediana, rango, solicitudes completadas, tiempo medio de adjudicación y tendencia de demanda (`BAJA`/`MEDIA`/`ALTA`). Valores nulos se muestran como "Sin datos".
- `403 PLAN_UPGRADE_REQUIRED`: `MetricsLockedView` con preview de la funcionalidad y CTA destacado "Hacete Max" hacia `/planes`.
- Error de red/500: aviso con reintento, sin mostrar datos parciales.

---

## UC-10 — Mapeo de errores

| Origen | UI |
| :--- | :--- |
| `SUBSCRIPTION_LIMIT_EXCEEDED` | Mensaje del backend junto al selector de oficios (+ CTA solo autenticado) |
| `PLAN_UPGRADE_REQUIRED` | Vista bloqueada de métricas + CTA "Hacete Max" |
| `INSUFFICIENT_FUNDS` | Mensaje del backend en el checkout + reintento |
| `PAYMENT_DECLINED` | Mensaje del backend en el checkout + reintento |
| `SUBSCRIPTION_CONFLICT` | Mensaje del backend + refresco de suscripción |
| Red sin respuesta | "No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente." |

**Regla transversal**: los mapeadores leen `body.error` y `body.message`; nunca reescriben el `message` de los códigos de negocio US 30.

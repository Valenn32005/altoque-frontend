# Quickstart — Validación de Plan Premium (US 30)

**Fecha**: 2026-11-17 | **Plan**: [plan.md](./plan.md) | **Contratos**: [contracts/](./contracts)

Guía de validación end-to-end. No contiene implementación: describe cómo comprobar cada resultado observable.

---

## Prerrequisitos

| Requisito | Detalle |
| :--- | :--- |
| Node | 18+ (Docker usa `node:20-alpine`) |
| Dependencias | `npm install` en `Frontend_AlToque` |
| Entorno | `.env` copiado de `.env.example` |
| Backend (modo real) | `Backend_AlToque` corriendo en `http://localhost:8080` |
| Salud del backend | `curl -i http://localhost:8080/api/v1/health` → `200` |
| Usuario de prueba | Un profesional verificado y un cliente verificado |

### Modos de ejecución

```bash
# Modo real (proxy de Vite hacia el backend)
VITE_ENABLE_MOCK_API=false npm run dev     # http://localhost:4173/

# Modo mock (sin backend; reproduce catálogo, checkout y errores)
VITE_ENABLE_MOCK_API=true npm run dev
```

### Comandos de verificación

```bash
npm run lint
npm run typecheck
npm run test
npm run test -- src/pages/PlansPage.test.tsx   # un archivo
```

---

## Escenarios de validación

### S1 — Acceso desde el menú Corona (FR-001, US1 esc. 1)

1. Iniciar sesión como `PROFESIONAL`.
2. En la barra lateral del dashboard, ubicar el ícono de corona ("Planes Premium").
3. Hacer clic.

**Esperado**: navega a `/planes`, muestra "Elegí tu Plan Premium" y el subtítulo "Potenciá tu trabajo y conseguí más clientes". La barra pública (Header/Footer) no se renderiza.

**Verificar además**: entrar como `CLIENT` o `ADMIN` a `/planes` por URL ⇒ mensaje de exclusividad para profesionales.

### S2 — Comparativa y plan activo (FR-002, FR-004, US1 esc. 2-3)

Con un profesional sin plan pago:

**Esperado**:
- Tres tarjetas: Estándar `$0/mes`, Pro `$4.999/mes` con "¡Más Popular!", Max `$9.999/mes` con ícono dorado.
- Estándar muestra "Tu Plan Actual" deshabilitado; Pro "Suscribirse"; Max "Hacete Max".
- Estándar no muestra fechas, ciclo ni renovación.
- Cada tarjeta muestra el límite de oficios derivado de `maxTrades`: Estándar "Hasta 2 oficios activos", Pro/Max "Oficios ilimitados" (US1 esc. 5).

### S3 — Alternador Mensual/Anual (FR-003, SC-002, US1 esc. 4)

1. Observar los precios en "Mensual".
2. Activar "Anual (Ahorrá 20%)".

**Esperado**: los importes cambian a `$49.990/año` (Pro) y `$99.990/año` (Max) sin recargar la página, en menos de 100 ms. La etiqueta se mantiene literal.

### S4 — Checkout exitoso (FR-005, US2 esc. 1-2)

1. Con Plan Estándar, presionar "Suscribirse" en Pro.
2. Verificar el paso 1: plan, ciclo e importe exacto.
3. Elegir "Tarjeta de crédito/débito".
4. Confirmar.

**Esperado**: mensaje de éxito con referencia de transacción; la tarjeta Pro pasa a "Tu Plan Actual"; el resto de la app refleja el plan sin reiniciar sesión. Repetir con "Billetera virtual" sobre Max ⇒ `$9.999` o `$99.990` según ciclo.

### S5 — Pago rechazado (US2 esc. 3)

El backend aprueba `APRO` y `WALLET`; los rechazos (`FUND` → `422`, `OTHE` → `400`) **no son alcanzables desde la UI**. Validar con tests de componente/servicio mockeando la respuesta.

**Esperado**: el modal permanece abierto, muestra el `message` del backend, el plan no cambia y se puede reintentar con otro medio.

### S6 — Cancelar renovación (FR-012, FR-013, SC-006, US7 esc. 1-2)

Con Pro o Max `ACTIVE`:

1. Presionar "Cancelar renovación".
2. Leer el detalle de la fecha de fin de beneficios y confirmar.

**Esperado**: estado "Cancelada (Vigente hasta {fecha})", desaparece la acción de cancelar, no se ofrecen cobros futuros. Repetir sobre una suscripción ya cancelada (mock o backend) ⇒ `409 SUBSCRIPTION_CONFLICT` con el mensaje del backend.

### S7 — Límite de oficios en registro (FR-006, US3 esc. 3)

1. Ir a `/registro/profesional` (sin sesión).
2. Seleccionar 2 oficios del catálogo.

**Esperado**: el resto de las opciones se deshabilita y aparece el aviso `El Plan Estándar incluye hasta 2 oficios activos; podés sumar más con Plan Pro o Max`. No hay CTA a `/planes`. Deseleccionar un oficio vuelve a habilitar el resto.

### S8 — Límite de oficios en onboarding y perfil (FR-015, US3 esc. 4)

Con Plan Estándar y 2 oficios activos:

1. Abrir el paso de oficios del onboarding y el selector de edición de perfil.

**Esperado**: opciones restantes deshabilitadas, aviso del límite y CTA "Elegí tu Plan Premium" que navega a `/planes`.

**Fallback `409`**: con la pantalla abierta, forzar el cambio de plan a Estándar por backend/mock y guardar una selección de 3 oficios.

**Esperado**: mensaje del backend junto al selector (`El Plan Estándar permite un máximo de 2 oficios activos. Actualizá a Plan Pro o Max para oficios ilimitados.`), selección conservada, suscripción refrescada y ninguna firma nueva registrada.

**Con Pro/Max**: seleccionar 3 o más oficios y guardar ⇒ sin bloqueo ni aviso.

### S9 — Insignia "Profesional PRO" (FR-008, US4)

1. Con el profesional en Pro o Max, buscar profesionales de su oficio/zona como cliente.
2. Abrir una cotización enviada por ese profesional.

**Esperado**: insignia visible en la tarjeta de búsqueda, en la cotización y en la ficha pública del profesional (`ProfessionalProfileResponse.badge`). Con Plan Estándar, no aparece en ninguna superficie.

### S10 — Comisión por visita según plan (FR-010, US5)

1. Con Estándar, abrir el aviso de comisión en onboarding/perfil ⇒ `10%`.
2. Contratar Pro ⇒ `5%`.
3. Contratar Max ⇒ `0%`.

**Esperado**: el aviso informa `effectiveCommissionRate` de la suscripción vigente. Si el campo llega `null`, se deriva del catálogo con la tasa base sin bloquear el formulario.

### S11 — Métricas Plan Max (FR-011, US6)

1. Con Max activo, abrir "Métricas" ⇒ panel con precios promedio, mediana, rango, solicitudes, tiempo de adjudicación y tendencia.
2. Con Estándar o Pro, abrir "Métricas" ⇒ vista bloqueada con preview y CTA "Hacete Max" que navega a `/planes`.

**Verificar**: el `403 PLAN_UPGRADE_REQUIRED` es la causa del bloqueo (DevTools → Network), no un `200` con datos vacíos.

### S12 — Rutas protegidas y navegación

| Caso | Esperado |
| :--- | :--- |
| Sin sesión en `/planes` o `/metricas` | Redirección a `/login` |
| `CLIENT` en `/planes` | Mensaje de exclusividad profesional |
| `ADMIN` en `/planes` | Redirección a `/admin` (comportamiento vigente de `ProtectedRoute`) |
| Profesional en dashboard | Ítem Corona visible |
| Cliente en dashboard | Ítem Corona ausente |

---

## Criterios de cierre

- [ ] `npm run lint`, `npm run typecheck` y `npm run test` sin errores.
- [ ] S1-S12 verificados en modo real o mock, con evidencia (captura o salida de test).
- [ ] Ningún precio ni beneficio hardcodeado en el código (`grep` de `4.999`/`9.999` sin resultados en `src/`).
- [ ] Los mapeadores leen `body.error` y conservan el `message` del backend en los códigos US 30.
- [ ] Sin requests duplicadas al alternar el ciclo ni al confirmar el checkout.

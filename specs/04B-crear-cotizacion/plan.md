# Implementation Plan: Crear Cotización / Presupuesto (US 4B — Frontend)

**Branch**: `feature/us-4b-crear-cotizacion` | **Date**: 2026-10-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/04B-crear-cotizacion/spec.md`

**Tasks**: [tasks.md](./tasks.md)

---

## Summary

Extender la pantalla de detalle de solicitud del profesional (`/solicitudes/:id`) con la acción "Enviar presupuesto". El flujo incluye:

1. Botón visible solo para solicitudes `OPEN`/`IN_QUOTATION` y sesión `PROFESSIONAL`.
2. Modal accesible con validación local de `amount`, `estimatedMinutes` y `note`.
3. Servicio real sobre `apiClient` (`POST /api/v1/professionals/me/service-requests/{requestId}/quotations`).
4. Servicio mock en memoria con 8 escenarios seleccionables en desarrollo.
5. Hook `useSubmitQuotation` con anti-doble-envío.
6. Indicador "Presupuesto enviado" tras `201` o `409` de duplicado.
7. Manejo diferenciado de `400`, `401`, `404`, `409` y `500`/red.
8. Cero invocaciones a la Geolocation API.

No se agregan dependencias.

---

## Technical Context

**Language/Version**: TypeScript 5.x / React 19

**Primary Dependencies**: React, React Router 7, Axios, Tailwind, `lucide-react`, Vitest + Testing Library. Sin dependencias nuevas.

**Storage**: `localStorage` para la sesión; `sessionStorage` solo para el escenario del mock.

**Testing**: Vitest, Testing Library, `jsdom`; tests junto al código.

**Target Platform**: Navegador web responsive.

**Project Type**: SPA React + Vite.

**Performance Goals**: apertura del formulario inmediata; envío sin bloqueo perceptible más allá de la red; un solo request por confirmación.

**Constraints**:
- No usar `any`; `unknown` + type guards.
- No invocar `navigator.geolocation`.
- Reutilizar `apiClient`, `Button`, `Input`, tokens `brand-*`.
- Los mensajes del backend tienen prioridad sobre los de respaldo.

**Scale/Scope**: 1 tipo nuevo, 1 servicio real, 1 mock, 1 hook, 1 modal, 1 selector de escenario, extensión de 1 página y de 1 tipo existente.

---

## Constitution Check

| Principio | Cumplimiento | Evidencia |
|---|---|---|
| **I. Component → Hook → Service → API** | ✅ PASS | `QuotationFormDialog` → `useSubmitQuotation` → `quotationService` → `apiClient`. |
| **II. Type Safety** | ✅ PASS | `src/types/quotation.ts` con interfaces explícitas; sin `any`. |
| **III. Client-side Validation** | ✅ PASS | Validación de monto y minutos antes de despachar la petición. |
| **IV. Design System** | ✅ PASS | `Button`, `Input`, `Alert`, `brand-*` y `lucide-react`. |
| **V. Test Coverage** | ✅ PASS | Tests de servicio real, mock, hook, modal, página y manejo de 401. |

**Post-design re-check**: ✅ PASS. Sin violaciones.

---

## Project Structure

### Documentation (this feature)

```text
specs/04B-crear-cotizacion/
├── plan.md              # Este archivo
├── tasks.md             # Desglose T001..T0xx
└── spec.md
```

### Source Code (repository root)

```text
src/
├── types/
│   ├── quotation.ts                                 # NUEVO
│   └── professionalSolicitud.ts                     # MODIFICADO (hasQuotation/myQuotation)
├── services/
│   ├── quotationService.ts                          # NUEVO
│   └── quotationService.mock.ts                     # NUEVO
├── hooks/
│   └── useSubmitQuotation.ts                        # NUEVO
├── components/solicitudes/
│   ├── QuotationFormDialog.tsx                      # NUEVO
│   ├── QuotationSentIndicator.tsx                   # NUEVO
│   └── QuotationMockScenarioSelector.tsx            # NUEVO
├── utils/
│   └── quotationMockScenario.ts                     # NUEVO
└── pages/
    └── ProfessionalSolicitudDetailPage.tsx          # MODIFICADO
```

**Structure Decision**: se respeta la organización existente por tipo (`types`, `services`, `hooks`, `components/solicitudes`, `pages`). No se crea una ruta nueva.

---

## Design Outline

### 1. Tipos

```typescript
export type QuotationStatus = 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface CreateQuotationRequest {
  amount: number;
  estimatedMinutes: number;
  note?: string;
}

export interface QuotationResponse {
  id: number;
  serviceRequestId: number;
  amount: number;
  estimatedMinutes: number;
  note?: string | null;
  distanceKm: number | null;
  status: QuotationStatus;
  createdAt: string;
}
```

`QuotationApiError` lleva `code`, `statusCode`, `isNetworkError` y `apiError`. Códigos: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `NOT_QUOTABLE`, `DUPLICATE`, `NETWORK_ERROR`, `SERVER_ERROR`, `UNKNOWN`.

### 2. Servicio real

`quotationRealService.submit(requestId, payload)`:
- Valida `requestId` entero positivo.
- `apiClient.post('/api/v1/professionals/me/service-requests/{id}/quotations', payload)`.
- `201` → `QuotationResponse`.
- `409` se desambigua por `message`: "ya existe"/"ya enviaste" → `DUPLICATE`; resto → `NOT_QUOTABLE`.
- `401/403/404/400/5xx` → códigos correspondientes.
- Error sin `response` → `NETWORK_ERROR`.

### 3. Mock y escenarios

`quotationMockScenario` usa `sessionStorage` con clave propia (`al_toque_us4b_mock_scenario`). Escenarios: `success`, `validation`, `not-quotable`, `duplicate`, `not-found`, `server-error`, `network-error`, `expired-session`. El selector se renderiza solo con `VITE_ENABLE_MOCK_API === 'true'` en el detalle.

El mock guarda cotizaciones en memoria por solicitud para que el segundo envío sea `DUPLICATE` y `reset()` restaure el estado.

### 4. Hook

`useSubmitQuotation`:
- Estado `idle | submitting | success | error`.
- `submit(requestId, payload): Promise<boolean>`.
- Ref anti-doble-envío: la segunda llamada concurrente devuelve `false`.
- Expone `error` y `quotation`.

### 5. Modal de cotización

`QuotationFormDialog`:
- `role="dialog"`, `aria-modal`, `aria-labelledby`, foco inicial en el monto y restauración del foco al cerrar.
- Campos: "Costo estimado ($)", "Tiempo estimado (minutos)", "Nota para el cliente (opcional)".
- Validación local:
  - monto requerido, formato `^\d+(\.\d{1,2})?$`, mayor a cero;
  - minutos requeridos, entero `^\d+$`, mayor a cero;
  - nota máximo 2000 con contador.
- Errores con `role="alert"`.
- Botón "Confirmar envío" deshabilitado durante el envío, con spinner.
- "Cancelar" disponible; si hay envío en curso se muestra una advertencia.
- Error del backend visible; "Reintentar" para `500`/red.
- ESC cierra solo cuando no hay envío en curso.

### 6. Extensión del detalle

`ProfessionalSolicitudDetailPage`:
- `canQuote = (status === 'OPEN' || status === 'IN_QUOTATION') && !alreadyQuoted && !requestClosed`.
- `alreadyQuoted` se inicializa desde `solicitud.hasQuotation` y se activa con `201` o `409 DUPLICATE`.
- `requestClosed` se activa con `409 NOT_QUOTABLE`.
- `201`: cierra modal, muestra "Presupuesto enviado correctamente" y reemplaza el botón por `QuotationSentIndicator` con monto y minutos.
- `400`: mantiene el modal abierto con el mensaje del backend.
- `404`: cierra el modal y muestra un panel con "Volver al listado".
- `401`: `logout()` una sola vez; `ProtectedRoute` redirige al login.
- No se muestra `distanceKm` al profesional.

### 7. Accesibilidad y responsive

- Labels asociados con `htmlFor`/`id` vía `Input`.
- Foco visible con `focus:ring-*`.
- Mensajes anunciados con `role="alert"`.
- Modal `max-w-lg` con `p-4` y botones de altura táctil adecuada.
- `inputMode="decimal"` en monto y `inputMode="numeric"` en minutos.

---

## Testing Strategy

- **`quotationService.test.ts`**: endpoint, cuerpo y mapeo de errores (`400`, `401`, `404`, `409` duplicado/no cotizable, `500`, red).
- **`quotationService.mock.test.ts`**: los 8 escenarios y el estado en memoria.
- **`useSubmitQuotation.test.ts`**: éxito, error, anti-doble-envío y 401.
- **`QuotationFormDialog.test.tsx`**: validaciones, envío, loading, errores, reintento, accesibilidad.
- **`QuotationSentIndicator.test.tsx`**: monto y minutos visibles.
- **`ProfessionalSolicitudDetailPage.test.tsx`**: botón según estado/rol, apertura del modal, éxito, `409`, `404`, `400`, `401`, `hasQuotation`.
- **Regresión**: la suite existente de US 4A debe seguir verde.

---

## Dependencies & Risks

| Dependencia / riesgo | Impacto | Mitigación |
|---|---|---|
| `hasQuotation` no viene del backend | No se puede mostrar el indicador al reabrir | El backend de US 4B lo agrega al detalle; la UI lo trata como opcional. |
| Doble clic | Duplicado accidental | Botón deshabilitado + ref en el hook. |
| `409` ambiguo | Mensaje o estado incorrecto | El backend usa mensajes distintos; el servicio los clasifica. |
| Mock con estado compartido entre tests | Tests flaky | `reset()` en `beforeEach` y clave de escenario independiente. |

No se agregan dependencias.

---

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| — | — | — |

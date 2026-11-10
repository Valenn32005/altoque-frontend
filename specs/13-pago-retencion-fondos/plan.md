# Implementation Plan: US 13 — Pago y Retención de Fondos

**Branch**: `feature/us-13-pago-retencion-fondos` | **Date**: 2026-11-10 | **Spec**: [spec.md](./spec.md)  
**Input**: Especificación funcional validada de la US 13, contratos del backend en `../Backend_AlToque/specs/13-pago-retencion-fondos/contracts/` y commit `17cc370` del backend.

---

## Summary

Implementar en el frontend de AlToque el circuito integral de contratación y pago atómico mediante pasarela simulada, retención y liberación de fondos, generación y descarga privada de comprobantes PDF, gestión de cuenta bancaria del profesional (CBU/Alias con CUIT enmascarado), consulta de liquidaciones con deducción de comisión, notificaciones in-app y nuevo estado `CLOSED` de la solicitud. Todo bajo estricta separación de capas (Constitución I), tipado riguroso con paridad de DTOs (Constitución II), validación client-side de formularios (Constitución III) y fidelidad visual con tokens existentes por rol (Constitución VI).

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto: `strict`, `noImplicitAny`, `strictNullChecks`, `useUnknownInCatchVariables`).  
**Primary Dependencies**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React (sin dependencias adicionales).  
**Storage**: `localStorage` (sesión activa bajo clave `al_toque_session`).  
**Testing**: Vitest 5 + jsdom + `@testing-library/react` + `@testing-library/user-event`. Setup en `src/test/setup.ts`. Globals habilitados.  
**Target Platform**: Navegador Web moderno (Desktop y Mobile responsive, dev server port `4173`).  
**Project Type**: SPA (Single Page Application) React con Vite 8.  
**Performance Goals**: Feedback de validación de formularios en cliente < 100ms; bloqueo inmediato anti-doble-envío; streaming y descarga de PDF eficiente con liberación de memoria `URL.revokeObjectURL`.  
**Constraints**: 
- Prohibición de librerías de componentes externas.
- Separación estricta de identidades de rol: verde de marca (`brand-green`, `#178052`) para Cliente, azul de marca (`brand-blue`, `#035C97`) para Profesional, slate para neutros.
- Paridad exacta con los endpoints del backend bajo `/api/v1/clients/me/**` y `/api/v1/professionals/me/**`.
- Activación dual servicio real / mock mediante `VITE_ENABLE_MOCK_API === 'true'`.

---

## Constitution Check

*GATE: Evaluación frente a `.specify/memory/constitution.md`*

| Principio Constitucional | Estado | Evidencia y Justificación en este Plan |
|---|---|---|
| **I. Component & Service Separation** | **PASS** | Componentes de UI (`ClientCheckoutPage` y sus componentes, páginas) consumen exclusivamente hooks (`useAcceptAndPay`, `useClientPayments`, etc.), los cuales delegan en servicios (`paymentService`, `bankAccountService`, `settlementService`). Cero llamadas Axios directas desde componentes. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASS** | Todas las interfaces (`AcceptAndPayResponse`, `ClientPaymentSummary`, `ClientPaymentDetail`, `ProfessionalBankAccount`, `ProfessionalSettlementItem`) se tipan en `src/types/` replicando exactamente los contratos `client-payment-api.md` y `professional-settlement-api.md`. Cero uso de `any`. |
| **III. Client-Side Form & State Validation** | **PASS** | Módulo `src/utils/bankAccountValidation.ts` valida formato de CBU (22 dígitos), Alias (6-20 chars) y algoritmo módulo 11 de AFIP para CUIT antes de despachar `PUT /bank-account`. Módulo `src/utils/cardValidation.ts` valida en cliente el formulario de tarjeta decorativo (número, vencimiento, titular y CVV); la página de pago bloquea envíos simultáneos. |
| **IV. Environment-Driven Configuration** | **PASS** | URL base de API provista por `apiClient` (`VITE_API_BASE_URL`). Conmutación a mocks mediante `import.meta.env.VITE_ENABLE_MOCK_API === 'true'`. |
| **V. Developer Experience & Local Readiness** | **PASS** | Se proveen servicios mock completos (`paymentService.mock.ts`, `bankAccountService.mock.ts`, `settlementService.mock.ts`, y actualización de `solicitudService.mock.ts`) para operar 100% desconectado del backend. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASS** | Uso exclusivo de tokens Tailwind existentes: paleta verde para el cliente, azul para el profesional, slate para solicitudes `CLOSED`. Tipografía Poppins/Figtree y componentes base de `src/components/ui/`. |

---

## 1. Arquitectura por Capas y Catálogo de Archivos

### 1.1. Tipos (`src/types/`)
- `src/types/payment.ts` *(NUEVO)*: Define `PaymentStatus` (`RETAINED`, `PENDING_RELEASE`, `CREDITED`, `REFUNDED`), `PaymentMethodCode` (`APRO`, `FUND`, `OTHE`, `WALLET`), `AcceptAndPayRequest`, `AcceptAndPayResponse`, `ClientPaymentSummary`, `ClientPaymentDetail`, `PagedClientPaymentsResponse` y errores tipados `PaymentApiError`.
- `src/types/bankAccount.ts` *(NUEVO)*: Define `BankAccountType` (`CBU`, `ALIAS`), `ProfessionalBankAccount`, `SaveBankAccountRequest`, `SaveBankAccountResponse` y errores `BankAccountApiError`.
- `src/types/settlement.ts` *(NUEVO)*: Define `SettlementStatus` (`TRANSFERRED`, `PENDING_TRANSFER`), `ProfessionalSettlementItem`, `PagedProfessionalSettlementsResponse` y errores `SettlementApiError`.
- `src/types/solicitud.ts` *(MODIFICADO)*:
  - Extender `ServiceRequestStatus` incorporando `'CLOSED'`.
  - Extender interfaz `ServiceRequest` agregando `readonly paymentId?: number | null;` (según commit backend `17cc370`).
- `src/types/professionalSolicitud.ts` *(MODIFICADO)*:
  - Extender `ProfessionalServiceRequestStatus` incorporando `'CLOSED'`.
- `src/types/notification.ts` *(MODIFICADO)*:
  - Extender `NotificationType` con `'PAYMENT_SETTLED'` y `'PAYMENT_BANK_ACCOUNT_REQUIRED'`.

### 1.2. Servicios API y Mocks (`src/services/`)
- `src/services/paymentService.ts` *(NUEVO)*:
  - Encapsula llamadas a `/api/v1/clients/me/payments/**` y `/api/v1/clients/me/service-requests/{requestId}/quotations/{quotationId}/accept-and-pay`.
  - Método `downloadReceiptPdf(paymentId: number)` con `responseType: 'blob'`, parseo de `Content-Disposition` y retorno de `{ blob, filename }`.
  - Exporta `paymentService` conmutado por `VITE_ENABLE_MOCK_API`.
- `src/services/paymentService.mock.ts` *(NUEVO)*:
  - Implementación en memoria con escenarios simulados de cobro aprobado (`APRO`, `WALLET`), rechazos (`FUND`, `OTHE`), respuestas paginadas y generación de blob PDF sintético.
- `src/services/bankAccountService.ts` *(NUEVO)*:
  - Encapsula `GET` (200 o 204) y `PUT` `/api/v1/professionals/me/bank-account`.
  - Exporta `bankAccountService` conmutado por `VITE_ENABLE_MOCK_API`.
- `src/services/bankAccountService.mock.ts` *(NUEVO)*:
  - Mock en memoria que simula cuenta bancaria existente, estado 204 sin cuenta, y actualización con retorno de `transferredPendingCount`.
- `src/services/settlementService.ts` *(NUEVO)*:
  - Encapsula `GET /api/v1/professionals/me/settlements?page=...&size=...`.
  - Exporta `settlementService` conmutado por `VITE_ENABLE_MOCK_API`.
- `src/services/settlementService.mock.ts` *(NUEVO)*:
  - Mock en memoria con liquidaciones simuladas `TRANSFERRED` y `PENDING_TRANSFER`.
- `src/services/solicitudService.ts` y `solicitudService.mock.ts` *(MODIFICADOS)*:
  - Asegurar que `solicitudService.getMy(id)` y su mock expongan y devuelvan `paymentId` en la respuesta de detalle.

### 1.3. Utilidades (`src/utils/`)
- `src/utils/paymentFormat.ts` *(NUEVO)*:
  - Antes de crearlo, la Fase 3 debe revisar con `grep` los formateos de moneda y fecha que ya existen (por ejemplo en `ClientQuotationCard.tsx`, `ActiveJobsSection.tsx`, `SolicitudAcceptedQuotationCard.tsx`) y reutilizarlos o extraerlos en lugar de duplicarlos, sin modificar su comportamiento actual.
  - `formatCurrency(amount: number)`: Importe en moneda argentina (`es-AR`) con dos decimales exactos.
  - `formatDateTime(isoDate: string)`: Fecha en formato `dd/MM/yyyy HH:mm` en zona horaria oficial `America/Argentina/Buenos_Aires`.
  - `formatRemainingReleaseTime(releaseDueAt: string)`: Cuenta regresiva pedagógica para la ventana de 48 hs.
- `src/utils/bankAccountValidation.ts` *(NUEVO)*:
  - `validateCuit(cuit: string)`: Algoritmo módulo 11 de AFIP idéntico a `CuitValidator.java` del backend.
  - `maskCuit(cuit: string)`: Formato enmascarado `20-******45-3`.
  - `validateBankAccount(data)`: Validaciones client-side de CBU, ALIAS, titular y CUIT.
- `src/utils/solicitudStatus.ts` *(MODIFICADO)*:
  - Agregar `CLOSED` a `NON_EDITABLE_STATUSES` y `NON_CANCELABLE_STATUSES`.
  - Actualizar `nonEditableReason()` y `nonCancelableReason()` para `CLOSED`.
  - Mapear `STATUS_LABELS.CLOSED = 'Cerrado'`.
  - Mapear `STATUS_BADGE_STYLES.CLOSED = 'bg-slate-200 text-slate-700'`.
- `src/utils/notifications.ts` *(MODIFICADO)*:
  - Enrutar `PAYMENT_SETTLED` a `/mis-liquidaciones`.
  - Enrutar `PAYMENT_BANK_ACCOUNT_REQUIRED` a `/mi-cuenta-bancaria`.

### 1.4. Hooks (`src/hooks/`)
- `src/hooks/useAcceptAndPay.ts` *(NUEVO)*:
  - Orquesta el estado `idle` | `paying` | `success` | `error`.
  - Anti-doble-envío con `useRef(isPayingRef)`.
  - Generación, persistencia y ciclo de vida de `idempotencyKey` UUID v4.
- `src/hooks/useClientPayments.ts` *(NUEVO)*:
  - Paginación del historial de pagos del cliente, recarga (`reload`) y control de estados.
- `src/hooks/useClientPaymentDetail.ts` *(NUEVO)*:
  - Carga y detalle de un pago propio con línea de tiempo y verificación de pertenencia.
- `src/hooks/useDownloadReceipt.ts` *(NUEVO)*:
  - Estado `isDownloading`, consumo de blob, trigger de descarga en navegador y liberación de memoria.
- `src/hooks/useProfessionalBankAccount.ts` *(NUEVO)*:
  - Consulta de cuenta bancaria (soporta 204 No Content), guardado con captura de errores `fields` del backend y refresco.
- `src/hooks/useProfessionalSettlements.ts` *(NUEVO)*:
  - Listado paginado de liquidaciones y conteo de transferencias pendientes.

### 1.5. Componentes (`src/components/`)
- `src/components/solicitudes/AcceptAndPayDialog.tsx` *(RETIRADO por el rediseño del checkout; ver 1.7)*: la versión inicial era un modal con selector de medio simulado; lo reemplaza la página de pago.
- `src/components/solicitudes/SolicitudConfirmationPanel.tsx` *(MODIFICADO)*:
  - Recibe `paymentId?: number | null`.
  - Cuando la solicitud está en `COMPLETED` y el pago en `PENDING_RELEASE`: renderiza la cuenta regresiva de la ventana de 48 hs.
  - El botón "Iniciar reclamo" se muestra deshabilitado con el texto "Próximamente" (sin llamar a endpoints).
  - Si `paymentId == null`, omite los bloques de pago.
- `src/components/payments/ClientPaymentTimeline.tsx` *(NUEVO)*:
  - Línea de tiempo visual del pago (Retenido -> Realizado -> Ventana 48 hs -> Acreditado).
- `src/components/bankAccount/BankAccountForm.tsx` *(NUEVO)*:
  - Formulario asistido con radio buttons CBU/ALIAS, inputs validados y CUIT enmascarado.

### 1.6. Páginas (`src/pages/`)
- `src/pages/ClientPaymentsPage.tsx` *(NUEVO)*: Vista `/mis-pagos` para el cliente.
- `src/pages/ClientPaymentDetailPage.tsx` *(NUEVO)*: Vista `/mis-pagos/:id` para el cliente.
- `src/pages/ProfessionalBankAccountPage.tsx` *(NUEVO)*: Vista `/mi-cuenta-bancaria` para el profesional.
- `src/pages/ProfessionalSettlementsPage.tsx` *(NUEVO)*: Vista `/mis-liquidaciones` para el profesional.
- `src/pages/ClientCheckoutPage.tsx` *(NUEVO, rediseño)*: Vista `/solicitudes/:id/presupuestos/:quotationId/pago` para el cliente (ver 1.7).
- `src/pages/ClientQuotationsPage.tsx` *(MODIFICADO)*: el botón "Contratar" navega a la página de pago y, al volver con el pago aprobado (estado de navegación), muestra el banner de éxito con enlaces a chat y `/mis-pagos/:id`.
- `src/pages/ClientSolicitudDetailPage.tsx` *(MODIFICADO)*: Pasa `paymentId` a `SolicitudConfirmationPanel`.

### 1.7. Rediseño del checkout: página de pago completa (Fase 10)
Fuente de verdad: `DISENO-CHECKOUT-ALTOQUE.md` (en la carpeta `pagos-turnos-para-altoque` del workspace). Reemplaza al modal `AcceptAndPayDialog`; el backend y los contratos no cambian.
- `src/utils/cardValidation.ts` *(NUEVO)*: `validateCardNumber`, `validateCardName`, `validateExpiry`, `validateCvv` (portados de `strategies/cardValidation.ts` de turnos) y los formateadores del número (de a 4 dígitos) y del vencimiento (`MM/AA`).
- `src/components/payments/CardVisual.tsx` *(NUEVO)*: tarjeta visual con gradiente `brand-green` → `brand-green-dark`.
- `src/components/payments/CardPaymentForm.tsx` *(NUEVO)*: tarjeta visual, campos, validación y chips `APRO`/`OTHE`/`FUND`. Es el ÚNICO dueño de los datos de tarjeta (estado local): hacia afuera solo emite el `paymentMethodCode` elegido, y el estado se descarta al desmontarse.
- `src/components/payments/WalletCheckout.tsx` *(NUEVO)*: "Checkout de billetera virtual" con saldo consultado al backend y recarga simulada.
- `src/components/payments/CheckoutSummary.tsx` *(NUEVO)*: panel "Detalle del pago".
- `src/components/payments/PaymentErrorModal.tsx` *(NUEVO)*: modal de error con título y mensaje, foco atrapado y cierre con Escape.
- `src/pages/ClientCheckoutPage.tsx` *(NUEVO)*: obtiene la cotización con `useClientQuotations`, aloja `useAcceptAndPay` (la clave de idempotencia vive en la página, no en los componentes de método) y alterna internamente entre los medios y la pantalla de billetera.
- `src/constants/routes.ts` *(MODIFICADO)*: `clientCheckoutPath(requestId, quotationId)` → `/solicitudes/:id/presupuestos/:quotationId/pago`.
- `src/App.tsx` *(MODIFICADO)*: ruta registrada bajo `ProtectedRoute allowedRoles={['CLIENT']}`.
- `AcceptAndPayDialog.tsx` y `AcceptAndPayDialog.test.tsx`: quedan sin uso; se borran solo con confirmación expresa de Mailen (ver T118).

Decisión de navegación: al aprobarse el pago, la página navega a la lista de cotizaciones con `state: { hiredPayment }` (la respuesta del pago: comprobante, `paymentId` y `conversationId`; nunca datos de tarjeta ni nada en la URL). La lista inicializa el banner desde ese estado y, al montarse, recarga las cotizaciones.

---

## 2. Rutas y Navegación

### 2.1. Definición de Constantes (`src/constants/routes.ts`)
```typescript
export const CLIENT_PAYMENTS_PATH = '/mis-pagos';
export const clientPaymentDetailPath = (id: number): string => `/mis-pagos/${id}`;
export const PROFESSIONAL_SETTLEMENTS_PATH = '/mis-liquidaciones';
export const PROFESSIONAL_BANK_ACCOUNT_PATH = '/mi-cuenta-bancaria';
// Rediseño del checkout (Fase 10):
export const clientCheckoutPath = (requestId: number, quotationId: number): string =>
  `/solicitudes/${requestId}/presupuestos/${quotationId}/pago`;
```

### 2.2. Registro en `src/App.tsx`
Configuración bajo `ProtectedRoute` con restricción estricta de roles:
```tsx
{/* Rutas de Pagos del Cliente */}
<Route
  path={CLIENT_PAYMENTS_PATH}
  element={
    <ProtectedRoute allowedRoles={['CLIENT']}>
      <ClientPaymentsPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/mis-pagos/:id"
  element={
    <ProtectedRoute allowedRoles={['CLIENT']}>
      <ClientPaymentDetailPage />
    </ProtectedRoute>
  }
/>

{/* Rutas Financieras del Profesional */}
<Route
  path={PROFESSIONAL_SETTLEMENTS_PATH}
  element={
    <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
      <ProfessionalSettlementsPage />
    </ProtectedRoute>
  }
/>
<Route
  path={PROFESSIONAL_BANK_ACCOUNT_PATH}
  element={
    <ProtectedRoute allowedRoles={['PROFESSIONAL']}>
      <ProfessionalBankAccountPage />
    </ProtectedRoute>
  }
/>
```

### 2.3. Menú y Barra Lateral en `DashboardLayout.tsx`
- En el menú de usuario del cliente: agregar "Mis pagos" (`/mis-pagos`).
- En el menú de usuario del profesional: agregar "Mis liquidaciones" (`/mis-liquidaciones`) y "Mi cuenta bancaria" (`/mi-cuenta-bancaria`).
- En la barra lateral de iconos:
  - Para `CLIENT`: nuevo botón/icono verde de pagos enlazando a `/mis-pagos`.
  - Para `PROFESSIONAL`: nuevo botón/icono azul de liquidaciones enlazando a `/mis-liquidaciones`.

---

## 3. Flujo de Pago Atómico (`ClientCheckoutPage` + `useAcceptAndPay`)

### 3.1. Máquina de Estados
```text
[idle] ──(Click "Pagar con tarjeta de prueba →" / "Pagar con billetera virtual")──> [paying] ──(200 OK)──> [success]
                                         │
                                         ├──(402, 409, 500, Red)──> [error]
                                         │                              │
                                         └──────(Click "Reintentar")────┘
```

### 3.2. Ciclo de Vida de `idempotencyKey`
1. Al enviar el primer intento de pago desde la página, el hook genera la clave inicial (UUID v4). El hook vive en `ClientCheckoutPage`, por lo que la clave se mantiene estable aunque el cliente pase de los medios de pago a la pantalla de billetera y vuelva.
2. Se envía `POST .../accept-and-pay` con `idempotencyKey: key` y `paymentMethodCode`.
3. **Manejo de Reintentos**:
   - **Error de Red (sin respuesta HTTP)** o **409 `PAYMENT_IN_PROGRESS`**: Se conserva exactamente la **MISMA** `key` para que el reintento sea idempotente y el backend devuelva el resultado original sin cobrar dos veces.
   - **402 `PAYMENT_INSUFFICIENT_FUNDS` / `PAYMENT_DECLINED_BY_ISSUER`**: Se genera una **NUEVA** `key` automáticamente para permitir reintentar con otro medio.
   - **409 `PAYMENT_ATTEMPT_EXPIRED` / `PAYMENT_ATTEMPT_COMPENSATED`**: Se genera una **NUEVA** `key`.
   - **500 `PAYMENT_PERSISTENCE_ERROR`**: Se genera una **NUEVA** `key` (el cobro previo fue compensado/reembolsado automáticamente).
   - **Cambio de medio de pago (otro chip `APRO`/`OTHE`/`FUND` o billetera virtual)**: Se genera una **NUEVA** `key`.

### 3.3. Tabla de Acciones por Código de Respuesta
| Código HTTP | Código API | Mensaje al Usuario | Acción en Frontend |
|---|---|---|---|
| `200 OK` | - | ¡Contratación y pago confirmados! | Vuelve a la lista de cotizaciones con el banner de éxito y el comprobante (la lista se recarga al montarse). |
| `400 Bad Request` | `VALIDATION_ERROR` | Error en los datos del medio de pago. | Muestra error por campo devuelto en `fields`. |
| `402 Payment Required` | `PAYMENT_INSUFFICIENT_FUNDS` | El medio de pago no posee fondos suficientes. | Modal de error; la página queda abierta, regenera clave de idempotencia, permite elegir otro medio. |
| `402 Payment Required` | `PAYMENT_DECLINED_BY_ISSUER` | La operación fue rechazada por la entidad emisora. | Modal de error; la página queda abierta, regenera clave de idempotencia. |
| `409 Conflict` | `PAYMENT_IN_PROGRESS` | El pago aún se encuentra en procesamiento. | Permite reintentar en unos segundos con la MISMA clave. |
| `409 Conflict` | `PAYMENT_ALREADY_IN_PROGRESS` | Existe otro cobro en curso o en conciliación para esta cotización. | Informa espera de hasta 5 minutos, sugiere reintentar más tarde. |
| `409 Conflict` | `PAYMENT_ATTEMPT_EXPIRED` | El intento de pago anterior expiró. | Regenera clave nueva y permite reintentar. |
| `409 Conflict` | `PAYMENT_ATTEMPT_COMPENSATED` | El intento previo fue cancelado. | Regenera clave nueva y permite reintentar. |
| `409 Conflict` | `QUOTATION_CONFLICT` | La solicitud o cotización ya no está disponible. | Modal de error y aviso en la página con la acción "Volver y actualizar" (regresa a la lista de cotizaciones). |
| `500 Internal Error` | `PAYMENT_PERSISTENCE_ERROR` | No se pudo registrar el pago localmente y fue revertido. No se realizó ningún cobro. | Informa seguridad, regenera clave nueva y permite reintentar. |
| `Network Error` | `NETWORK_ERROR` | No se pudo conectar con el servidor. | Permite reintentar con la MISMA clave de idempotencia. |

---

## 4. Limpieza del Flujo Histórico de Aceptación (US 9)

> [!IMPORTANT]
> **NO se elimina ningún archivo en esta fase de planificación.** Los archivos y bloques identificados serán eliminados/reescritos de forma controlada en la fase de implementación previa confirmación:

### Archivos a Eliminar Físicamente:
1. `src/hooks/useAcceptQuotation.ts`
2. `src/components/solicitudes/AcceptQuotationDialog.tsx`

### Bloques de Código a Eliminar:
1. `src/services/quotationService.ts`:
   - Firma en interface: `accept(requestId: number, quotationId: number): Promise<AcceptQuotationResponse>;`
   - Implementación: método `accept()` (desde la línea 452) y la función auxiliar `mapAcceptError` (usada en la línea 474).
   - Imports que quedan sin uso: `AcceptQuotationResponse` e `isAcceptQuotationResponse`.
2. `src/services/quotationService.mock.ts`:
   - Firma en `IQuotationMockService`.
   - Implementación mock de `accept()` (desde la línea 243; verificar el cierre real del método, que continúa más allá de la línea 264) y sus imports sin uso.
4. `src/types/quotation.ts`:
   - Interfaz `AcceptQuotationResponse` (línea 118) y guarda `isAcceptQuotationResponse` (línea 471), que quedan huérfanas al borrar `accept()`. Antes de borrarlas, verificar con `grep` que `AcceptAndPayResponse` no las reutiliza.
3. `src/services/quotationService.test.ts`:
   - Los 6 tests propios de `accept` dentro de `describe('quotationService — accept (US 9)')` (líneas 435-513).
   - **ATENCIÓN**: el `describe('getRecentClientQuotations')` (líneas 514-613) está ANIDADO dentro del describe de `accept` (el cierre `});` del archivo está en la línea 614). Esos tests no tienen relación con `accept` y NO se borran: antes de eliminar el bloque hay que subirlos a un `describe` de nivel superior (por ejemplo `describe('quotationRealService — getRecentClientQuotations')`) conservando su contenido, y verificar que el recuento de tests de ese bloque no cambia.

### Archivos de Test a Reescribir:
1. `src/pages/ClientQuotationsAcceptance.test.tsx`:
   - Se reescribió para probar la integración de `ClientQuotationsPage` con `useAcceptAndPay`. Con el rediseño del checkout se reescribe otra vez: la lista navega a la página de pago y vuelve con el banner; los escenarios de pago (aprobación, 402, reintentos con misma clave, `QUOTATION_CONFLICT`) pasan a `ClientCheckoutPage.test.tsx`.

---

## 5. Mapeo Exhaustivo del Estado `CLOSED`

Lugares exactos verificados en el código que deben actualizarse:

| Archivo | Líneas Afectadas | Símbolo / Función | Cambio Específico |
|---|---|---|---|
| `src/types/solicitud.ts` | 8-13 | `ServiceRequestStatus` | Agregar `'CLOSED'` a la unión de tipos. |
| `src/types/professionalSolicitud.ts` | 9 | `ProfessionalServiceRequestStatus` | Agregar `'CLOSED'` a la unión de tipos. |
| `src/utils/solicitudStatus.ts` | 8-12 | `NON_EDITABLE_STATUSES` | Agregar `'CLOSED'`. |
| `src/utils/solicitudStatus.ts` | 14 | `NON_CANCELABLE_STATUSES` | Agregar `'CLOSED'`. |
| `src/utils/solicitudStatus.ts` | 25-35 | `nonEditableReason()` | Agregar `case 'CLOSED': return 'Esta solicitud está cerrada y no puede editarse.';` |
| `src/utils/solicitudStatus.ts` | 38-48 | `nonCancelableReason()` | Agregar `case 'CLOSED': return 'No puede cancelarse: la solicitud ya fue completada y cerrada.';` |
| `src/utils/solicitudStatus.ts` | 50-56 | `STATUS_LABELS` | Mapear `CLOSED: 'Cerrado'`. |
| `src/utils/solicitudStatus.ts` | 58-64 | `STATUS_BADGE_STYLES` | Mapear `CLOSED: 'bg-slate-200 text-slate-700'`. |
| `src/components/solicitudes/SolicitudSummaryHeader.tsx` | - | Badge de cabecera | Renderiza badge de `CLOSED` automáticamente vía `STATUS_BADGE_STYLES`. |
| `src/components/dashboard/ActiveJobsSection.tsx` | 72, 147 | Filtros de trabajos activos | No cambia: filtra estrictamente por `HIRED`, excluyendo `CLOSED` y `COMPLETED`. |
| `src/pages/EditSolicitudPage.tsx` | 107 | `isEditableStatus` | Bloquea edición con mensaje adecuado si está `CLOSED`. |
| `src/pages/MisSolicitudesPage.tsx` | 122, 213 | `isEditableStatus`, `isCancelableStatus` | Bloquea edición y cancelación si está `CLOSED`. |

---

## 6. Ventana de Liberación de 48 hs y Manejo de Reclamo

1. **Adquisición del Pago**:
   - `GET /api/v1/clients/me/service-requests/{id}` devuelve `paymentId` (`number | null`).
   - Si `paymentId !== null`, el hook `useClientPaymentDetail(paymentId)` consulta `GET /api/v1/clients/me/payments/{paymentId}`.
2. **Cálculo de Cuenta Regresiva**:
   - Se toma `releaseDueAt` provisto por el backend (cadena ISO-8601).
   - Se evalúa en `America/Argentina/Buenos_Aires` mediante `formatRemainingReleaseTime(releaseDueAt)`.
3. **Comportamiento del Botón de Reclamo**:
   - Cuando la solicitud está en `COMPLETED` y el pago en `PENDING_RELEASE`:
     - Se muestra la cuenta regresiva en el panel lateral `SolicitudConfirmationPanel`.
     - El botón "Iniciar reclamo" se muestra **DESHABILITADO** con el texto *"Próximamente"*.
     - **Cero llamadas**: No se llama a ningún endpoint de reclamo (el endpoint de la US 12 requiere `HIRED` y la US 15 implementará disputas post-servicio). No se inventa ningún diálogo ni botón de asistencia alternativo.
   - Si `paymentId == null` (solicitud previa a la US 13): se omite todo bloque de pago y cuenta regresiva.

---

## 7. Formulario de Cuenta Bancaria del Profesional

1. **Validaciones en Cliente (`src/utils/bankAccountValidation.ts`)**:
   - `accountType`: Selector `CBU` o `ALIAS`.
   - `accountIdentifier`:
     - CBU: 22 dígitos numéricos (`/^[0-9]{22}$/`). Mensaje: *"El CBU debe contener exactamente 22 dígitos numéricos."*
     - ALIAS: 6 a 20 caracteres alfanuméricos, puntos o guiones (`/^[a-zA-Z0-9.-]{6,20}$/`). Mensaje: *"El Alias debe tener entre 6 y 20 caracteres (letras, números, punto o guion)."*
   - `holderName`: 2 a 150 caracteres.
   - `holderCuit`: 11 dígitos, validado con algoritmo de módulo 11 de AFIP. Acepta ingreso con o sin guiones (`XX-XXXXXXXX-X`).
2. **Mapeo de Errores del Backend**:
   - Ante errores 400 (`INVALID_CUIT_FORMAT`, `INVALID_BANK_ACCOUNT_FORMAT`, `VALIDATION_ERROR`), el backend responde `{ code, message, fields: [{ field, message }] }`.
   - El formulario resalta cada input individual mapeado desde `fields`.
3. **Visualización y Confirmación**:
   - CUIT siempre exhibido enmascarado (`20-******45-3`) tras guardar.
   - Si `transferredPendingCount > 0`, se muestra un banner de éxito destacando: *"Se transfirieron N liquidaciones pendientes a tu cuenta"*.

---

## 8. Estrategia de Pruebas y Cálculo de Línea Base

### 8.1. Archivos de Test Nuevos y Modificados

| Pieza | Archivo de Test | Casos a Cubrir |
|---|---|---|
| **Utilidades** | `src/utils/paymentFormat.test.ts` | Formato moneda es-AR con 2 decimales, fechas en Buenos Aires, cálculo de tiempo restante y expiración. |
| **Utilidades** | `src/utils/bankAccountValidation.test.ts` | CBU (válido 22 dígitos, inválido longitud y caracteres), Alias (válido 6-20, inválido), CUIT módulo 11 (dígito verificador válido, inválido, con guiones, enmascaramiento). |
| **Servicios** | `src/services/paymentService.test.ts` | Métodos `acceptAndPay`, `listClientPayments`, `getClientPaymentDetail`, `downloadReceiptPdf` con axios mockeado y captura de errores (400, 402, 404, 409, 500, red). Switch `VITE_ENABLE_MOCK_API`. |
| **Servicios** | `src/services/paymentService.mock.test.ts` | Respuestas y escenarios del mock en memoria (APRO, FUND, OTHE, WALLET, paginación, blob). |
| **Servicios** | `src/services/bankAccountService.test.ts` | GET (200, 204), PUT (200 con `transferredPendingCount`, 400 por campo, 403 sin perfil). Switch `VITE_ENABLE_MOCK_API`. |
| **Servicios** | `src/services/bankAccountService.mock.test.ts` | Mock en memoria de cuenta bancaria. |
| **Servicios** | `src/services/settlementService.test.ts` | GET paginado con TRANSFERRED y PENDING_TRANSFER. Switch `VITE_ENABLE_MOCK_API`. |
| **Servicios** | `src/services/settlementService.mock.test.ts` | Mock en memoria de liquidaciones. |
| **Hooks** | `src/hooks/useAcceptAndPay.test.ts` | Estados `idle`->`paying`->`success`/`error`, anti-doble-envío, reutilización de clave ante red/409 IN_PROGRESS, renovación ante 402/500/expirado. |
| **Hooks** | `src/hooks/useClientPayments.test.ts` | Carga, paginación, error con reintento, vacío. |
| **Hooks** | `src/hooks/useClientPaymentDetail.test.ts` | Carga por ID, 404 no encontrado. |
| **Hooks** | `src/hooks/useDownloadReceipt.test.ts` | Estado `isDownloading`, llamada al servicio, trigger en DOM y `revokeObjectURL`. |
| **Hooks** | `src/hooks/useProfessionalBankAccount.test.ts` | 200 cuenta cargada, 204 sin cuenta, guardado exitoso y errores de campo. |
| **Hooks** | `src/hooks/useProfessionalSettlements.test.ts` | Paginación y cálculo de pendientes. |
| **Componentes** | `src/components/solicitudes/AcceptAndPayDialog.test.tsx` | *(retirado con el rediseño; sus casos pasan a `ClientCheckoutPage.test.tsx`)* |
| **Componentes** | `src/components/solicitudes/SolicitudConfirmationPanel.test.tsx` | Ventana de 48 hs con cuenta regresiva, botón "Iniciar reclamo" deshabilitado con "Próximamente" en COMPLETED, omisión de pago cuando paymentId es null. |
| **Páginas** | `src/pages/ClientPaymentsPage.test.tsx` | Lista de pagos paginada, carga, vacío, error con reintento. |
| **Páginas** | `src/pages/ClientPaymentDetailPage.test.tsx` | Detalle del pago, línea de tiempo, solo grossAmount (sin comisiones), descarga PDF. |
| **Páginas** | `src/pages/ProfessionalBankAccountPage.test.tsx` | Formulario de cuenta, validación en cliente, errores de API, guardado con CUIT enmascarado. |
| **Páginas** | `src/pages/ProfessionalSettlementsPage.test.tsx` | Lista de liquidaciones, colores de rol profesional, banner PENDING_TRANSFER. |
| **Páginas (US 9)** | `src/pages/ClientQuotationsAcceptance.test.tsx` | Reescribe la prueba de integración: "Contratar" navega a la página de pago y el banner de éxito aparece al volver. |

### 8.2. Proyección de la Línea Base de Tests
- **Línea base actual**: 205 archivos de test, 1999 pruebas en verde.
- **Pruebas a eliminar de US 9**: 6 pruebas del bloque `describe('quotationService — accept (US 9)')` en `quotationService.test.ts`.
- **Pruebas nuevas estimadas**: ~80 a 100 pruebas unitarias y de integración distribuidas en los 20 archivos de test detallados.
- **Resultado proyectado**: suite completa en verde con cero fallos (`npm test -- --run`). Total esperado = 1999 existentes − 6 eliminados de `accept` − los tests de `ClientQuotationsAcceptance.test.tsx` que se reemplacen + los nuevos. El número exacto se mide al cerrar cada fase; no se fija de antemano.

---

## 9. Fases de Implementación Propuestas

Las fases están ordenadas de forma secuencial y modular, permitiendo verificación independiente (`typecheck`, `lint`, `test`) y commits atómicos:

### Fase 1: Tipos de Dominio y Estado `CLOSED`
- **Objetivo**: Incorporar los nuevos tipos en `src/types/` y registrar el estado `CLOSED` en todo el sistema.
- **Tareas**:
  - Crear `src/types/payment.ts`, `src/types/bankAccount.ts`, `src/types/settlement.ts`.
  - Actualizar `src/types/solicitud.ts` (`CLOSED`, `paymentId?: number | null`) y `src/types/professionalSolicitud.ts`.
  - Actualizar `src/utils/solicitudStatus.ts` (`NON_EDITABLE_STATUSES`, `NON_CANCELABLE_STATUSES`, `nonEditableReason`, `nonCancelableReason`, `STATUS_LABELS`, `STATUS_BADGE_STYLES`).
- **Criterio de Aceptación**: `npm run typecheck` pasa sin errores; solicitudes `CLOSED` bloquean edición/cancelación y muestran badge "Cerrado".

### Fase 2: Servicios API y Mocks
- **Objetivo**: Implementar la comunicación de red desacoplada para pagos, cuentas y liquidaciones con paridad de contratos y soporte mock.
- **Tareas**:
  - Crear `paymentService.ts` y `paymentService.mock.ts` (con descarga de blob PDF).
  - Crear `bankAccountService.ts` y `bankAccountService.mock.ts`.
  - Crear `settlementService.ts` y `settlementMockService.ts`.
  - Actualizar `solicitudService.ts` y `solicitudService.mock.ts` para entregar `paymentId`.
  - Tests unitarios de servicios y mocks con verificación del switch `VITE_ENABLE_MOCK_API`.
- **Criterio de Aceptación**: Tests unitarios de todos los servicios en verde con cobertura de códigos 200, 204, 400, 402, 403, 404, 409 y 500.

### Fase 3: Utilidades Puras de Formato y Validación
- **Objetivo**: Desarrollar helpers puros de formateo y validación con pruebas exhaustivas.
- **Tareas**:
  - Crear `src/utils/paymentFormat.ts` (`formatCurrency`, `formatDateTime`, `formatRemainingReleaseTime`).
  - Crear `src/utils/bankAccountValidation.ts` (`validateCuit`, `maskCuit`, `validateBankAccount`).
  - Tests unitarios completos en `paymentFormat.test.ts` y `bankAccountValidation.test.ts`.
- **Criterio de Aceptación**: 100% de tests de utilidades en verde comprobando moneda `es-AR` con dos decimales, zona `America/Argentina/Buenos_Aires` y algoritmo módulo 11 de AFIP.

### Fase 4: Flujo de Contratación y Pago Atómico (`useAcceptAndPay`; checkout rediseñado en la Fase 10)
- **Objetivo**: Proveer la experiencia de checkout del cliente en la comparación de cotizaciones.
- **Tareas**:
  - Implementar hook `useAcceptAndPay.ts` con manejo de idempotencia UUID v4 y anti-doble-envío.
  - Crear el diálogo inicial `AcceptAndPayDialog.tsx` (versión inicial; reemplazado en la Fase 10 por la página de pago).
  - Integrar en `ClientQuotationsPage.tsx`: reemplazar diálogo anterior, mostrar banner superior post-pago con enlaces a chat y `/mis-pagos/:id`, y refrescar listado.
  - Reescribir `src/pages/ClientQuotationsAcceptance.test.tsx` en esta misma fase (aprobación, rechazos 402, reintento con la misma clave ante error de red, banner con comprobante, enlaces a chat y comprobante), porque la página deja de usar `AcceptQuotationDialog` y `useAcceptQuotation`.
  - Definir en `constants/routes.ts` las constantes de `/mis-pagos` y `/mis-pagos/:id` para que el banner no use rutas escritas a mano.
  - Crear `AcceptAndPayDialog.test.tsx` y `useAcceptAndPay.test.ts`.
- **Criterio de Aceptación**: Flujo de contratación ejecutable; reintentos de red reutilizan la clave; rechazos 402 generan nueva clave; cotización aceptada y demás rechazadas tras refresco; `npm test -- --run` completo en verde al cerrar la fase (la suite no queda en rojo entre fases).

### Fase 5: Historial de Pagos, Detalle y Descarga de Comprobante
- **Objetivo**: Permitir al cliente consultar sus pagos y descargar su comprobante oficial en PDF.
- **Tareas**:
  - Implementar hooks `useClientPayments.ts`, `useClientPaymentDetail.ts`, `useDownloadReceipt.ts`.
  - Crear páginas `ClientPaymentsPage.tsx` y `ClientPaymentDetailPage.tsx` (con línea de tiempo, solo `grossAmount`).
  - Crear `ClientPaymentTimeline.tsx`.
  - Registrar en `App.tsx` las rutas `/mis-pagos` y `/mis-pagos/:id` con `ProtectedRoute allowedRoles={['CLIENT']}`, junto con las páginas, para que el enlace del banner de la Fase 4 resuelva.
  - Tests unitarios y de componentes de las páginas y hooks.
- **Criterio de Aceptación**: Tabla paginada funcional; detalle muestra solo monto pagado; descarga de PDF genera archivo binario y libera URL en memoria.

### Fase 6: Ventana de 48 hs e Integración en Solicitud
- **Objetivo**: Reflejar el estado del pago y la cuenta regresiva en el detalle de la solicitud del cliente.
- **Tareas**:
  - Actualizar `SolicitudConfirmationPanel.tsx` para consumir `paymentId` y mostrar la ventana de 48 hs en `COMPLETED`.
  - Configurar botón "Iniciar reclamo" deshabilitado con "Próximamente" sin llamadas a API.
  - Actualizar `ClientSolicitudDetailPage.tsx` pasando `paymentId`.
  - Tests en `SolicitudConfirmationPanel.test.tsx`.
- **Criterio de Aceptación**: Cuenta regresiva visible cuando está en `PENDING_RELEASE`; botón de reclamo deshabilitado; solicitudes sin pago operan normalmente.

### Fase 7: Cuenta Bancaria y Liquidaciones del Profesional
- **Objetivo**: Proveer al profesional la vinculación de su CBU/Alias y consulta de liquidaciones con comisiones deducidas.
- **Tareas**:
  - Implementar hooks `useProfessionalBankAccount.ts` y `useProfessionalSettlements.ts`.
  - Crear componente `BankAccountForm.tsx`.
  - Crear páginas `ProfessionalBankAccountPage.tsx` y `ProfessionalSettlementsPage.tsx` con colores de rol azul.
  - Registrar en `App.tsx` las rutas `/mis-liquidaciones` y `/mi-cuenta-bancaria` con `ProtectedRoute allowedRoles={['PROFESSIONAL']}` y sus constantes en `constants/routes.ts`.
  - Tests en `ProfessionalBankAccountPage.test.tsx` y `ProfessionalSettlementsPage.test.tsx`.
- **Criterio de Aceptación**: Alta y edición de cuenta con validación CUIT módulo 11 y CUIT enmascarado; aviso de liquidaciones transferidas; tabla de liquidaciones con desglose de comisión y neto.

### Fase 8: Notificaciones, Enrutamiento y Navegación
- **Objetivo**: Integrar los destinos de notificación y las nuevas rutas en el menú y layouts de la aplicación.
- **Tareas**:
  - Actualizar `src/types/notification.ts` (`PAYMENT_SETTLED`, `PAYMENT_BANK_ACCOUNT_REQUIRED`).
  - Actualizar `src/utils/notifications.ts` enrutando a `/mis-liquidaciones` y `/mi-cuenta-bancaria`.
  - Verificar que las 4 rutas protegidas por rol (registradas en las Fases 5 y 7) quedan alcanzables desde el menú y desde las notificaciones.
  - Actualizar `DashboardLayout.tsx` con ítems de menú y botones de barra lateral según rol activo.
  - Tests de navegación y notificaciones.
- **Criterio de Aceptación**: Al hacer clic en las notificaciones se navega a la sección correspondiente; rutas protegidas impiden acceso cruzado; menús respetan colores de rol.

### Fase 9: Limpieza de la US 9 y Reescritura de Tests
- **Objetivo**: Eliminar el código legado de aceptación simple de cotizaciones sin pago.
- **Tareas**:
  - Previa confirmación expresa de Mailen (implica borrar archivos): eliminar `useAcceptQuotation.ts` y `AcceptQuotationDialog.tsx`.
  - Eliminar método `accept()` y `mapAcceptError` en `quotationService.ts`, `accept()` en `quotationService.mock.ts`, y los tipos `AcceptQuotationResponse` e `isAcceptQuotationResponse` en `types/quotation.ts`.
  - En `quotationService.test.ts`: subir `getRecentClientQuotations` (líneas 514-613) a un `describe` de nivel superior y luego eliminar los 6 tests de `accept`.
- **Criterio de Aceptación**: Suite completa en verde con `npm test -- --run`; el bloque `getRecentClientQuotations` conserva exactamente sus tests; `grep -rn "useAcceptQuotation\|AcceptQuotationDialog\|AcceptQuotationResponse\|isAcceptQuotationResponse\|mapAcceptError" src` no devuelve resultados; `npm run typecheck`, `npm run lint` y `npm run build` sin errores.

### Fase 10: Rediseño del checkout (página completa)
- **Objetivo**: Reemplazar el modal `AcceptAndPayDialog` por la página de pago de dos columnas de `DISENO-CHECKOUT-ALTOQUE.md`.
- **Tareas**: TDD (tests primero, mostrando el primer fallo): `cardValidation`, `CardVisual`, `CardPaymentForm`, `WalletCheckout`, `PaymentErrorModal`, `ClientCheckoutPage`, reescritura de `ClientQuotationsAcceptance.test.tsx` y rutas; luego implementación y, con confirmación de Mailen, retiro de `AcceptAndPayDialog` y su test. Detalle en la fase 10 de `tasks.md`.
- **Criterio de Aceptación**: criterios de la sección 9 del diseño (resumen con monto del servidor, tarjeta visual, validaciones, chips, billetera con saldo remoto y recarga, llamada de pago solo con `paymentMethodCode` e `idempotencyKey`, sin `localStorage`/`sessionStorage`, ruta solo para `CLIENT`, sin clases azules); `typecheck`, `lint`, `test` y `build` sin errores nuevos frente a la línea base.

## Fase adicional: Billetera virtual con saldo y recarga

1. Implementar `walletService.getWallet()` y `walletService.topUp(amount)` para los endpoints autenticados del backend, validando la estructura de las respuestas y enviando únicamente el monto de la recarga.
2. Implementar `useWallet` para carga, reintento, recarga anti doble envío, cierre de sesión ante 401 y protección de actualizaciones tras desmontar.
3. Extender `WalletCheckout` con saldo disponible, carga/error, recargas rápidas y libres, validación de límites, panel lateral y estados de saldo insuficiente.
4. Integrar el hook en `ClientCheckoutPage`; el pago `WALLET` solo se habilita con saldo cargado suficiente y conserva el flujo de idempotencia existente.
5. Añadir tests primero para servicio, hook, componente y flujo integrado; validar con typecheck, tests, lint y build.

---

## 10. Riesgos y Puntos Abiertos

1. **Dependencia de Sincronización con el Backend (`paymentId`)**:
   - *Riesgo*: Si el backend no expone `paymentId` en `GET /api/v1/clients/me/service-requests/{id}`, el frontend no sabrá qué pago consultar para la ventana de 48 hs.
   - *Mitigación*: El backend ya implementó este cambio en el commit `17cc370`. Además, `solicitudService.mock.ts` proveerá `paymentId` en los mocks locales garantizando desarrollo autónomo antes de la integración final.
2. **Deshabilitación del Endpoint Histórico `/accept`**:
   - *Riesgo*: Cualquier llamada residual a `/accept` fallará con 409 `PAYMENT_REQUIRED_USE_ACCEPT_AND_PAY`.
   - *Mitigación*: La Fase 9 elimina por completo `quotationService.accept` y `useAcceptQuotation`, canalizando el 100% de contrataciones a través de `acceptAndPay`.
3. **Manejo de Errores en Descarga de Blobs con Axios**:
   - *Riesgo*: Cuando axios tiene `responseType: 'blob'` y el servidor responde un error 404 o 500 en JSON, `error.response.data` es un Blob y no un objeto JSON, lo que puede romper el formateo de errores si se intenta leer directamente.
   - *Mitigación*: En `paymentService.ts`, implementar un helper defensivo que, ante fallos en peticiones blob, convierta el blob de error a texto/JSON mediante `await error.response.data.text()` antes de propagar `PaymentApiError`.

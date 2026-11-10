# Technical Research: US 13 — Pago y Retención de Fondos

**Branch**: `feature/us-13-pago-retencion-fondos` | **Date**: 2026-11-10  
**Feature Spec**: [spec.md](./spec.md)

---

## 1. Contexto y Objetivos de Investigación

El objetivo principal de esta investigación técnica es consolidar las decisiones de diseño para el soporte de pagos, retención de fondos, comprobantes digitales, liquidaciones y vinculación bancaria en el frontend de AlToque, garantizando estricto cumplimiento de la Constitución (`.specify/memory/constitution.md`) y paridad con los contratos del backend en `../Backend_AlToque/specs/13-pago-retencion-fondos/contracts/`.

---

## 2. Decisiones Técnicas y Arquitectura de Integración

### 2.1. Gestión de Idempotencia en el Frontend (UUID v4)
- **Decisión**: Generar la clave `idempotencyKey` en el hook `useAcceptAndPay` utilizando el helper nativo `crypto.randomUUID()` del navegador (con fallback en regex/aleatorio si el entorno carece de él) formateado como UUID v4 estándar.
- **Ciclo de Vida de la Clave**:
  - *Reutilizar la MISMA clave*: Cuando el envío falle por error de red/timeout (sin respuesta HTTP) o cuando el backend responda HTTP 409 con código `PAYMENT_IN_PROGRESS`. Esto garantiza que un reintento no cobre dos veces si la primera petición llegó al servidor.
  - *Generar NUEVA clave*: Cuando el pago sea rechazado por la pasarela con HTTP 402 (`PAYMENT_INSUFFICIENT_FUNDS`, `PAYMENT_DECLINED_BY_ISSUER`), cuando el backend devuelva HTTP 409 `PAYMENT_ATTEMPT_EXPIRED` o `PAYMENT_ATTEMPT_COMPENSATED`, cuando devuelva HTTP 500 `PAYMENT_PERSISTENCE_ERROR`, o cuando el usuario cambie el medio de pago simulado (otro chip de la tarjeta o la billetera virtual) en la página de pago.
- **Justificación**: Cumple con el criterio de idempotencia del backend documentado en `client-payment-api.md` y asegura cero transacciones duplicadas.

### 2.2. Descarga Autenticada de Comprobantes PDF
- **Decisión**: Realizar la petición `GET /api/v1/clients/me/payments/{paymentId}/receipt` a través de `apiClient.get<Blob>(url, { responseType: 'blob', headers: { Accept: 'application/pdf' } })`.
- **Manejo en el Hook `useDownloadReceipt`**:
  - Se extrae el nombre del archivo de la cabecera HTTP `Content-Disposition` (ej. `attachment; filename="comprobante-AT-2026-000001.pdf"`). Si no viniera o no fuera parseable, se utiliza el fallback determinista `comprobante-pago-${paymentId}.pdf`.
  - Se genera una URL en memoria mediante `window.URL.createObjectURL(blob)`.
  - Se crea un elemento `<a>` oculto en el DOM con el atributo `download`, se dispara `.click()` y se remueve del DOM.
  - Se revoca inmediatamente la URL del blob con `window.URL.revokeObjectURL(url)` para evitar fugas de memoria en la sesión.
- **Justificación**: Mantiene el patrón ya utilizado en `professionalService.ts` (`getCredentialDocument`) y `adminService.ts` (`getEvidenceBlob`), garantizando que la descarga sea privada y autenticada con el Bearer token sin exponer URLs públicas.

### 2.3. Vinculación y Validación de Cuenta Bancaria (CBU / ALIAS / CUIT)
- **Decisión**: Crear el módulo `src/utils/bankAccountValidation.ts` para validación client-side inmediata (feedback < 100ms):
  - `accountType`: Obligatorio, `'CBU'` o `'ALIAS'`.
  - `accountIdentifier`:
    - Si es `CBU`: exactamente 22 dígitos numéricos (`/^[0-9]{22}$/`).
    - Si es `ALIAS`: longitud entre 6 y 20 caracteres alfanuméricos, puntos o guiones (`/^[a-zA-Z0-9.-]{6,20}$/`).
  - `holderName`: Entre 2 y 150 caracteres sin espacios en blanco exclusivos.
  - `holderCuit`: Sanitización de puntos y guiones (`cuit.replace(/[^0-9]/g, '')`), validación de longitud de 11 dígitos y verificación algorítmica de módulo 11 de AFIP idéntica a `CuitValidator.java` del backend (`int[] WEIGHTS = {5, 4, 3, 2, 7, 6, 5, 4, 3, 2}`).
- **Mapeo de Errores de API**:
  - Ante respuestas HTTP 400 (`INVALID_CUIT_FORMAT`, `INVALID_BANK_ACCOUNT_FORMAT`, `VALIDATION_ERROR`), el backend envía `{ code, message, fields: [{ field, message }] }`.
  - El hook `useProfessionalBankAccount` mapea cada elemento de `fields` hacia el estado de errores por campo del formulario (`errors.holderCuit`, `errors.accountIdentifier`), presentándolos bajo cada input.

### 2.4. Formato de Moneda, Fechas y Cálculo de Ventana de 48 hs
- **Decisión**: Crear `src/utils/paymentFormat.ts` con funciones puras:
  - `formatCurrency(amount: number): string`: `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2 })`. (Ej: `$ 15.000,00`).
  - `formatDateTime(isoDate: string): string`: `Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })`. (Ej: `08/11/2026 15:30`).
  - `formatRemainingReleaseTime(releaseDueAtIso: string, now = new Date()): { hours: number; minutes: number; isExpired: boolean; label: string }`: Cálculo de diferencia en milisegundos respecto a la hora actual. Si `diff <= 0`, `isExpired = true`; si no, entrega texto pedagógico como *"Quedan 36 horas para la liberación automática"*.
- **Justificación**: Asegura consistencia horaria en Argentina sin depender de la zona horaria del navegador del cliente y estandariza los importes con decimales exactos.

### 2.5. Consulta de Pago desde la Solicitud (`paymentId`)
- **Decisión**: El backend agregó `paymentId: Long` al DTO de `GET /api/v1/clients/me/service-requests/{id}` (commit 17cc370).
  - La interfaz `ServiceRequest` en `src/types/solicitud.ts` suma `readonly paymentId?: number | null;`.
  - `useClientSolicitudDetail` entrega la solicitud con su `paymentId`.
  - `SolicitudConfirmationPanel` recibe `paymentId?: number | null;`.
  - Si `paymentId != null`, se invoca `paymentService.getClientPaymentDetail(paymentId)` para obtener `releaseDueAt` y `hasOpenDispute`.
  - Si `solicitud.status === 'COMPLETED'` y el pago está en `PENDING_RELEASE`, se muestra la cuenta regresiva de la ventana y el botón "Iniciar reclamo" se muestra deshabilitado con el texto "Próximamente" (sin llamar a ningún endpoint).
  - Si `paymentId == null`, se omiten todos los bloques de pago.

### 2.6. Aislamiento Visual por Rol
- **Decisión**: Respetar tokens visuales de Tailwind existentes:
  - *Pantallas de Cliente (`/mis-pagos`, `/mis-pagos/:id`, `/solicitudes/:id/presupuestos`)*:
    - Utilizar verde de marca (`brand-green`, `#178052`; `brand-green-tint`, `#E6F4EC`; `emerald-100`, `green-800`), ámbar (`amber-100`, `amber-800`), slate (`slate-200`, `slate-700`) y rojo suave (`brand-red-tint`).
    - NUNCA usar azul de marca (`brand-blue`). NUNCA usar morado.
  - *Pantallas de Profesional (`/mis-liquidaciones`, `/mi-cuenta-bancaria`)*:
    - Utilizar azul de marca (`brand-blue`, `#035C97`; `brand-blue-tint`, `#E4EEF8`), ámbar y slate.
    - NUNCA usar verde de marca como identidad.

---

## 3. Resolución de Clarificaciones

Todas las decisiones previas quedaron formalizadas y cerradas en la especificación (`spec.md` - Sección "Decisiones Tomadas"):
- Rutas propias para pagos y liquidaciones con `ProtectedRoute`.
- Eliminación controlada de `quotationService.accept` y sus tests.
- Reescritura de `ClientQuotationsAcceptance.test.tsx` sobre la página de pago (antes, el diálogo modal).

### 2.3. Página de pago completa y datos de tarjeta decorativos (rediseño del checkout)
- **Decisión**: el checkout es una página completa de dos columnas (`ClientCheckoutPage`), como el checkout de turnos, no un modal. Método tarjeta con tarjeta visual, formulario validado y chips `APRO`/`OTHE`/`FUND`; billetera virtual en pantalla propia con saldo persistente y recarga simulada. Detalles en `DISENO-CHECKOUT-ALTOQUE.md` y `DISENO-BILLETERA-ALTOQUE.md`.

## Billetera virtual con saldo

La spec anterior de frontend suponía que `WALLET` no tenía saldo. Se sustituye por la pantalla definida en `DISENO-BILLETERA-ALTOQUE.md`: `GET /api/v1/clients/me/wallet` entrega el saldo y `POST /api/v1/clients/me/wallet/topups` devuelve el saldo actualizado. La UI nunca calcula el nuevo balance localmente ni acepta identidad de billetera en parámetros. La recarga se bloquea durante la petición; ante 401 se invoca `logout()`; las respuestas tardías no actualizan estado después del desmontaje. El pago sigue enviando únicamente `paymentMethodCode` e `idempotencyKey`.
- **Seguridad**: los datos de tarjeta son decorativos y viven solo en el estado local de `CardPaymentForm`. Al backend solo viajan `paymentMethodCode` e `idempotencyKey`; nada se guarda (ni `localStorage` ni `sessionStorage`), se registra en logs ni va en la URL; el estado se descarta al salir de la página.
- **Idempotencia**: `useAcceptAndPay` se aloja en la página (no en el formulario ni en la pantalla de billetera), de modo que la clave se mantiene durante todo el intento aunque el cliente alterne entre medios.
- **Navegación tras el pago**: se vuelve a la lista de cotizaciones con el pago aprobado en el estado de navegación del router (no en la URL).
- **Qué no se porta de turnos**: cuenta regresiva de reserva, seña, pago en el local, transferencia, saldo y recarga de la billetera, tarjetas guardadas, `localStorage`, clases `pt-*` y colores teal/navy.
- No hay más dudas ni marcadores `[NEEDS CLARIFICATION]`.

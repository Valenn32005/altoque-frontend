---
description: "Task list for US 13 - Pago y retención de fondos"
---

# Tasks: US 13 — Pago y Retención de Fondos

**Input**: Documentos de diseño desde `/specs/13-pago-retencion-fondos/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `contracts/`).  
**Prerequisites**: `plan.md`, `spec.md`, `contracts/`, backend commit `17cc370` (`paymentId`).  
**Baseline**: 205 archivos de test, 1999 pruebas en verde. `typecheck`, `lint` y `build` correctos.  
**Conciliación (2026-11-10)**: las fases 1 a 9 se verificaron contra el código y los tests de la rama: toda tarea de implementación y de pruebas quedó marcada. Las tareas "VERIFICACIÓN FASE n" e "Informe Fase n" se dejan sin marcar porque su evidencia (salida literal de cada fase) no es verificable a posteriori; la suite completa de hoy (237 archivos, 2335 tests) está en verde. T094 y T095 son borrados: se marcan porque los archivos ya no existen (commit `59fcf55`).  
**Rediseño del checkout**: la fase 10 (abajo) reemplaza al modal `AcceptAndPayDialog` por una página de pago completa, según `DISENO-CHECKOUT-ALTOQUE.md`.  
**Organization**: 10 fases estrictamente secuenciales con enfoque TDD (pruebas antes de implementación en cada fase), verificación intermedia con suite en verde al cerrar cada fase y tarea de informe con datos reales.

---

## Phase 1: Tipos de Dominio y Estado CLOSED

**Goal**: Definir los contratos de datos e interfaces TypeScript en `src/types/` y registrar el estado `CLOSED` en todo el sistema de estados, reglas de edición/cancelación y vistas del frontend.

### Pruebas para Fase 1
- [x] T001 [P] [US6] Crear pruebas unitarias para `solicitudStatus` cubriendo el estado `CLOSED` (no editable, no cancelable, razones de bloqueo, etiquetas y estilos) en `src/utils/solicitudStatus.test.ts` (NUEVO)

### Implementación para Fase 1
- [x] T002 [P] Crear tipos de datos para pagos (`PaymentStatus`, `PaymentMethodCode`, `AcceptAndPayRequest`, `AcceptAndPayResponse`, `ClientPaymentSummary`, `ClientPaymentDetail`, `PagedClientPaymentsResponse`) y clase de error `PaymentApiError` en `src/types/payment.ts` (NUEVO)
- [x] T003 [P] Crear tipos de datos para cuentas bancarias (`BankAccountType`, `ProfessionalBankAccount`, `SaveBankAccountRequest`, `SaveBankAccountResponse`) y errores `BankAccountApiError` en `src/types/bankAccount.ts` (NUEVO)
- [x] T004 [P] Crear tipos de datos para liquidaciones (`SettlementStatus`, `ProfessionalSettlementItem`, `PagedProfessionalSettlementsResponse`) y errores `SettlementApiError` en `src/types/settlement.ts` (NUEVO)
- [x] T005 [US6] Extender `ServiceRequestStatus` incorporando `'CLOSED'` y añadir `readonly paymentId?: number | null;` a la interfaz `ServiceRequest` en `src/types/solicitud.ts`
- [x] T006 [P] [US6] Extender `ProfessionalServiceRequestStatus` incorporando `'CLOSED'` en `src/types/professionalSolicitud.ts`
- [x] T007 [US6] Actualizar `NON_EDITABLE_STATUSES` y `NON_CANCELABLE_STATUSES` agregando `'CLOSED'` en `src/utils/solicitudStatus.ts`
- [x] T008 [US6] Actualizar `nonEditableReason()` y `nonCancelableReason()` con los mensajes específicos para `'CLOSED'` en `src/utils/solicitudStatus.ts`
- [x] T009 [US6] Mapear `STATUS_LABELS.CLOSED = 'Cerrado'` y `STATUS_BADGE_STYLES.CLOSED = 'bg-slate-200 text-slate-700'` en `src/utils/solicitudStatus.ts`
- [x] T010 [US6] Adaptar renderizado de cabecera para solicitudes cerradas en `src/components/solicitudes/SolicitudSummaryHeader.tsx`
- [x] T011 [US6] Validar bloqueo de edición ante solicitudes `CLOSED` con `isEditableStatus` en `src/pages/EditSolicitudPage.tsx`
- [x] T012 [US6] Validar bloqueo de edición y cancelación ante solicitudes `CLOSED` en `src/pages/MisSolicitudesPage.tsx`

### Verificación e Informe de Fase 1
- [ ] T013 **VERIFICACIÓN FASE 1**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: 0 errores de tipos, 0 warnings de lint, suite 100% en verde y solicitudes `CLOSED` bloquean edición/cancelación mostrando badge "Cerrado".
- [ ] T014 **Informe Fase 1**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 2: Servicios API y Mocks

**Goal**: Implementar la comunicación de red desacoplada para pagos, cuentas bancarias y liquidaciones, conmutables mediante `VITE_ENABLE_MOCK_API` y soporte del campo `paymentId` en el detalle de la solicitud del cliente.

### Pruebas para Fase 2
- [x] T015 [P] Crear pruebas unitarias para `paymentService` cubriendo `acceptAndPay` (200, 400, 402 fondos/emisor, 404, 409 en progreso/expirado/compensado/conflicto, 500 persistencia, red), `listClientPayments`, `getClientPaymentDetail` y `downloadReceiptPdf` (blob + Content-Disposition + parseo de error blob a JSON) en `src/services/paymentService.test.ts` (NUEVO)
- [x] T016 [P] Crear pruebas unitarias para `paymentMockService` verificando respuestas simuladas (`APRO`, `FUND`, `OTHE`, `WALLET`, paginación y blob sintético) en `src/services/paymentService.mock.test.ts` (NUEVO)
- [x] T017 [P] Crear pruebas unitarias para `bankAccountService` cubriendo `getBankAccount` (200, 204 No Content, 403 sin perfil) y `updateBankAccount` (200 con `transferredPendingCount`, 400 por campo) en `src/services/bankAccountService.test.ts` (NUEVO)
- [x] T018 [P] Crear pruebas unitarias para `bankAccountMockService` verificando cuenta cargada, 204 y actualización con transferencias pendientes en `src/services/bankAccountService.mock.test.ts` (NUEVO)
- [x] T019 [P] Crear pruebas unitarias para `settlementService` cubriendo `listSettlements` (200 paginado con `TRANSFERRED` y `PENDING_TRANSFER`, vacío, 403) en `src/services/settlementService.test.ts` (NUEVO)
- [x] T020 [P] Crear pruebas unitarias para `settlementMockService` verificando liquidaciones simuladas en `src/services/settlementService.mock.test.ts` (NUEVO)
- [x] T021 [US6] Crear prueba unitaria para `solicitudService.getMy(id)` verificando recepción y mapeo de `paymentId` (`number | null`) en `src/services/solicitudService.test.ts`

### Implementación para Fase 2
- [x] T022 Crear servicio real de pagos `paymentRealService` y conmutación con `VITE_ENABLE_MOCK_API` en `src/services/paymentService.ts` (NUEVO)
- [x] T023 [P] Crear servicio mock de pagos `paymentMockService` en memoria en `src/services/paymentService.mock.ts` (NUEVO)
- [x] T024 Crear servicio real de cuentas bancarias `bankAccountRealService` y conmutación en `src/services/bankAccountService.ts` (NUEVO)
- [x] T025 [P] Crear servicio mock de cuentas bancarias `bankAccountMockService` en memoria en `src/services/bankAccountService.mock.ts` (NUEVO)
- [x] T026 Crear servicio real de liquidaciones `settlementRealService` y conmutación en `src/services/settlementService.ts` (NUEVO)
- [x] T027 [P] Crear servicio mock de liquidaciones `settlementMockService` en memoria en `src/services/settlementService.mock.ts` (NUEVO)
- [x] T028 [US6] Actualizar `solicitudService.getMy()` en `src/services/solicitudService.ts` y su mock en `src/services/solicitudService.mock.ts` para exponer `paymentId` en el detalle de la solicitud del cliente

### Verificación e Informe de Fase 2
- [ ] T029 **VERIFICACIÓN FASE 2**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: todos los servicios y mocks conmutan correctamente según `VITE_ENABLE_MOCK_API`, cubren todos los códigos de error del contrato y tests pasan en verde.
- [ ] T030 **Informe Fase 2**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 3: Utilidades Puras de Formato y Validación

**Goal**: Implementar funciones utilitarias puras y testeables para el formateo de moneda argentina (`es-AR`), fechas y cálculo de ventana de 48 hs, y validación estricta de cuenta bancaria y CUIT (algoritmo módulo 11 de AFIP).

### Pruebas para Fase 3
- [x] T031 [P] Crear pruebas unitarias para `paymentFormat` cubriendo `formatCurrency` (`$ 15.000,00` con 2 decimales), `formatDateTime` (`dd/MM/yyyy HH:mm` en `America/Argentina/Buenos_Aires`) y `formatRemainingReleaseTime` (horas, minutos, expiración) en `src/utils/paymentFormat.test.ts` (NUEVO)
- [x] T032 [P] Crear pruebas unitarias para `bankAccountValidation` cubriendo `validateCuit` (módulo 11 válido/inválido, formatos con y sin guiones), `maskCuit` (`20-******45-3`) y `validateBankAccount` (CBU 22 dígitos, Alias 6-20 alfanumérico/punto/guion, titular 2-150 chars) en `src/utils/bankAccountValidation.test.ts` (NUEVO)

### Implementación para Fase 3
- [x] T033 [P] Implementar utilidades de formato `formatCurrency`, `formatDateTime` y `formatRemainingReleaseTime` en `src/utils/paymentFormat.ts` (NUEVO)
- [x] T034 [P] Implementar utilidades de validación `validateCuit`, `maskCuit`, `sanitizeCuit`, `validateCbu`, `validateAlias` y `validateBankAccount` en `src/utils/bankAccountValidation.ts` (NUEVO)

### Verificación e Informe de Fase 3
- [ ] T035 **VERIFICACIÓN FASE 3**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: 100% de pruebas de formateo y validación de CUIT módulo 11 en verde sin dependencias externas.
- [ ] T036 **Informe Fase 3**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 4: Flujo de Contratación y Pago Atómico (AcceptAndPayDialog + useAcceptAndPay) 🎯 MVP

**Goal**: Implementar el checkout del cliente desde la comparación de cotizaciones con diálogo modal interactivo, pasarela simulada, gestión rigurosa de idempotencia UUID v4, anti-doble-envío y banner superior post-pago.

### Pruebas para Fase 4
- [x] T037 [P] [US1] Crear pruebas unitarias para el hook `useAcceptAndPay` (estados `idle`/`paying`/`success`/`error`, anti-doble-envío, reutilización de clave ante error de red y 409 `PAYMENT_IN_PROGRESS`, renovación ante 402/expirado/500/cambio de medio) en `src/hooks/useAcceptAndPay.test.ts` (NUEVO)
- [x] T038 [P] [US1] Crear pruebas unitarias para `AcceptAndPayDialog` (resumen inmutable, aviso de entorno de pruebas, selector de medios `APRO`/`FUND`/`OTHE`/`WALLET`, botón cargando, mensajes de error específicos, foco, Escape y tokens verde cliente `brand-green` sin azul) en `src/components/solicitudes/AcceptAndPayDialog.test.tsx` (NUEVO)
- [x] T039 [US1] Reescribir pruebas de integración en `src/pages/ClientQuotationsAcceptance.test.tsx` para validar la interacción completa de `ClientQuotationsPage` con `AcceptAndPayDialog` y `useAcceptAndPay` (éxito, rechazos 402, reintentos con misma clave, banner con comprobante `AT-AAAA-NNNNNN` y enlaces a chat y `/mis-pagos/:id`)

### Implementación para Fase 4
- [x] T040 [US1] Definir constantes de rutas `CLIENT_PAYMENTS_PATH = '/mis-pagos'` y `clientPaymentDetailPath = (id: number) => '/mis-pagos/' + id` en `src/constants/routes.ts`
- [x] T041 [US1] Implementar hook `useAcceptAndPay` con máquina de estados, ciclo de vida de `idempotencyKey` UUID v4 y protección anti-doble-envío en `src/hooks/useAcceptAndPay.ts` (NUEVO)
- [x] T042 [US1] Implementar componente modal `AcceptAndPayDialog` con selector de medio simulado, aviso de entorno de pruebas y accesibilidad completa en `src/components/solicitudes/AcceptAndPayDialog.tsx` (NUEVO)
- [x] T043 [US1] Integrar `AcceptAndPayDialog` y `useAcceptAndPay` en `src/pages/ClientQuotationsPage.tsx`, reemplazando el diálogo anterior, mostrando banner superior de éxito con enlaces a chat y `/mis-pagos/:id`, y refrescando la lista de cotizaciones tras confirmación

### Verificación e Informe de Fase 4
- [ ] T044 **VERIFICACIÓN FASE 4**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: flujo atómico de contratación y pago ejecutable; reintentos de red reutilizan la misma clave; rechazos 402 permiten reintentar con clave nueva; cotizaciones restantes se reflejan rechazadas tras refresco.
- [ ] T045 **Informe Fase 4**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 5: Historial de Pagos, Detalle y Descarga de Comprobante

**Goal**: Implementar la sección de historial paginado de pagos del cliente (`/mis-pagos`), la vista de detalle (`/mis-pagos/:id`) con desglose exclusivo de `grossAmount` y línea de tiempo, y la descarga privada de comprobantes PDF con `responseType: 'blob'`.

### Pruebas para Fase 5
- [x] T046 [P] [US2] Crear pruebas unitarias para `useClientPayments` (carga, paginación, error con reintento, estado vacío) en `src/hooks/useClientPayments.test.ts` (NUEVO)
- [x] T047 [P] [US2] Crear pruebas unitarias para `useClientPaymentDetail` (carga por ID, 404 no encontrado) en `src/hooks/useClientPaymentDetail.test.ts` (NUEVO)
- [x] T048 [P] [US2] Crear pruebas unitarias para `useDownloadReceipt` (estado `isDownloading`, llamada al servicio con blob, extracción de nombre de `Content-Disposition`, trigger en DOM y `URL.revokeObjectURL`) en `src/hooks/useDownloadReceipt.test.ts` (NUEVO)
- [x] T049 [P] [US2] Crear pruebas unitarias para `ClientPaymentTimeline` (estados Retenido `bg-brand-green-tint text-brand-green-dark`, Pendiente de liberación `bg-amber-100 text-amber-800`, Acreditado `bg-brand-green text-white`, Reembolsado `bg-slate-200 text-slate-700` (tabla "Estados y Colores por Rol" del spec.md), sin azul de marca ni morado) en `src/components/payments/ClientPaymentTimeline.test.tsx` (NUEVO)
- [x] T050 [P] [US2] Crear pruebas unitarias para `ClientPaymentsPage` (tabla paginada, skeleton de carga, estado vacío, error con reintento, formato `es-AR` y descarga PDF) en `src/pages/ClientPaymentsPage.test.tsx` (NUEVO)
- [x] T051 [P] [US2] Crear pruebas unitarias para `ClientPaymentDetailPage` (exhibición exclusiva de `grossAmount` sin comisiones ni neto, línea de tiempo, banner "En reclamo" si `hasOpenDispute: true`, descarga PDF, 404 no encontrado) en `src/pages/ClientPaymentDetailPage.test.tsx` (NUEVO)

### Implementación para Fase 5
- [x] T052 [P] [US2] Implementar hook `useClientPayments` en `src/hooks/useClientPayments.ts` (NUEVO)
- [x] T053 [P] [US2] Implementar hook `useClientPaymentDetail` en `src/hooks/useClientPaymentDetail.ts` (NUEVO)
- [x] T054 [P] [US2] Implementar hook `useDownloadReceipt` con liberación de memoria `revokeObjectURL` en `src/hooks/useDownloadReceipt.ts` (NUEVO)
- [x] T055 [P] [US2] Implementar componente `ClientPaymentTimeline` con exactamente los tokens de la tabla "Estados y Colores por Rol" del spec.md (Retenido `bg-brand-green-tint text-brand-green-dark`, Pendiente de liberación `bg-amber-100 text-amber-800`, Acreditado `bg-brand-green text-white`, Reembolsado `bg-slate-200 text-slate-700`) en `src/components/payments/ClientPaymentTimeline.tsx` (NUEVO)
- [x] T056 [US2] Implementar página `ClientPaymentsPage` (`/mis-pagos`) con tabla paginada y descarga de PDF en `src/pages/ClientPaymentsPage.tsx` (NUEVO)
- [x] T057 [US2] Implementar página `ClientPaymentDetailPage` (`/mis-pagos/:id`) mostrando solo monto bruto en `src/pages/ClientPaymentDetailPage.tsx` (NUEVO)
- [x] T058 [US2] Registrar rutas `/mis-pagos` y `/mis-pagos/:id` bajo `ProtectedRoute allowedRoles={['CLIENT']}` en `src/App.tsx`

### Verificación e Informe de Fase 5
- [ ] T059 **VERIFICACIÓN FASE 5**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: historial paginado funcional; detalle exhibe solo monto pagado sin filtrar comisiones; descarga de PDF genera archivo binario privado y libera memoria.
- [ ] T060 **Informe Fase 5**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 6: Ventana de 48 hs e Integración en Solicitud

**Goal**: Conectar el detalle de la solicitud del cliente con el pago mediante `paymentId`, mostrando la cuenta regresiva de la ventana de 48 hs en `COMPLETED` y el botón "Iniciar reclamo" deshabilitado con "Próximamente" sin llamadas a API.

### Pruebas para Fase 6
- [x] T061 [P] [US6] Crear pruebas unitarias para `SolicitudConfirmationPanel` verificando cuenta regresiva de 48 hs en `COMPLETED` y `PENDING_RELEASE`, botón "Iniciar reclamo" deshabilitado con "Próximamente" (sin llamadas a API), y omisión de pago cuando `paymentId == null` en `src/components/solicitudes/SolicitudConfirmationPanel.test.tsx` (EXISTENTE: extender sin alterar los tests actuales)
- [x] T062 [US6] Extender `src/pages/ClientSolicitudDetailPage.test.tsx` (EXISTENTE) con pruebas que verifiquen el paso de `paymentId` desde `solicitud` hacia `SolicitudConfirmationPanel`

### Implementación para Fase 6
- [x] T063 [US6] Actualizar `SolicitudConfirmationPanel` para recibir `paymentId?: number | null`, consultar el pago cuando no sea null, exhibir cuenta regresiva de 48 hs en `COMPLETED`, y botón "Iniciar reclamo" deshabilitado con texto "Próximamente" en `src/components/solicitudes/SolicitudConfirmationPanel.tsx`
- [x] T064 [US6] Pasar `solicitud.paymentId` a `SolicitudConfirmationPanel` en `src/pages/ClientSolicitudDetailPage.tsx`

### Verificación e Informe de Fase 6
- [ ] T065 **VERIFICACIÓN FASE 6**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: cuenta regresiva visible cuando el pago está en `PENDING_RELEASE`; botón de reclamo deshabilitado con "Próximamente"; solicitudes sin pago operan sin regresiones.
- [ ] T066 **Informe Fase 6**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 7: Cuenta Bancaria y Liquidaciones del Profesional

**Goal**: Proveer al profesional la vinculación de su CBU/Alias (`/mi-cuenta-bancaria`) con CUIT enmascarado y validación módulo 11, y la consulta de liquidaciones (`/mis-liquidaciones`) con desglose de comisión, aviso de transferencias pendientes y paleta azul de marca.

### Pruebas para Fase 7
- [x] T067 [P] [US3] Crear pruebas unitarias para `useProfessionalBankAccount` (carga 200, 204 sin cuenta, guardado con `transferredPendingCount`, errores por campo `fields`) en `src/hooks/useProfessionalBankAccount.test.ts` (NUEVO)
- [x] T068 [P] [US4] Crear pruebas unitarias para `useProfessionalSettlements` (paginación, cálculo de liquidaciones `PENDING_TRANSFER`) en `src/hooks/useProfessionalSettlements.test.ts` (NUEVO)
- [x] T069 [P] [US3] Crear pruebas unitarias para `BankAccountForm` (selector CBU/Alias, validación client-side de CUIT módulo 11, mapeo de errores de API y CUIT enmascarado `20-******45-3`) en `src/components/bankAccount/BankAccountForm.test.tsx` (NUEVO)
- [x] T070 [P] [US3] Crear pruebas unitarias para `ProfessionalBankAccountPage` (formulario, guardado exitoso con aviso de `transferredPendingCount`, manejo de 403 `PROFESSIONAL_PROFILE_NOT_FOUND`) en `src/pages/ProfessionalBankAccountPage.test.tsx` (NUEVO)
- [x] T070a [P] [US3] Crear pruebas para el enlace "Cuenta bancaria" en `EditProfilePage` (visible para el profesional, navega a `/mi-cuenta-bancaria`, sin tocar el comportamiento existente del formulario) en `src/pages/EditProfilePage.test.tsx` (EXISTENTE: extender sin alterar los tests actuales)
- [x] T071 [P] [US4] Crear pruebas unitarias para `ProfessionalSettlementsPage` (tabla paginada con bruto, comisión y neto, badges `TRANSFERRED` `bg-brand-blue-tint text-brand-blue-dark` y `PENDING_TRANSFER` `bg-amber-100 text-amber-800`, banner de advertencia si hay pendientes con enlace a `/mi-cuenta-bancaria`, enlace "Cuenta bancaria" en la cabecera de la página, colores azul profesional sin verde) en `src/pages/ProfessionalSettlementsPage.test.tsx` (NUEVO)

### Implementación para Fase 7
- [x] T072 [US3] Definir constantes de rutas `PROFESSIONAL_SETTLEMENTS_PATH = '/mis-liquidaciones'` y `PROFESSIONAL_BANK_ACCOUNT_PATH = '/mi-cuenta-bancaria'` en `src/constants/routes.ts`
- [x] T073 [P] [US3] Implementar hook `useProfessionalBankAccount` en `src/hooks/useProfessionalBankAccount.ts` (NUEVO)
- [x] T074 [P] [US4] Implementar hook `useProfessionalSettlements` en `src/hooks/useProfessionalSettlements.ts` (NUEVO)
- [x] T075 [P] [US3] Implementar componente `BankAccountForm` con validación client-side y CUIT enmascarado en `src/components/bankAccount/BankAccountForm.tsx` (NUEVO)
- [x] T076 [US3] Implementar página `ProfessionalBankAccountPage` (`/mi-cuenta-bancaria`) con aviso de transferencias automáticas en `src/pages/ProfessionalBankAccountPage.tsx` (NUEVO)
- [x] T077 [US4] Implementar página `ProfessionalSettlementsPage` (`/mis-liquidaciones`) con desglose de comisión y colores de rol azul en `src/pages/ProfessionalSettlementsPage.tsx` (NUEVO)
- [x] T077a [US3] Agregar el enlace "Cuenta bancaria" (hacia `/mi-cuenta-bancaria`, en color de rol profesional) en `src/pages/EditProfilePage.tsx`, sin modificar la lógica de edición del perfil (decisión 5 del spec.md)
- [x] T078 [US3] Registrar rutas `/mis-liquidaciones` y `/mi-cuenta-bancaria` bajo `ProtectedRoute allowedRoles={['PROFESSIONAL']}` en `src/App.tsx`

### Verificación e Informe de Fase 7
- [ ] T079 **VERIFICACIÓN FASE 7**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: alta y edición de cuenta con validación CUIT módulo 11 y CUIT enmascarado; aviso de liquidaciones transferidas; tabla de liquidaciones con desglose de comisión y neto en azul de marca.
- [ ] T080 **Informe Fase 7**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 8: Notificaciones, Enrutamiento y Navegación

**Goal**: Integrar los nuevos tipos de notificación (`PAYMENT_SETTLED`, `PAYMENT_BANK_ACCOUNT_REQUIRED`), enrutar sus destinos en `notifications.ts`, e incorporar las rutas financieras en el menú de usuario y barra lateral de `DashboardLayout`.

### Pruebas para Fase 8
- [x] T081 [P] [US5] Crear pruebas unitarias para `notificationDestination` verificando navegación a `/mis-liquidaciones` ante `PAYMENT_SETTLED` y a `/mi-cuenta-bancaria` ante `PAYMENT_BANK_ACCOUNT_REQUIRED` en `src/utils/notifications.test.ts` (NUEVO: el archivo no existe)
- [x] T082 [P] [US5] Crear pruebas unitarias para `DashboardLayout` verificando que cliente ve "Mis pagos" (verde) y profesional ve "Mis liquidaciones" y "Mi cuenta bancaria" (azul) en menú y barra lateral en `src/components/layout/DashboardLayout.test.tsx`

### Implementación para Fase 8
- [x] T083 [US5] Incorporar `PAYMENT_SETTLED` y `PAYMENT_BANK_ACCOUNT_REQUIRED` en `NotificationType` en `src/types/notification.ts`
- [x] T084 [US5] Actualizar `notificationDestination()` enrutando a `/mis-liquidaciones` y `/mi-cuenta-bancaria` en `src/utils/notifications.ts`
- [x] T085 Incorporar enlaces condicionales por rol activo en el menú de usuario y riel de iconos de `DashboardLayout.tsx` (`/mis-pagos` en verde para cliente; `/mis-liquidaciones` y `/mi-cuenta-bancaria` en azul para profesional)

### Verificación e Informe de Fase 8
- [ ] T086 **VERIFICACIÓN FASE 8**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: clics en notificaciones navegan a la sección correspondiente; menús y accesos respetan colores y roles activos; cero regresiones.
- [ ] T087 **Informe Fase 8**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 9: Limpieza de la US 9 y Reescritura de Tests

**Goal**: Eliminar de forma controlada el código y tests obsoletos de aceptación simple de cotizaciones sin pago (US 9), garantizando que no queden referencias huérfanas ni código muerto.

- [x] T088 🛑 **DETENERSE y pedir confirmación expresa de Mailen antes de borrar**, listando uno por uno los archivos y bloques a eliminar según plan.md:
  1. `src/hooks/useAcceptQuotation.ts`
  2. `src/components/solicitudes/AcceptQuotationDialog.tsx`
  3. `accept()` y `mapAcceptError` en `src/services/quotationService.ts`
  4. `accept()` en `src/services/quotationService.mock.ts`
  5. `AcceptQuotationResponse` e `isAcceptQuotationResponse` en `src/types/quotation.ts`
  6. Los 6 tests de `accept` en `src/services/quotationService.test.ts`
- [x] T089 Reubicar y subir el bloque `describe('getRecentClientQuotations')` (líneas 514 a 613) a nivel superior en `src/services/quotationService.test.ts` (desanidándolo del describe de `accept`), y verificar que sus pruebas se ejecutan y pasan antes de cualquier borrado
- [x] T090 Eliminar el bloque de 6 tests de `accept()` en `src/services/quotationService.test.ts`
- [x] T091 Eliminar el método `accept()` y la función `mapAcceptError` en `src/services/quotationService.ts`
- [x] T092 Eliminar el método `accept()` en `src/services/quotationService.mock.ts`
- [x] T093 Eliminar `AcceptQuotationResponse` e `isAcceptQuotationResponse` en `src/types/quotation.ts`
- [x] T094 Eliminar físicamente el archivo `src/hooks/useAcceptQuotation.ts`
- [x] T095 Eliminar físicamente el archivo `src/components/solicitudes/AcceptQuotationDialog.tsx`

### Verificación e Informe de Fase 9
- [ ] T096 **VERIFICACIÓN FASE 9**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: suite completa en verde, con total = 1999 − 6 tests de `accept` − los tests de `ClientQuotationsAcceptance.test.tsx` reemplazados + los nuevos, comprobado con la salida literal de `npm test -- --run` (no se acepta un número afirmado sin esa salida); `getRecentClientQuotations` conserva exactamente sus tests; `grep -rn "useAcceptQuotation\|AcceptQuotationDialog\|AcceptQuotationResponse\|isAcceptQuotationResponse\|mapAcceptError" src` no devuelve resultados. Los cambios quedan sin commitear hasta que Mailen los apruebe.
- [ ] T097 **Informe Fase 9**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 10: Rediseño del checkout (página completa)

**Goal**: Reemplazar el diálogo modal `AcceptAndPayDialog` por una página de pago completa de dos columnas (`ClientCheckoutPage`), con tarjeta visual, formulario validado, chips `APRO`/`OTHE`/`FUND` y pantalla propia de billetera virtual (el saldo y la recarga se incorporan en Phase 11). Fuente de verdad: `DISENO-CHECKOUT-ALTOQUE.md` y `DISENO-BILLETERA-ALTOQUE.md`.

**Reglas de seguridad (no negociables)**: al backend solo viajan `paymentMethodCode` e `idempotencyKey`; el número, el titular, el vencimiento y el CVV nunca se envían, guardan (ni `localStorage` ni `sessionStorage`), registran en logs ni van en la URL. En los tests, solo valores obviamente falsos.

### Pruebas para Fase 10 (TDD: se escriben primero y se muestra el primer fallo)
- [x] T100 [P] [US1] Crear pruebas unitarias para `cardValidation` (cada mensaje: "Requerido", "16 dígitos", "Formato MM/AA", "Mes inválido", "Tarjeta vencida", "Nombre muy corto", "3 dígitos"; formateo del número de a 4 dígitos y del vencimiento) en `src/utils/cardValidation.test.ts` (NUEVO)
- [x] T101 [P] [US1] Crear pruebas unitarias para `CardVisual` (marcador `•••• •••• •••• ••••` atenuado cuando está vacío, número agrupado, titular y vencimiento, gradiente verde sin azul) en `src/components/payments/CardVisual.test.tsx` (NUEVO)
- [x] T102 [P] [US1] Crear pruebas unitarias para `CardPaymentForm` (la tarjeta visual refleja lo escrito, cada validación al salir del campo y al intentar pagar, `APRO` elegido por defecto, cada chip emite su código, `FUND`/`OTHE`, `aria-describedby`, `autoComplete="off"`, no se envía con errores y solo se emite el `paymentMethodCode`) en `src/components/payments/CardPaymentForm.test.tsx` (NUEVO)
- [x] T103 [P] [US1] Crear pruebas unitarias para la implementación inicial de `WalletCheckout` (nombre del cliente, "Cuenta de prueba", resumen, "Pagar con billetera virtual", enlace "← Volver a los medios de pago", leyenda de simulación; sin integración de saldo en esa fase) en `src/components/payments/WalletCheckout.test.tsx` (NUEVO)
- [x] T104 [P] [US1] Crear pruebas unitarias para `PaymentErrorModal` (título y mensaje, foco inicial y atrapado, Escape, acción "Volver y actualizar" ante `QUOTATION_CONFLICT`) en `src/components/payments/PaymentErrorModal.test.tsx` (NUEVO)
- [x] T105 [US1] Crear pruebas de integración para `ClientCheckoutPage` (resumen con el monto del servidor y leyenda de retención, aviso de entorno de pruebas, dos medios, cada chip envía su código y `FUND`/`OTHE` muestran el error correcto, billetera envía `WALLET`, spy sobre `paymentService.acceptAndPay` sin datos de tarjeta, sin `localStorage` ni `sessionStorage`, reintento con la misma clave y con clave nueva, anti-doble-envío, `QUOTATION_CONFLICT`, cotización no disponible, "← Volver", navegación al aprobarse y sin clases azules) en `src/pages/ClientCheckoutPage.test.tsx` (NUEVO)
- [x] T106 [US1] Reescribir `src/pages/ClientQuotationsAcceptance.test.tsx`: "Contratar" navega a la página de pago (ya no abre diálogo) y el banner de éxito con comprobante, chat y detalle aparece al volver con el pago aprobado
- [x] T107 [US1] Extender `src/App.test.tsx` con la ruta de pago: accesible para `CLIENT` y no para `PROFESSIONAL`
- [x] T108 **PRIMER FALLO**: Ejecutar los tests nuevos antes de implementar y mostrar a Mailen el primer fallo (salida literal)

### Implementación para Fase 10
- [x] T109 [P] [US1] Portar `strategies/cardValidation.ts` de turnos a `src/utils/cardValidation.ts` (con los formateadores del número y del vencimiento) (NUEVO)
- [x] T110 [US1] Definir `clientCheckoutPath(requestId, quotationId)` en `src/constants/routes.ts`
- [x] T111 [P] [US1] Implementar `CardVisual` en `src/components/payments/CardVisual.tsx` (NUEVO)
- [x] T112 [US1] Implementar `CardPaymentForm` en `src/components/payments/CardPaymentForm.tsx` (NUEVO)
- [x] T113 [P] [US1] Implementar `WalletCheckout` en `src/components/payments/WalletCheckout.tsx` (NUEVO)
- [x] T114 [P] [US1] Implementar `CheckoutSummary` en `src/components/payments/CheckoutSummary.tsx` (NUEVO) y `PaymentErrorModal` en `src/components/payments/PaymentErrorModal.tsx` (NUEVO)
- [x] T115 [US1] Implementar `ClientCheckoutPage` en `src/pages/ClientCheckoutPage.tsx` (NUEVO): dos columnas, `DashboardLayout`, `useAcceptAndPay` alojado en la página y paso interno de billetera
- [x] T116 [US1] Registrar la ruta `/solicitudes/:id/presupuestos/:quotationId/pago` bajo `ProtectedRoute allowedRoles={['CLIENT']}` en `src/App.tsx`
- [x] T117 [US1] Cambiar `ClientQuotationsPage` para que "Contratar" navegue a la página de pago y para que el banner de éxito se inicialice desde el estado de navegación

### Cierre de Fase 10
- [x] T118 🛑 **DETENERSE y pedir confirmación expresa de Mailen antes de borrar** `src/components/solicitudes/AcceptAndPayDialog.tsx` y `src/components/solicitudes/AcceptAndPayDialog.test.tsx` (quedan sin uso). Verificar antes con `grep -rn "AcceptAndPayDialog" src` y, tras borrar, que no queden referencias. La confirmación se pide junto con la compuerta de commit.
- [x] T119 **VERIFICACIÓN FASE 10**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: sin errores nuevos frente a la línea base (237 archivos, 2335 tests); el recuento final se comprueba con la salida literal de `npm test -- --run`.
- [ ] T120 **Informe Fase 10**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 11: Billetera virtual con saldo y recarga

Fuente de verdad: sección 4 de `DISENO-BILLETERA-ALTOQUE.md`. El backend provee `GET /api/v1/clients/me/wallet` y `POST /api/v1/clients/me/wallet/topups`; el saldo lo resuelve el servidor por el JWT.

### Pruebas para Phase 11 (TDD: escribir primero y mostrar el primer fallo)

- [x] T121 [P] Crear tests de `walletService` para GET y POST, validación de respuesta, cuerpo de recarga solo con `amount`, y mapeo de errores/401.
- [x] T122 [P] Crear tests de `useWallet`: carga inicial, loading, error con reintento, 401 invoca `logout`, no actualiza estado al desmontar, usa el saldo devuelto por POST y evita recargas simultáneas/doble clic.
- [x] T123 [P] Reescribir tests de `WalletCheckout`: saldo verde/rojo, email o fallback, botones rápidos, monto libre (positivo, máximo dos decimales y máximo por recarga), estados de carga/error, modal, saldo insuficiente, resumen y botón de pago deshabilitado cuando corresponda.
- [x] T124 Crear tests de `ClientCheckoutPage`: carga del saldo y reintento, recarga con saldo actualizado desde servidor, pago deshabilitado durante carga/sin fondos, `WALLET` y solo `paymentMethodCode`/`idempotencyKey` hacia el endpoint, 402 si el saldo cambia, y sin clases azules.
- [x] T125 Ejecutar los tests nuevos antes de implementar y registrar literalmente el primer fallo TDD. El test inicial de `WalletCheckout` falló en 8 de 11 casos: no mostraba el correo ni el saldo, carecía de estado de carga/reintento y recargas, no validaba montos ni bloqueaba el pago sin fondos.

### Implementación de Phase 11

- [x] T126 Crear `walletService` con `getWallet` y `topUp`; las llamadas usan el `apiClient` autenticado y no aceptan email/userId como parámetro.
- [x] T127 Implementar `useWallet` con protección de desmontaje, cierre de sesión ante 401, reintento y anti doble envío; el balance visible siempre viene del backend.
- [x] T128 Actualizar `WalletCheckout` con saldo disponible, recargas rápidas `5000`/`10000`/`20000`, monto libre, validación, alertas y estados requeridos.
- [x] T129 Integrar `useWallet` en `ClientCheckoutPage`; pago solo habilitado con saldo cargado suficiente. Actualizar el saldo únicamente con la respuesta del servidor.
- [x] T130 Verificar que la petición de pago solo envíe `paymentMethodCode` e `idempotencyKey`, que no se envíen datos de tarjeta y que no haya balances de ejemplo hardcodeados.

### Cierre de Phase 11

- [x] T131 Ejecutar `npm run typecheck`, `npm run test`, `npm run lint` y `npm run build`; comparar con línea base real y reportar salida literal de test.
- [x] T132 Informe de fase con `git status`, `git diff --stat`, primer fallo TDD y resultados reales de las cuatro verificaciones.

---

## Dependencies & Execution Order

### Phase Dependencies
- **Fase 1 (Tipos & CLOSED)**: Sin dependencias previas. Base de tipos y modelo de estados.
- **Fase 2 (Servicios API & Mocks)**: Depende de Fase 1 (tipos de pago, cuenta, liquidación).
- **Fase 3 (Utilidades Formato & Validación)**: Depende de Fase 1 (tipos bancarios).
- **Fase 4 (Pago Atómico - US1)**: Depende de Fases 1, 2 y 3.
- **Fase 5 (Historial & Comprobante - US2)**: Depende de Fases 1, 2 y 3. Se ejecuta después de la Fase 4 (las fases son secuenciales y cada una se commitea por separado). Entre la Fase 4 y la 5 el enlace del banner a `/mis-pagos/:id` aún no resuelve (cae en la página de no encontrado) hasta que la Fase 5 registra la ruta.
- **Fase 6 (Ventana 48 hs - US6)**: Depende de Fases 1, 2 y 5 (detalle de pago).
- **Fase 7 (Cuenta & Liquidaciones - US3/US4)**: Depende de Fases 1, 2 y 3.
- **Fase 8 (Notificaciones & Rutas - US5)**: Depende de Fases 5 y 7 (requiere rutas registradas).
- **Fase 9 (Limpieza US 9)**: Requiere Fase 4 completada y confirmación expresa de Mailen en T088.
- **Fase 10 (Rediseño del checkout)**: Depende de la Fase 4 (`useAcceptAndPay`) y de la Fase 9. TDD estricto; el borrado de `AcceptAndPayDialog` (T118) requiere confirmación expresa de Mailen.

### Parallel Opportunities per Phase
- En Fase 1: T002, T003, T004 y T006 pueden desarrollarse en paralelo.
- En Fase 2: T015, T016, T017, T018, T019 y T020 pueden desarrollarse en paralelo.
- En Fase 3: T031 y T032 pueden desarrollarse en paralelo; T033 y T034 también.
- En Fase 5: T046, T047, T048, T049 y T050 pueden desarrollarse en paralelo.
- En Fase 7: T067, T068, T069 y T070 pueden desarrollarse en paralelo.

---

## Cierre de la US 13

### Verificación Final Global
Al completar todas las fases, ejecutar la suite completa de comandos para validar la entrega:
```bash
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

### Dependencias del Backend
- **Campo `paymentId` en el detalle de la solicitud**: Ya implementado en el backend en el commit `17cc370`.
- **Sincronización de Merge**: El merge de las ramas `feature/us-13-pago-retencion-fondos` de backend y frontend debe realizarse de forma conjunta el mismo día, dado que el backend rechaza el endpoint histórico `/accept` con HTTP 409 y exige `accept-and-pay`.

### Validación Manual con Docker Compose
1. Levantar el stack completo según [quickstart.md](./quickstart.md):
   ```bash
   docker compose up --build
   ```
2. Ejecutar los 5 escenarios guiados de [quickstart.md](./quickstart.md):
   - Escenario 1: Contratación y pago atómico en la página de pago con pasarela simulada (chips `APRO`, `OTHE` y `FUND` y billetera virtual).
   - Escenario 2: Historial de pagos y descarga privada de comprobante PDF.
   - Escenario 3: Ventana de 48 hs en `COMPLETED` y botón de reclamo deshabilitado con "Próximamente".
   - Escenario 4: Vinculación de CBU/Alias y validación CUIT módulo 11.
   - Escenario 5: Consulta de liquidaciones del profesional con desglose de comisión.

---

## Correcciones de revisión (2026-11-10)

Revisión del trabajo hecho con Codex sobre la billetera y los cambios de costo de visita y onboarding. Cada punto tiene su test.

- [x] R001 Validar importes por texto y no con `Math.round(v * 100) === v * 100` (rechazaba importes válidos como `100,10` por aritmética flotante): `src/utils/moneyAmount.ts`, usado por `walletService.topUp`, `WalletCheckout`, `OnboardingWizard` y `ProfessionalProfileEditForm`.
- [x] R002 Quitar los límites de recarga escritos a mano (mínimo 100 y máximo 50.000.000): el frontend valida solo la forma (positivo, hasta 2 decimales) y los límites los valida el backend, que los lee de `application.yml`; su error se muestra en el modal.
- [x] R003 Mostrar "Cargando..." solo en el botón de recarga rápida presionado.
- [x] R004 Saldo en rojo cuando no alcanza, aviso "No te alcanza el saldo para pagar {monto}. Podés recargar o elegir otro medio de pago.", "Modo activo: Saldo de billetera" en el panel lateral y "{profesional} › Billetera virtual" en el encabezado.
- [x] R005 Reescribir `walletService`, `useWallet` y `WalletCheckout` con formato legible.
- [x] R006 Actualizar los tests del onboarding para el paso 6 de cuenta bancaria (y agregar el caso sin cuenta vinculada) y los del formulario de perfil para el costo de visita obligatorio.
- [x] R007 Test "no usa azul" de `ClientPaymentDetailPage`: ya no existe la línea de tiempo, se verifica su ausencia.
- Decisión: el desglose de la billetera usa "Costo de visita" (importe que se cobra al contratar) y la cotización particular se muestra por separado.

## Corrección: CUIT que no corresponde al DNI (2026-11-10)

- [x] D001 Códigos `CUIT_DNI_MISMATCH` y `PROFESSIONAL_DNI_REQUIRED` en `types/bankAccount.ts`. El backend es quien valida (el DNI no se expone al frontend): el mensaje "El CUIT ingresado no corresponde al DNI del titular de la cuenta" se muestra bajo el campo CUIT.
- [x] D002 Tests: mapeo de ambos códigos en `bankAccountService`, error bajo el campo CUIT en `ProfessionalBankAccountPage` y en el paso 6 del onboarding, y 409 sin DNI.

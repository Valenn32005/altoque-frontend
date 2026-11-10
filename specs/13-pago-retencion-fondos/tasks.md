---
description: "Task list for US 13 - Pago y retención de fondos"
---

# Tasks: US 13 — Pago y Retención de Fondos

**Input**: Documentos de diseño desde `/specs/13-pago-retencion-fondos/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `contracts/`).  
**Prerequisites**: `plan.md`, `spec.md`, `contracts/`, backend commit `17cc370` (`paymentId`).  
**Baseline**: 205 archivos de test, 1999 pruebas en verde. `typecheck`, `lint` y `build` correctos.  
**Organization**: 9 fases estrictamente secuenciales con enfoque TDD (pruebas antes de implementación en cada fase), verificación intermedia con suite en verde al cerrar cada fase y tarea de informe con datos reales.

---

## Phase 1: Tipos de Dominio y Estado CLOSED

**Goal**: Definir los contratos de datos e interfaces TypeScript en `src/types/` y registrar el estado `CLOSED` en todo el sistema de estados, reglas de edición/cancelación y vistas del frontend.

### Pruebas para Fase 1
- [ ] T001 [P] [US6] Crear pruebas unitarias para `solicitudStatus` cubriendo el estado `CLOSED` (no editable, no cancelable, razones de bloqueo, etiquetas y estilos) en `src/utils/solicitudStatus.test.ts` (NUEVO)

### Implementación para Fase 1
- [ ] T002 [P] Crear tipos de datos para pagos (`PaymentStatus`, `PaymentMethodCode`, `AcceptAndPayRequest`, `AcceptAndPayResponse`, `ClientPaymentSummary`, `ClientPaymentDetail`, `PagedClientPaymentsResponse`) y clase de error `PaymentApiError` en `src/types/payment.ts` (NUEVO)
- [ ] T003 [P] Crear tipos de datos para cuentas bancarias (`BankAccountType`, `ProfessionalBankAccount`, `SaveBankAccountRequest`, `SaveBankAccountResponse`) y errores `BankAccountApiError` en `src/types/bankAccount.ts` (NUEVO)
- [ ] T004 [P] Crear tipos de datos para liquidaciones (`SettlementStatus`, `ProfessionalSettlementItem`, `PagedProfessionalSettlementsResponse`) y errores `SettlementApiError` en `src/types/settlement.ts` (NUEVO)
- [ ] T005 [US6] Extender `ServiceRequestStatus` incorporando `'CLOSED'` y añadir `readonly paymentId?: number | null;` a la interfaz `ServiceRequest` en `src/types/solicitud.ts`
- [ ] T006 [P] [US6] Extender `ProfessionalServiceRequestStatus` incorporando `'CLOSED'` en `src/types/professionalSolicitud.ts`
- [ ] T007 [US6] Actualizar `NON_EDITABLE_STATUSES` y `NON_CANCELABLE_STATUSES` agregando `'CLOSED'` en `src/utils/solicitudStatus.ts`
- [ ] T008 [US6] Actualizar `nonEditableReason()` y `nonCancelableReason()` con los mensajes específicos para `'CLOSED'` en `src/utils/solicitudStatus.ts`
- [ ] T009 [US6] Mapear `STATUS_LABELS.CLOSED = 'Cerrado'` y `STATUS_BADGE_STYLES.CLOSED = 'bg-slate-200 text-slate-700'` en `src/utils/solicitudStatus.ts`
- [ ] T010 [US6] Adaptar renderizado de cabecera para solicitudes cerradas en `src/components/solicitudes/SolicitudSummaryHeader.tsx`
- [ ] T011 [US6] Validar bloqueo de edición ante solicitudes `CLOSED` con `isEditableStatus` en `src/pages/EditSolicitudPage.tsx`
- [ ] T012 [US6] Validar bloqueo de edición y cancelación ante solicitudes `CLOSED` en `src/pages/MisSolicitudesPage.tsx`

### Verificación e Informe de Fase 1
- [ ] T013 **VERIFICACIÓN FASE 1**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: 0 errores de tipos, 0 warnings de lint, suite 100% en verde y solicitudes `CLOSED` bloquean edición/cancelación mostrando badge "Cerrado".
- [ ] T014 **Informe Fase 1**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 2: Servicios API y Mocks

**Goal**: Implementar la comunicación de red desacoplada para pagos, cuentas bancarias y liquidaciones, conmutables mediante `VITE_ENABLE_MOCK_API` y soporte del campo `paymentId` en el detalle de la solicitud del cliente.

### Pruebas para Fase 2
- [ ] T015 [P] Crear pruebas unitarias para `paymentService` cubriendo `acceptAndPay` (200, 400, 402 fondos/emisor, 404, 409 en progreso/expirado/compensado/conflicto, 500 persistencia, red), `listClientPayments`, `getClientPaymentDetail` y `downloadReceiptPdf` (blob + Content-Disposition + parseo de error blob a JSON) en `src/services/paymentService.test.ts` (NUEVO)
- [ ] T016 [P] Crear pruebas unitarias para `paymentMockService` verificando respuestas simuladas (`APRO`, `FUND`, `OTHE`, `WALLET`, paginación y blob sintético) en `src/services/paymentService.mock.test.ts` (NUEVO)
- [ ] T017 [P] Crear pruebas unitarias para `bankAccountService` cubriendo `getBankAccount` (200, 204 No Content, 403 sin perfil) y `updateBankAccount` (200 con `transferredPendingCount`, 400 por campo) en `src/services/bankAccountService.test.ts` (NUEVO)
- [ ] T018 [P] Crear pruebas unitarias para `bankAccountMockService` verificando cuenta cargada, 204 y actualización con transferencias pendientes en `src/services/bankAccountService.mock.test.ts` (NUEVO)
- [ ] T019 [P] Crear pruebas unitarias para `settlementService` cubriendo `listSettlements` (200 paginado con `TRANSFERRED` y `PENDING_TRANSFER`, vacío, 403) en `src/services/settlementService.test.ts` (NUEVO)
- [ ] T020 [P] Crear pruebas unitarias para `settlementMockService` verificando liquidaciones simuladas en `src/services/settlementService.mock.test.ts` (NUEVO)
- [ ] T021 [US6] Crear prueba unitaria para `solicitudService.getMy(id)` verificando recepción y mapeo de `paymentId` (`number | null`) en `src/services/solicitudService.test.ts`

### Implementación para Fase 2
- [ ] T022 Crear servicio real de pagos `paymentRealService` y conmutación con `VITE_ENABLE_MOCK_API` en `src/services/paymentService.ts` (NUEVO)
- [ ] T023 [P] Crear servicio mock de pagos `paymentMockService` en memoria en `src/services/paymentService.mock.ts` (NUEVO)
- [ ] T024 Crear servicio real de cuentas bancarias `bankAccountRealService` y conmutación en `src/services/bankAccountService.ts` (NUEVO)
- [ ] T025 [P] Crear servicio mock de cuentas bancarias `bankAccountMockService` en memoria en `src/services/bankAccountService.mock.ts` (NUEVO)
- [ ] T026 Crear servicio real de liquidaciones `settlementRealService` y conmutación en `src/services/settlementService.ts` (NUEVO)
- [ ] T027 [P] Crear servicio mock de liquidaciones `settlementMockService` en memoria en `src/services/settlementService.mock.ts` (NUEVO)
- [ ] T028 [US6] Actualizar `solicitudService.getMy()` en `src/services/solicitudService.ts` y su mock en `src/services/solicitudService.mock.ts` para exponer `paymentId` en el detalle de la solicitud del cliente

### Verificación e Informe de Fase 2
- [ ] T029 **VERIFICACIÓN FASE 2**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: todos los servicios y mocks conmutan correctamente según `VITE_ENABLE_MOCK_API`, cubren todos los códigos de error del contrato y tests pasan en verde.
- [ ] T030 **Informe Fase 2**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 3: Utilidades Puras de Formato y Validación

**Goal**: Implementar funciones utilitarias puras y testeables para el formateo de moneda argentina (`es-AR`), fechas y cálculo de ventana de 48 hs, y validación estricta de cuenta bancaria y CUIT (algoritmo módulo 11 de AFIP).

### Pruebas para Fase 3
- [ ] T031 [P] Crear pruebas unitarias para `paymentFormat` cubriendo `formatCurrency` (`$ 15.000,00` con 2 decimales), `formatDateTime` (`dd/MM/yyyy HH:mm` en `America/Argentina/Buenos_Aires`) y `formatRemainingReleaseTime` (horas, minutos, expiración) en `src/utils/paymentFormat.test.ts` (NUEVO)
- [ ] T032 [P] Crear pruebas unitarias para `bankAccountValidation` cubriendo `validateCuit` (módulo 11 válido/inválido, formatos con y sin guiones), `maskCuit` (`20-******45-3`) y `validateBankAccount` (CBU 22 dígitos, Alias 6-20 alfanumérico/punto/guion, titular 2-150 chars) en `src/utils/bankAccountValidation.test.ts` (NUEVO)

### Implementación para Fase 3
- [ ] T033 [P] Implementar utilidades de formato `formatCurrency`, `formatDateTime` y `formatRemainingReleaseTime` en `src/utils/paymentFormat.ts` (NUEVO)
- [ ] T034 [P] Implementar utilidades de validación `validateCuit`, `maskCuit`, `sanitizeCuit`, `validateCbu`, `validateAlias` y `validateBankAccount` en `src/utils/bankAccountValidation.ts` (NUEVO)

### Verificación e Informe de Fase 3
- [ ] T035 **VERIFICACIÓN FASE 3**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: 100% de pruebas de formateo y validación de CUIT módulo 11 en verde sin dependencias externas.
- [ ] T036 **Informe Fase 3**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 4: Flujo de Contratación y Pago Atómico (AcceptAndPayDialog + useAcceptAndPay) 🎯 MVP

**Goal**: Implementar el checkout del cliente desde la comparación de cotizaciones con diálogo modal interactivo, pasarela simulada, gestión rigurosa de idempotencia UUID v4, anti-doble-envío y banner superior post-pago.

### Pruebas para Fase 4
- [ ] T037 [P] [US1] Crear pruebas unitarias para el hook `useAcceptAndPay` (estados `idle`/`paying`/`success`/`error`, anti-doble-envío, reutilización de clave ante error de red y 409 `PAYMENT_IN_PROGRESS`, renovación ante 402/expirado/500/cambio de medio) en `src/hooks/useAcceptAndPay.test.ts` (NUEVO)
- [ ] T038 [P] [US1] Crear pruebas unitarias para `AcceptAndPayDialog` (resumen inmutable, aviso de entorno de pruebas, selector de medios `APRO`/`FUND`/`OTHE`/`WALLET`, botón cargando, mensajes de error específicos, foco, Escape y tokens verde cliente `brand-green` sin azul) en `src/components/solicitudes/AcceptAndPayDialog.test.tsx` (NUEVO)
- [ ] T039 [US1] Reescribir pruebas de integración en `src/pages/ClientQuotationsAcceptance.test.tsx` para validar la interacción completa de `ClientQuotationsPage` con `AcceptAndPayDialog` y `useAcceptAndPay` (éxito, rechazos 402, reintentos con misma clave, banner con comprobante `AT-AAAA-NNNNNN` y enlaces a chat y `/mis-pagos/:id`)

### Implementación para Fase 4
- [ ] T040 [US1] Definir constantes de rutas `CLIENT_PAYMENTS_PATH = '/mis-pagos'` y `clientPaymentDetailPath = (id: number) => '/mis-pagos/' + id` en `src/constants/routes.ts`
- [ ] T041 [US1] Implementar hook `useAcceptAndPay` con máquina de estados, ciclo de vida de `idempotencyKey` UUID v4 y protección anti-doble-envío en `src/hooks/useAcceptAndPay.ts` (NUEVO)
- [ ] T042 [US1] Implementar componente modal `AcceptAndPayDialog` con selector de medio simulado, aviso de entorno de pruebas y accesibilidad completa en `src/components/solicitudes/AcceptAndPayDialog.tsx` (NUEVO)
- [ ] T043 [US1] Integrar `AcceptAndPayDialog` y `useAcceptAndPay` en `src/pages/ClientQuotationsPage.tsx`, reemplazando el diálogo anterior, mostrando banner superior de éxito con enlaces a chat y `/mis-pagos/:id`, y refrescando la lista de cotizaciones tras confirmación

### Verificación e Informe de Fase 4
- [ ] T044 **VERIFICACIÓN FASE 4**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: flujo atómico de contratación y pago ejecutable; reintentos de red reutilizan la misma clave; rechazos 402 permiten reintentar con clave nueva; cotizaciones restantes se reflejan rechazadas tras refresco.
- [ ] T045 **Informe Fase 4**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 5: Historial de Pagos, Detalle y Descarga de Comprobante

**Goal**: Implementar la sección de historial paginado de pagos del cliente (`/mis-pagos`), la vista de detalle (`/mis-pagos/:id`) con desglose exclusivo de `grossAmount` y línea de tiempo, y la descarga privada de comprobantes PDF con `responseType: 'blob'`.

### Pruebas para Fase 5
- [ ] T046 [P] [US2] Crear pruebas unitarias para `useClientPayments` (carga, paginación, error con reintento, estado vacío) en `src/hooks/useClientPayments.test.ts` (NUEVO)
- [ ] T047 [P] [US2] Crear pruebas unitarias para `useClientPaymentDetail` (carga por ID, 404 no encontrado) en `src/hooks/useClientPaymentDetail.test.ts` (NUEVO)
- [ ] T048 [P] [US2] Crear pruebas unitarias para `useDownloadReceipt` (estado `isDownloading`, llamada al servicio con blob, extracción de nombre de `Content-Disposition`, trigger en DOM y `URL.revokeObjectURL`) en `src/hooks/useDownloadReceipt.test.ts` (NUEVO)
- [ ] T049 [P] [US2] Crear pruebas unitarias para `ClientPaymentTimeline` (estados Retenido `bg-brand-green-tint text-brand-green-dark`, Pendiente de liberación `bg-amber-100 text-amber-800`, Acreditado `bg-brand-green text-white`, Reembolsado `bg-slate-200 text-slate-700` (tabla "Estados y Colores por Rol" del spec.md), sin azul de marca ni morado) en `src/components/payments/ClientPaymentTimeline.test.tsx` (NUEVO)
- [ ] T050 [P] [US2] Crear pruebas unitarias para `ClientPaymentsPage` (tabla paginada, skeleton de carga, estado vacío, error con reintento, formato `es-AR` y descarga PDF) en `src/pages/ClientPaymentsPage.test.tsx` (NUEVO)
- [ ] T051 [P] [US2] Crear pruebas unitarias para `ClientPaymentDetailPage` (exhibición exclusiva de `grossAmount` sin comisiones ni neto, línea de tiempo, banner "En reclamo" si `hasOpenDispute: true`, descarga PDF, 404 no encontrado) en `src/pages/ClientPaymentDetailPage.test.tsx` (NUEVO)

### Implementación para Fase 5
- [ ] T052 [P] [US2] Implementar hook `useClientPayments` en `src/hooks/useClientPayments.ts` (NUEVO)
- [ ] T053 [P] [US2] Implementar hook `useClientPaymentDetail` en `src/hooks/useClientPaymentDetail.ts` (NUEVO)
- [ ] T054 [P] [US2] Implementar hook `useDownloadReceipt` con liberación de memoria `revokeObjectURL` en `src/hooks/useDownloadReceipt.ts` (NUEVO)
- [ ] T055 [P] [US2] Implementar componente `ClientPaymentTimeline` con exactamente los tokens de la tabla "Estados y Colores por Rol" del spec.md (Retenido `bg-brand-green-tint text-brand-green-dark`, Pendiente de liberación `bg-amber-100 text-amber-800`, Acreditado `bg-brand-green text-white`, Reembolsado `bg-slate-200 text-slate-700`) en `src/components/payments/ClientPaymentTimeline.tsx` (NUEVO)
- [ ] T056 [US2] Implementar página `ClientPaymentsPage` (`/mis-pagos`) con tabla paginada y descarga de PDF en `src/pages/ClientPaymentsPage.tsx` (NUEVO)
- [ ] T057 [US2] Implementar página `ClientPaymentDetailPage` (`/mis-pagos/:id`) mostrando solo monto bruto en `src/pages/ClientPaymentDetailPage.tsx` (NUEVO)
- [ ] T058 [US2] Registrar rutas `/mis-pagos` y `/mis-pagos/:id` bajo `ProtectedRoute allowedRoles={['CLIENT']}` en `src/App.tsx`

### Verificación e Informe de Fase 5
- [ ] T059 **VERIFICACIÓN FASE 5**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: historial paginado funcional; detalle exhibe solo monto pagado sin filtrar comisiones; descarga de PDF genera archivo binario privado y libera memoria.
- [ ] T060 **Informe Fase 5**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 6: Ventana de 48 hs e Integración en Solicitud

**Goal**: Conectar el detalle de la solicitud del cliente con el pago mediante `paymentId`, mostrando la cuenta regresiva de la ventana de 48 hs en `COMPLETED` y el botón "Iniciar reclamo" deshabilitado con "Próximamente" sin llamadas a API.

### Pruebas para Fase 6
- [ ] T061 [P] [US6] Crear pruebas unitarias para `SolicitudConfirmationPanel` verificando cuenta regresiva de 48 hs en `COMPLETED` y `PENDING_RELEASE`, botón "Iniciar reclamo" deshabilitado con "Próximamente" (sin llamadas a API), y omisión de pago cuando `paymentId == null` en `src/components/solicitudes/SolicitudConfirmationPanel.test.tsx` (EXISTENTE: extender sin alterar los tests actuales)
- [ ] T062 [US6] Extender `src/pages/ClientSolicitudDetailPage.test.tsx` (EXISTENTE) con pruebas que verifiquen el paso de `paymentId` desde `solicitud` hacia `SolicitudConfirmationPanel`

### Implementación para Fase 6
- [ ] T063 [US6] Actualizar `SolicitudConfirmationPanel` para recibir `paymentId?: number | null`, consultar el pago cuando no sea null, exhibir cuenta regresiva de 48 hs en `COMPLETED`, y botón "Iniciar reclamo" deshabilitado con texto "Próximamente" en `src/components/solicitudes/SolicitudConfirmationPanel.tsx`
- [ ] T064 [US6] Pasar `solicitud.paymentId` a `SolicitudConfirmationPanel` en `src/pages/ClientSolicitudDetailPage.tsx`

### Verificación e Informe de Fase 6
- [ ] T065 **VERIFICACIÓN FASE 6**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: cuenta regresiva visible cuando el pago está en `PENDING_RELEASE`; botón de reclamo deshabilitado con "Próximamente"; solicitudes sin pago operan sin regresiones.
- [ ] T066 **Informe Fase 6**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 7: Cuenta Bancaria y Liquidaciones del Profesional

**Goal**: Proveer al profesional la vinculación de su CBU/Alias (`/mi-cuenta-bancaria`) con CUIT enmascarado y validación módulo 11, y la consulta de liquidaciones (`/mis-liquidaciones`) con desglose de comisión, aviso de transferencias pendientes y paleta azul de marca.

### Pruebas para Fase 7
- [ ] T067 [P] [US3] Crear pruebas unitarias para `useProfessionalBankAccount` (carga 200, 204 sin cuenta, guardado con `transferredPendingCount`, errores por campo `fields`) en `src/hooks/useProfessionalBankAccount.test.ts` (NUEVO)
- [ ] T068 [P] [US4] Crear pruebas unitarias para `useProfessionalSettlements` (paginación, cálculo de liquidaciones `PENDING_TRANSFER`) en `src/hooks/useProfessionalSettlements.test.ts` (NUEVO)
- [ ] T069 [P] [US3] Crear pruebas unitarias para `BankAccountForm` (selector CBU/Alias, validación client-side de CUIT módulo 11, mapeo de errores de API y CUIT enmascarado `20-******45-3`) en `src/components/bankAccount/BankAccountForm.test.tsx` (NUEVO)
- [ ] T070 [P] [US3] Crear pruebas unitarias para `ProfessionalBankAccountPage` (formulario, guardado exitoso con aviso de `transferredPendingCount`, manejo de 403 `PROFESSIONAL_PROFILE_NOT_FOUND`) en `src/pages/ProfessionalBankAccountPage.test.tsx` (NUEVO)
- [ ] T070a [P] [US3] Crear pruebas para el enlace "Cuenta bancaria" en `EditProfilePage` (visible para el profesional, navega a `/mi-cuenta-bancaria`, sin tocar el comportamiento existente del formulario) en `src/pages/EditProfilePage.test.tsx` (EXISTENTE: extender sin alterar los tests actuales)
- [ ] T071 [P] [US4] Crear pruebas unitarias para `ProfessionalSettlementsPage` (tabla paginada con bruto, comisión y neto, badges `TRANSFERRED` `bg-brand-blue-tint text-brand-blue-dark` y `PENDING_TRANSFER` `bg-amber-100 text-amber-800`, banner de advertencia si hay pendientes con enlace a `/mi-cuenta-bancaria`, enlace "Cuenta bancaria" en la cabecera de la página, colores azul profesional sin verde) en `src/pages/ProfessionalSettlementsPage.test.tsx` (NUEVO)

### Implementación para Fase 7
- [ ] T072 [US3] Definir constantes de rutas `PROFESSIONAL_SETTLEMENTS_PATH = '/mis-liquidaciones'` y `PROFESSIONAL_BANK_ACCOUNT_PATH = '/mi-cuenta-bancaria'` en `src/constants/routes.ts`
- [ ] T073 [P] [US3] Implementar hook `useProfessionalBankAccount` en `src/hooks/useProfessionalBankAccount.ts` (NUEVO)
- [ ] T074 [P] [US4] Implementar hook `useProfessionalSettlements` en `src/hooks/useProfessionalSettlements.ts` (NUEVO)
- [ ] T075 [P] [US3] Implementar componente `BankAccountForm` con validación client-side y CUIT enmascarado en `src/components/bankAccount/BankAccountForm.tsx` (NUEVO)
- [ ] T076 [US3] Implementar página `ProfessionalBankAccountPage` (`/mi-cuenta-bancaria`) con aviso de transferencias automáticas en `src/pages/ProfessionalBankAccountPage.tsx` (NUEVO)
- [ ] T077 [US4] Implementar página `ProfessionalSettlementsPage` (`/mis-liquidaciones`) con desglose de comisión y colores de rol azul en `src/pages/ProfessionalSettlementsPage.tsx` (NUEVO)
- [ ] T077a [US3] Agregar el enlace "Cuenta bancaria" (hacia `/mi-cuenta-bancaria`, en color de rol profesional) en `src/pages/EditProfilePage.tsx`, sin modificar la lógica de edición del perfil (decisión 5 del spec.md)
- [ ] T078 [US3] Registrar rutas `/mis-liquidaciones` y `/mi-cuenta-bancaria` bajo `ProtectedRoute allowedRoles={['PROFESSIONAL']}` en `src/App.tsx`

### Verificación e Informe de Fase 7
- [ ] T079 **VERIFICACIÓN FASE 7**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: alta y edición de cuenta con validación CUIT módulo 11 y CUIT enmascarado; aviso de liquidaciones transferidas; tabla de liquidaciones con desglose de comisión y neto en azul de marca.
- [ ] T080 **Informe Fase 7**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 8: Notificaciones, Enrutamiento y Navegación

**Goal**: Integrar los nuevos tipos de notificación (`PAYMENT_SETTLED`, `PAYMENT_BANK_ACCOUNT_REQUIRED`), enrutar sus destinos en `notifications.ts`, e incorporar las rutas financieras en el menú de usuario y barra lateral de `DashboardLayout`.

### Pruebas para Fase 8
- [ ] T081 [P] [US5] Crear pruebas unitarias para `notificationDestination` verificando navegación a `/mis-liquidaciones` ante `PAYMENT_SETTLED` y a `/mi-cuenta-bancaria` ante `PAYMENT_BANK_ACCOUNT_REQUIRED` en `src/utils/notifications.test.ts` (NUEVO: el archivo no existe)
- [ ] T082 [P] [US5] Crear pruebas unitarias para `DashboardLayout` verificando que cliente ve "Mis pagos" (verde) y profesional ve "Mis liquidaciones" y "Mi cuenta bancaria" (azul) en menú y barra lateral en `src/components/layout/DashboardLayout.test.tsx`

### Implementación para Fase 8
- [ ] T083 [US5] Incorporar `PAYMENT_SETTLED` y `PAYMENT_BANK_ACCOUNT_REQUIRED` en `NotificationType` en `src/types/notification.ts`
- [ ] T084 [US5] Actualizar `notificationDestination()` enrutando a `/mis-liquidaciones` y `/mi-cuenta-bancaria` en `src/utils/notifications.ts`
- [ ] T085 Incorporar enlaces condicionales por rol activo en el menú de usuario y riel de iconos de `DashboardLayout.tsx` (`/mis-pagos` en verde para cliente; `/mis-liquidaciones` y `/mi-cuenta-bancaria` en azul para profesional)

### Verificación e Informe de Fase 8
- [ ] T086 **VERIFICACIÓN FASE 8**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: clics en notificaciones navegan a la sección correspondiente; menús y accesos respetan colores y roles activos; cero regresiones.
- [ ] T087 **Informe Fase 8**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

---

## Phase 9: Limpieza de la US 9 y Reescritura de Tests

**Goal**: Eliminar de forma controlada el código y tests obsoletos de aceptación simple de cotizaciones sin pago (US 9), garantizando que no queden referencias huérfanas ni código muerto.

- [ ] T088 🛑 **DETENERSE y pedir confirmación expresa de Mailen antes de borrar**, listando uno por uno los archivos y bloques a eliminar según plan.md:
  1. `src/hooks/useAcceptQuotation.ts`
  2. `src/components/solicitudes/AcceptQuotationDialog.tsx`
  3. `accept()` y `mapAcceptError` en `src/services/quotationService.ts`
  4. `accept()` en `src/services/quotationService.mock.ts`
  5. `AcceptQuotationResponse` e `isAcceptQuotationResponse` en `src/types/quotation.ts`
  6. Los 6 tests de `accept` en `src/services/quotationService.test.ts`
- [ ] T089 Reubicar y subir el bloque `describe('getRecentClientQuotations')` (líneas 514 a 613) a nivel superior en `src/services/quotationService.test.ts` (desanidándolo del describe de `accept`), y verificar que sus pruebas se ejecutan y pasan antes de cualquier borrado
- [ ] T090 Eliminar el bloque de 6 tests de `accept()` en `src/services/quotationService.test.ts`
- [ ] T091 Eliminar el método `accept()` y la función `mapAcceptError` en `src/services/quotationService.ts`
- [ ] T092 Eliminar el método `accept()` en `src/services/quotationService.mock.ts`
- [ ] T093 Eliminar `AcceptQuotationResponse` e `isAcceptQuotationResponse` en `src/types/quotation.ts`
- [ ] T094 Eliminar físicamente el archivo `src/hooks/useAcceptQuotation.ts`
- [ ] T095 Eliminar físicamente el archivo `src/components/solicitudes/AcceptQuotationDialog.tsx`

### Verificación e Informe de Fase 9
- [ ] T096 **VERIFICACIÓN FASE 9**: Ejecutar `npm run typecheck`, `npm run lint`, `npm test -- --run` y `npm run build`. Criterio de aceptación: suite completa en verde, con total = 1999 − 6 tests de `accept` − los tests de `ClientQuotationsAcceptance.test.tsx` reemplazados + los nuevos, comprobado con la salida literal de `npm test -- --run` (no se acepta un número afirmado sin esa salida); `getRecentClientQuotations` conserva exactamente sus tests; `grep -rn "useAcceptQuotation\|AcceptQuotationDialog\|AcceptQuotationResponse\|isAcceptQuotationResponse\|mapAcceptError" src` no devuelve resultados. Los cambios quedan sin commitear hasta que Mailen los apruebe.
- [ ] T097 **Informe Fase 9**: Emitir informe con `git status`, `git diff --stat`, salida literal de tests y recuento de archivos y tests frente a la línea base.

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
   - Escenario 1: Contratación y pago atómico con pasarela simulada (`APRO` y `FUND`).
   - Escenario 2: Historial de pagos y descarga privada de comprobante PDF.
   - Escenario 3: Ventana de 48 hs en `COMPLETED` y botón de reclamo deshabilitado con "Próximamente".
   - Escenario 4: Vinculación de CBU/Alias y validación CUIT módulo 11.
   - Escenario 5: Consulta de liquidaciones del profesional con desglose de comisión.

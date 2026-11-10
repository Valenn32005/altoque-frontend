# Feature Specification: US 13 — Pago y Retención de Fondos

**Feature Branch**: `feature/us-13-pago-retencion-fondos`  
**Created**: 2026-11-10  
**Status**: Draft  
**Input**: User description: "US 13 - Pago y retención de fondos. Como Cliente quiero realizar el pago del servicio a través de la plataforma para contratar y recibir el servicio. Integración con pasarela simulada, retención de fondos, generación y descarga de comprobante PDF, ventana de liberación de 48 hs, liquidación con deducción de comisión para el profesional, vinculación de cuenta bancaria (CBU/Alias) y nuevo estado CLOSED de la solicitud."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Aceptar y Pagar Cotización mediante Pasarela Simulada (Priority: P1)

Como Cliente que recibió una o más cotizaciones para su solicitud de servicio,  
quiero contratar a un profesional seleccionado realizando el pago de forma atómica a través de una pasarela simulada de pagos integrada en la plataforma,  
para que los fondos queden retenidos en custodia por AlToque, el profesional quede contratado, se rechacen las cotizaciones restantes y se habilite el chat de coordinación de forma segura.

**Why this priority**: Es el flujo troncal de conversión económica y operativa de la plataforma. Sin este paso, no existe contratación con fondos retenidos y no se inicia el ciclo de vida financiero de la orden de servicio.

**Independent Test**: Desde la pantalla de comparación de cotizaciones de una solicitud en estado `IN_QUOTATION` o `OPEN` (`/solicitudes/:id/presupuestos`), el cliente pulsa "Contratar" en una propuesta. Se navega a la página de pago (`/solicitudes/:id/presupuestos/:quotationId/pago`, `ClientCheckoutPage`) con el resumen inmutable (servicio, profesional, importe extraído estrictamente de la cotización), la advertencia visible de entorno de pruebas simulado y los dos medios de pago: tarjeta de crédito/débito (con chips `APRO`, `OTHE` y `FUND` para simular el resultado) y billetera virtual (`WALLET`). Con `APRO` elegido y el formulario de tarjeta válido, al pulsar "Pagar con tarjeta de prueba →", el sistema despacha el pago con clave de idempotencia (UUID v4), bloquea reenvíos por doble clic, aprueba el pago, retiene los fondos, exhibe el número de comprobante generado y ofrece acceso directo al chat con el profesional y a la visualización del comprobante digital.

**Acceptance Scenarios**:

1. **Given** un cliente en la vista de cotizaciones recibidas (`/solicitudes/:id/presupuestos`) para una solicitud propia con al menos una cotización en estado `SENT`,  
   **When** hace clic en "Contratar",  
   **Then** se navega a la página de pago (`ClientCheckoutPage`, de dos columnas) que muestra:  
   - Título del servicio y nombre del profesional.  
   - Costo de visita a pagar formateado en moneda local (`$ 15.000,00` en formato `es-AR`), obtenido estrictamente del servidor desde `quotation.visitCost`; el monto particular de la cotización se muestra por separado y no se cobra en este paso.
   - Aviso visual destacado indicando: *"Entorno de pruebas — No se requieren datos reales de tarjeta ni cobro monetario efectivo"*.  
   - Dos medios de pago seleccionables: "Tarjeta de crédito/débito" y "Billetera virtual".  
   - Con tarjeta: una tarjeta visual que refleja lo escrito, el formulario (número, vencimiento, titular y CVV, con validación en cliente) y los chips "Simulá el resultado": `APRO` (aprobado, elegido por defecto), `OTHE` (rechazado por la entidad emisora) y `FUND` (sin fondos). Los datos escritos son decorativos: solo el chip define el `paymentMethodCode`.  
   - Con billetera virtual: una pantalla propia "Checkout de billetera virtual" que muestra y permite recargar el saldo de la cuenta autenticada, con el botón "Pagar con billetera virtual", que envía `WALLET`.
   - Panel lateral "Detalle del pago" con servicio, profesional, monto, "Total a pagar ahora", la leyenda de retención de fondos y el aviso de las cotizaciones restantes que pasarán a rechazadas.  
   - Botón "← Volver" que regresa a la lista de cotizaciones sin efectos.

2. **Given** la página de pago con el chip `APRO` (formulario de tarjeta válido) o con la pantalla de billetera virtual,  
   **When** el cliente confirma pulsando "Pagar con tarjeta de prueba →" o "Pagar con billetera virtual",  
   **Then** el botón entra en estado deshabilitado con spinner/texto de carga evitando doble clic, se genera una clave de idempotencia UUID v4 y se envía la solicitud al endpoint atómico `POST /api/v1/clients/me/service-requests/{requestId}/quotations/{quotationId}/accept-and-pay`.  
   Al responder 200 OK:  
   - Se vuelve a la lista de cotizaciones (`/solicitudes/:id/presupuestos`).  
   - La solicitud pasa a `HIRED` (etiqueta actual: "Con cotización aceptada").  
   - El sistema refresca la lista de cotizaciones para reflejar que la cotización elegida quedó aceptada y las demás pasaron a rechazadas (`REJECTED`) en el servidor. *(Nota contractual: el DTO de respuesta no incluye la lista de cotizaciones restantes; su cambio de estado se observa tras el refresco)*.  
   - Se muestra un banner superior de confirmación de éxito en esa lista con el número de comprobante generado (formato `AT-AAAA-NNNNNN`), botón para ir al chat interno habilitado ("Ir al chat") y botón para consultar el comprobante ("Ver comprobante" con destino a `/mis-pagos/:id`).

3. **Given** un cliente que envía el pago seleccionando `FUND` (Fondos insuficientes),  
   **When** el backend responde 402 con código `PAYMENT_INSUFFICIENT_FUNDS`,  
   **Then** la página de pago permanece abierta, se muestra un modal de error informando que el medio de pago no posee saldo suficiente, la cotización se mantiene disponible para contratación, el botón se reestablece y el sistema genera automáticamente una clave de idempotencia nueva para el siguiente intento.

4. **Given** un cliente que envía el pago seleccionando `OTHE` (Rechazo del emisor),  
   **When** el backend responde 402 con código `PAYMENT_DECLINED_BY_ISSUER`,  
   **Then** se muestra una alerta indicando que el emisor rechazó la operación, permitiendo al cliente seleccionar otro medio de pago con una clave de idempotencia renovada.

5. **Given** un envío de pago que experimenta un corte de red o timeout sin respuesta HTTP del servidor,  
   **When** el cliente visualiza el error de conexión y pulsa el botón "Reintentar",  
   **Then** el frontend reenvía la petición utilizando exactamente la MISMA clave de idempotencia generada para ese intento, garantizando que el backend no procese un cobro duplicado en caso de que la primera llamada haya alcanzado a llegar.

6. **Given** un reintento que recibe un error 409 con código `PAYMENT_IN_PROGRESS`,  
   **When** el cliente visualiza la respuesta,  
   **Then** el sistema informa que el pago previo aún se encuentra en procesamiento en el servidor, manteniendo la misma clave de idempotencia y habilitando el reintento transcurridos unos instantes.

7. **Given** un intento que recibe 409 `PAYMENT_ALREADY_IN_PROGRESS`,  
   **When** el cliente visualiza la alerta,  
   **Then** se informa con claridad que existe otro proceso de pago o conciliación en curso para esa cotización (hasta 5 minutos de espera) y se sugiere reintentar más tarde.

8. **Given** una respuesta 409 con código `PAYMENT_ATTEMPT_EXPIRED` o `PAYMENT_ATTEMPT_COMPENSATED`, o un error 500 `PAYMENT_PERSISTENCE_ERROR`,  
   **When** se procesa la respuesta,  
   **Then** la interfaz notifica que la operación anterior no se concretó (o fue cancelada/revertida automáticamente sin impacto en su dinero) y habilita un nuevo intento regenerando una clave de idempotencia completamente nueva.

9. **Given** una respuesta 409 con código `QUOTATION_CONFLICT`,  
   **When** se procesa la respuesta,  
   **Then** se informa al cliente que la cotización o la solicitud ya no se encuentran disponibles (ej. contratada por otro medio o cancelada) y se ofrece un botón para refrescar la pantalla.

---

### User Story 2 - Historial de Pagos y Descarga de Comprobante Digital del Cliente (Priority: P2)

Como Cliente que contrata servicios en la plataforma,  
quiero acceder a un listado histórico de todos mis pagos realizados y ver el detalle de cada uno con su estado actual y la posibilidad de descargar el comprobante oficial en formato PDF,  
para tener respaldo documental, transparencia y control sobre mis erogaciones en AlToque.

**Why this priority**: Cumple con el criterio de aceptación que exige comprobantes digitales accesibles en el historial del cliente y otorga respaldo legal y contable a las transacciones.

**Independent Test**: Acceder a la sección de pagos del cliente (`/mis-pagos`), visualizar la lista paginada con el estado (`RETAINED`, `PENDING_RELEASE`, `CREDITED`, `REFUNDED`), monto bruto pagado y número de comprobante. Al hacer clic en un pago, acceder a `/mis-pagos/:id` para ver el detalle con la línea de tiempo. Al pulsar "Descargar comprobante", se ejecuta la petición autenticada y se descarga el PDF en el navegador.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado con pagos realizados,  
   **When** navega a la sección `/mis-pagos`,  
   **Then** visualiza una tabla o listado paginado (10 ítems por defecto, con paginador) ordenado cronológicamente descendente por fecha de retención (`retainedAt`), donde cada tarjeta/fila expone:  
   - Número de comprobante (`AT-AAAA-NNNNNN`).  
   - Título de la solicitud y profesional contratado.  
   - Monto bruto abonado (`$ 15.000,00` en formato `es-AR`).  
   - Badge de estado con color semántico por rol cliente: Retenido (`bg-brand-green-tint text-brand-green-dark`), Pendiente de liberación (`bg-amber-100 text-amber-800`), Acreditado (`bg-brand-green text-white`), Reembolsado (`bg-slate-200 text-slate-700`); ver la tabla "Estados y Colores por Rol".  
   - Fecha de retención en formato `dd/MM/yyyy HH:mm` (zona horaria `America/Argentina/Buenos_Aires`).  
   - Botón directo para descargar el comprobante en PDF y enlace para ver detalle (`/mis-pagos/:id`).

2. **Given** el listado de pagos del cliente cuando no existen registros aún,  
   **When** la consulta responde con `content: []`,  
   **Then** se muestra un estado vacío comprensible indicando que todavía no ha realizado pagos, con un enlace para explorar solicitudes (`/solicitudes`) o buscar profesionales (`/buscar`).

3. **Given** un cliente en el detalle de un pago propio (`/mis-pagos/:id`),  
   **When** la pantalla carga exitosamente,  
   **Then** se presenta el desglose financiero del cliente mostrando exclusivamente el monto bruto pagado (`grossAmount`), medio de pago simulado utilizado, número de comprobante, datos del profesional y una línea de tiempo del ciclo de fondos:  
   - Retenido (`retainedAt`): Fondos custodiados al momento de contratar.  
   - Servicio completado (`serviceCompletedAt`): Momento en que el profesional completó la orden.  
   - Ventana de liberación (`releaseDueAt`): Plazo de 48 hs para manifestar disconformidad.  
   - Acreditado (`creditedAt`): Fondos transferidos a la cuenta del profesional.  
   *(La comisión de la plataforma y el monto neto no se exhiben al cliente bajo ningún concepto)*.

4. **Given** un cliente que pulsa el botón "Descargar comprobante PDF",  
   **When** se inicia la descarga,  
   **Then** el botón muestra un estado de carga "Descargando comprobante...", se efectúa la petición `GET /api/v1/clients/me/payments/{paymentId}/receipt` con cabecera `Authorization: Bearer <token>` y `Accept: application/pdf`, y al recibir el flujo binario se descarga automáticamente en el navegador un archivo con el nombre informado en `Content-Disposition` (ej. `comprobante-AT-2026-000001.pdf`). Si la descarga falla por error de red o servidor, se exhibe un mensaje de error accesible y se reestablece el botón.

5. **Given** un usuario que intenta acceder al detalle de un pago que no le pertenece o no existe,  
   **When** la API responde 404 `RESOURCE_NOT_FOUND`,  
   **Then** se muestra una pantalla de "Pago no encontrado" sin divulgar información sensible ni revelar la existencia de recursos ajenos.

---

### User Story 3 - Configuración y Vinculación de Cuenta Bancaria del Profesional (Priority: P3)

Como Profesional de la plataforma,  
quiero registrar y actualizar los datos de mi cuenta bancaria (CBU o Alias) con titular y CUIT,  
para poder recibir de forma automática las transferencias de las liquidaciones cuando se acrediten los pagos de mis servicios completados.

**Why this priority**: Es el requisito indispensable para que las liquidaciones no queden retenidas en `PENDING_TRANSFER` y se canalicen hacia la cuenta bancaria del profesional.

**Independent Test**: Ingresar a la sección `/mi-cuenta-bancaria` con una cuenta de profesional. Si no posee cuenta registrada (204 No Content), ver formulario de alta. Ingresar tipo (CBU o Alias), identificador, titular y CUIT. Validar errores de formato en el cliente y enviar el formulario. Al responder 200, visualizar la cuenta guardada con el CUIT enmascarado (`20-******45-3`) y el aviso de cuántas liquidaciones pendientes fueron transferidas automáticamente (`transferredPendingCount`).

**Acceptance Scenarios**:

1. **Given** un profesional autenticado sin cuenta bancaria registrada,  
   **When** ingresa a `/mi-cuenta-bancaria`,  
   **Then** la API responde 204 No Content y la interfaz presenta un formulario asistido para ingresar:  
   - Tipo de identificador: Selector entre `CBU` y `ALIAS`.  
   - Campo Identificador:  
     - Si es CBU: input numérico con validación estricta de exactamente 22 dígitos.  
     - Si es ALIAS: input de texto con validación de 6 a 20 caracteres alfanuméricos, puntos o guiones.  
   - Campo Titular de la cuenta: texto de 2 a 150 caracteres.  
   - Campo CUIT del titular: input con validación de formato tributario argentino (11 dígitos numéricos o formato `XX-XXXXXXXX-X` con dígito verificador módulo 11).  
   - Botón "Guardar cuenta bancaria".

2. **Given** el formulario de cuenta bancaria completado con datos válidos,  
   **When** el profesional pulsa "Guardar cuenta bancaria",  
   **Then** el botón entra en estado deshabilitado/cargando y se envía un `PUT /api/v1/professionals/me/bank-account`.  
   Al responder 200 OK:  
   - Se muestra un mensaje de confirmación exitosa.  
   - El CUIT en pantalla se exhibe de forma estrictamente enmascarada (ej. `20-******45-3`), nunca en texto plano.  
   - Si la respuesta indica `transferredPendingCount > 0`, se exhibe un aviso especial: *"Se transfirieron automáticamente N liquidaciones que estaban pendientes de cobro"*.

3. **Given** un profesional que ingresa un CUIT con dígito verificador inválido o un CBU que no contiene 22 dígitos,  
   **When** intenta enviar el formulario o sale del campo,  
   **Then** el cliente bloquea el envío innecesario mostrando un mensaje de validación inmediato bajo el campo correspondiente.  
   Si el backend rechaza la petición con 400 (`INVALID_CUIT_FORMAT`, `INVALID_BANK_ACCOUNT_FORMAT` o `VALIDATION_ERROR`), el frontend procesa la lista `fields: [{ field, message }]` y resalta con mensaje de error cada campo individual afectado.

4. **Given** un profesional que ya posee una cuenta registrada,  
   **When** ingresa a la sección,  
   **Then** visualiza los datos actuales de su cuenta (tipo, CBU/Alias, titular, CUIT enmascarado y badge de "Verificada") con la opción "Modificar datos bancarios" para habilitar la edición.

5. **Given** un usuario autenticado con rol `PROFESSIONAL` pero cuyo perfil profesional no ha sido completado/creado en la base de datos,  
   **When** intenta consultar o modificar su cuenta bancaria y la API responde 403 `PROFESSIONAL_PROFILE_NOT_FOUND`,  
   **Then** la interfaz muestra un aviso guiado invitándolo a completar su perfil profesional antes de vincular datos bancarios.

---

### User Story 4 - Consulta de Liquidaciones y Deducción de Comisión del Profesional (Priority: P4)

Como Profesional que ejecuta y finaliza servicios en AlToque,  
quiero consultar el listado de todas mis liquidaciones con el detalle exacto de monto bruto cobrado, porcentaje de comisión deducido por la plataforma, importe neto resultante y estado de la transferencia,  
para tener previsibilidad financiera y constancia contable de mis ingresos netos.

**Why this priority**: Proporciona transparencia contable y operativa sobre la comisión retenida por la plataforma y el estado de acreditación de los fondos del profesional.

**Independent Test**: Ingresar a la sección `/mis-liquidaciones` con una cuenta de profesional. Ver el listado paginado con cada liquidación generada tras la liberación de fondos, observando el desglose numérico, la comisión de la plataforma y el estado (`TRANSFERRED` o `PENDING_TRANSFER`).

**Acceptance Scenarios**:

1. **Given** un profesional con liquidaciones emitidas,  
   **When** navega al módulo `/mis-liquidaciones`,  
   **Then** se presenta una vista paginada (10 por página por defecto) ordenada cronológicamente descendente por `createdAt`, donde cada ítem exhibe:  
   - Título de la solicitud asociada.  
   - Monto bruto del servicio (`$ 15.000,00`).  
   - Comisión de la plataforma informada por el backend (porcentaje `10%` o `commissionRate`, y monto en pesos `commissionAmount`).  
   - Monto neto liquidado al profesional (`netAmount`, `$ 13.500,00`).  
   - Estado de la liquidación con estilos de rol profesional (sin usar verde de marca como identidad):  
     - `TRANSFERRED` (Transferida): badge azul (`bg-brand-blue-tint text-brand-blue-dark` o `bg-blue-100 text-blue-800`) con fecha de transferencia (`transferredAt`), tipo de cuenta destino, identificador y código de referencia simulado (`transferReference`).  
     - `PENDING_TRANSFER` (Sin transferir): badge ámbar (`bg-amber-100 text-amber-800`) con aviso destacado de que el profesional debe registrar su CBU/Alias para recibir el dinero.

2. **Given** un profesional que posee liquidaciones en estado `PENDING_TRANSFER`,  
   **When** ingresa a `/mis-liquidaciones` o a su panel principal,  
   **Then** se exhibe un banner destacado y persistente: *"Tenés fondos pendientes de transferencia. Vinculá tu cuenta bancaria para recibir tus cobros acumulados"*, con un enlace directo a `/mi-cuenta-bancaria`.

3. **Given** un profesional sin liquidaciones generadas,  
   **When** consulta la sección y la respuesta es vacía,  
   **Then** se visualiza un estado vacío instructivo explicando que las liquidaciones se generan automáticamente una vez transcurridas las 48 hs de finalizado el servicio.

---

### User Story 5 - Notificaciones Inbox de Liquidaciones y Cuenta Bancaria (Priority: P5)

Como Profesional que trabaja en la plataforma,  
quiero recibir notificaciones en mi bandeja in-app y campanita cuando una liquidación sea transferida a mi cuenta o cuando se requiera vincular mi CBU/Alias por fondos disponibles,  
para estar informado al instante y poder navegar directamente al recurso correspondiente con un solo clic.

**Why this priority**: Cierra el ciclo de comunicación asíncrona garantizando que el profesional conozca el destino de sus fondos sin requerir refresco manual.

**Independent Test**: Enviar una notificación de tipo `PAYMENT_SETTLED` o `PAYMENT_BANK_ACCOUNT_REQUIRED` al profesional. Verificar que aparezca en el contador de la campanita y en la lista de `/notificaciones`, y que al pulsarla navegue a `/mis-liquidaciones` o a `/mi-cuenta-bancaria`.

**Acceptance Scenarios**:

1. **Given** un profesional que recibe una notificación de tipo `PAYMENT_SETTLED`,  
   **When** visualiza el centro de notificaciones (`/notificaciones`) o el menú desplegable de la campanita,  
   **Then** observa el título provisto por el backend (*"Liquidación transferida"*), el mensaje detallado con el importe neto formateado en moneda local y la referencia, y al hacer clic sobre la notificación, la plataforma navega a `/mis-liquidaciones`.

2. **Given** un profesional que recibe una notificación de tipo `PAYMENT_BANK_ACCOUNT_REQUIRED`,  
   **When** visualiza la notificación en su bandeja,  
   **Then** observa el título *"Cuenta bancaria requerida"* y el mensaje que le solicita vincular su CBU o Alias para percibir los fondos, y al hacer clic sobre la notificación, la plataforma navega directamente a `/mi-cuenta-bancaria`.

---

### User Story 6 - Ciclo de Vida Financiero: Estado CLOSED, Ventana de 48 hs y Visibilidad de Disputa (Priority: P6)

Como Cliente o Profesional involucrado en un servicio contratado,  
quiero visualizar con precisión los estados de la solicitud (incluyendo el estado definitivo `CLOSED` / "Cerrado") y los estados del pago custodiado con el tiempo restante de la ventana de liberación o la presencia de reclamos,  
para tener total certidumbre sobre la etapa del servicio y la inmutabilidad de los acuerdos concluidos.

**Why this priority**: Integra el modelo de estados de la solicitud con el modelo financiero del backend, impidiendo acciones inválidas (como editar o cancelar solicitudes cerradas) y transparentando la ventana de revisión.

**Independent Test**: Consultar una solicitud en estado `CLOSED`. Verificar que no admita edición ni cancelación, que la etiqueta sea "Cerrado" y que se refleje el pago en estado `CREDITED`. Consultar una solicitud en `COMPLETED` con pago en `PENDING_RELEASE` y verificar la visualización del tiempo restante de la ventana de 48 hs tomada de `releaseDueAt` con el botón "Iniciar reclamo" deshabilitado con texto "Próximamente".

**Acceptance Scenarios**:

1. **Given** una solicitud de servicio que ha alcanzado el estado `CLOSED`,  
   **When** el cliente o el profesional visualizan la solicitud en el listado (`/solicitudes`) o en el detalle (`/solicitudes/:id`),  
   **Then** se presenta el badge de estado "Cerrado" (`CLOSED`) con estilo neutro/cerrado (gris pizarra / `bg-slate-200 text-slate-700`), y las opciones de "Editar solicitud" y "Cancelar solicitud" quedan terminantemente deshabilitadas u ocultas, indicando que el servicio concluyó y se liquidó definitivamente.

2. **Given** una solicitud en estado `COMPLETED` (etiqueta actual: "Completada") cuyo pago asociado se encuentra en estado `PENDING_RELEASE` con fecha futura `releaseDueAt`,  
   **When** el cliente consulta el detalle de la solicitud (`/solicitudes/:id`) o el detalle del pago (`/mis-pagos/:id`),  
   **Then** se exhibe un indicador visual de la ventana de revisión con el tiempo restante calculado respecto a `releaseDueAt` (ej. *"Ventana de revisión activa: quedan 36 horas para la liberación automática de fondos"*). En el panel de la solicitud (`SolicitudConfirmationPanel`), el botón "Iniciar reclamo" permanece DESHABILITADO con el texto *"Próximamente"*, sin llamar a ningún endpoint de reclamo ni desplegar diálogos de asistencia alternativos.

3. **Given** una solicitud cuyo pago asociado tiene `hasOpenDispute: true`,  
   **When** el cliente consulta el detalle de su pago (`/mis-pagos/:id`) o de la solicitud (`/solicitudes/:id`),  
   **Then** se muestra un indicador destacado "En reclamo" / "En disputa", con una leyenda aclaratoria de que el pago permanecerá retenido sin cambios de estado hasta que la resolución del reclamo determine su acreditación o reembolso. *(El profesional no cuenta con vista de detalle de pago ni con el campo `hasOpenDispute` en sus liquidaciones; este indicador aplica exclusivamente a la interfaz del cliente)*.

---

### Edge Cases

- **Solicitud contratada con anterioridad a la US 13**: Las solicitudes que fueron contratadas históricamente antes de la implementación de pagos tienen `paymentId: null`. Al consultarlas, el frontend no debe fallar ni romper la interfaz; simplemente omite el bloque de estado de pago y comprobante, manteniendo el flujo estándar en `COMPLETED`.
- **Eliminación del endpoint histórico `/accept` en el cliente**: El frontend elimina por completo cualquier invocación a `POST .../quotations/{quotationId}/accept` al suprimir `quotationService.accept` y `useAcceptQuotation`. Dado que el backend responde 409 `PAYMENT_REQUIRED_USE_ACCEPT_AND_PAY` a dicho endpoint, la única vía de contratación en el frontend es `accept-and-pay`. No existen llamadas residuales en la UI.
- **Valores inválidos en la paginación**: Si se ingresa manualmente una página o tamaño fuera de rango en la URL, el backend responde 400 `VALIDATION_ERROR`. El frontend debe resetear los parámetros a `page=0` y `size=10` de forma segura.
- **Pérdida de conectividad durante la descarga del comprobante PDF**: Si la conexión se interrumpe durante el streaming binario, se debe cancelar la creación del blob temporal en memoria, notificar al usuario con un mensaje de reintento y evitar descargas de archivos corruptos de 0 bytes.
- **Formato de CUIT con o sin guiones**: El campo de CUIT del profesional debe aceptar tanto el formato de 11 dígitos continuos (`20245678453`) como el formato con guiones (`20-24567845-3`), sanitizándolo antes de validarlo con el algoritmo de módulo 11 de AFIP.
- **Discrepancia de sesión y doble rol**: Si un usuario con doble rol (`CLIENT` y `PROFESSIONAL`) cambia su rol activo mediante el menú del dashboard, las vistas de pagos del cliente (`/mis-pagos`) y liquidaciones del profesional (`/mis-liquidaciones`) deben alternar su disponibilidad en la navegación de forma inmediata sin mezclar identidades de color (cliente en verde, profesional en azul).

---

## Dependencias Externas (Backend)

Para permitir que el frontend del cliente visualice la información del pago (comprobante digital, ventana de liberación de 48 hs y estado de disputa) desde la vista de la solicitud, se definió un requisito externo sobre el backend:

1. **Campo `paymentId` en el detalle de la solicitud del cliente**:
   - El endpoint `GET /api/v1/clients/me/service-requests/{id}` incorporará en su DTO de respuesta la propiedad `paymentId` (`number | null`).
   - Si la solicitud fue contratada con la US 13, contendrá el identificador numérico del pago asociado.
   - Si la solicitud es anterior a la US 13 o aún no ha sido contratada, `paymentId` será `null`.
2. **Consumo en el Frontend**:
   - En el frontend, el hook responsable de obtener el detalle de la solicitud del cliente es `useClientSolicitudDetail` ([src/hooks/useClientSolicitudDetail.ts](file:///home/mailen/Documentos/GESTION/Mi_proyecto/Frontend_AlToque/src/hooks/useClientSolicitudDetail.ts)), que invoca a `solicitudService.getMy(id)` ([src/services/solicitudService.ts](file:///home/mailen/Documentos/GESTION/Mi_proyecto/Frontend_AlToque/src/services/solicitudService.ts)).
   - El tipo que debe ampliarse para reflejar este campo es [`ServiceRequest`](file:///home/mailen/Documentos/GESTION/Mi_proyecto/Frontend_AlToque/src/types/solicitud.ts#L21) en [src/types/solicitud.ts](file:///home/mailen/Documentos/GESTION/Mi_proyecto/Frontend_AlToque/src/types/solicitud.ts), incorporando `readonly paymentId?: number | null;`.
   - Cuando `paymentId` no es null, componentes como [SolicitudConfirmationPanel.tsx](file:///home/mailen/Documentos/GESTION/Mi_proyecto/Frontend_AlToque/src/components/solicitudes/SolicitudConfirmationPanel.tsx) y [ClientSolicitudDetailPage.tsx](file:///home/mailen/Documentos/GESTION/Mi_proyecto/Frontend_AlToque/src/pages/ClientSolicitudDetailPage.tsx) obtienen `releaseDueAt` y `hasOpenDispute` consultando `GET /api/v1/clients/me/payments/{paymentId}` a través de `paymentService`.
   - Si `paymentId` es `null`, no se muestra ningún bloque de pago ni cuenta regresiva.
   - Mientras el backend no despliegue este cambio, los servicios mock (`solicitudService.mock.ts`) deben incluir `paymentId` en sus respuestas para permitir el desarrollo y pruebas locales.

---

## Tabla de Estados y Colores por Rol

Para garantizar el cumplimiento estricto del Principio VI de la Constitución y evitar mezclas indebidas de colores de identidad entre roles:

### 1. Estados del Pago en Pantallas de Cliente (`/mis-pagos`, `/mis-pagos/:id`)
*En pantallas del cliente NO se utiliza azul de marca (`brand-blue`). Se utilizan verde de marca (`brand-green`), ámbar, slate y rojo:*

| Estado (`PaymentStatus`) | Etiqueta en Pantalla | Token / Clase Tailwind | Justificación Visual |
|---|---|---|---|
| `RETAINED` | Retenido | `bg-brand-green-tint text-brand-green-dark` | Identidad verde del cliente; indica custodia exitosa de fondos. |
| `PENDING_RELEASE` | Pendiente de liberación | `bg-amber-100 text-amber-800` | Tono ámbar de atención suave que denota ventana de revisión de 48 hs activa. |
| `CREDITED` | Acreditado | `bg-brand-green text-white` | Denota ciclo financiero de la solicitud finalizado. |
| `REFUNDED` | Reembolsado | `bg-slate-200 text-slate-700` | Estado neutro que denota reversión de fondos al cliente. |

### 2. Estados de Liquidación en Pantallas de Profesional (`/mis-liquidaciones`)
*En pantallas del profesional NO se utiliza verde de marca (`brand-green`) como identidad. Se utilizan azul de marca (`brand-blue`), ámbar y slate:*

| Estado (`SettlementStatus`) | Etiqueta en Pantalla | Token / Clase Tailwind | Justificación Visual |
|---|---|---|---|
| `TRANSFERRED` | Transferida | `bg-brand-blue-tint text-brand-blue-dark` | Identidad azul del profesional; confirma transferencia exitosa a su cuenta. |
| `PENDING_TRANSFER` | Sin transferir | `bg-amber-100 text-amber-800` | Denota advertencia por requerimiento de vinculación de CBU/Alias. |

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE proveer un flujo atómico de contratación y pago ("Aceptar y pagar") que sustituya la confirmación simple de cotizaciones para clientes.
- **FR-002**: El sistema DEBE integrar una pasarela de pagos simulada en la página de pago (`ClientCheckoutPage`) con aviso explícito y visible de "Entorno de pruebas", ofreciendo los medios simulados `APRO` (aprobado), `OTHE` (rechazo emisor) y `FUND` (fondos insuficientes) mediante chips junto al formulario de tarjeta, y `WALLET` (billetera virtual con saldo persistente y recarga simulada). Los datos de tarjeta escritos (número, titular, vencimiento y CVV) son decorativos: se validan en el cliente, pero NUNCA se envían, guardan (ni en `localStorage` ni en `sessionStorage`), registran en logs ni van en la URL; al backend solo viajan `paymentMethodCode` e `idempotencyKey`.
- **FR-003**: El sistema DEBE obtener el monto de pago exclusivamente desde el costo de visita (`quotation.visitCost`) provisto por el servidor; la cotización particular (`quotation.amount`) se muestra por separado y no se cobra durante la contratación. No se envían montos calculados o ingresados por el cliente en el cuerpo de la petición.
- **FR-004**: El sistema DEBE generar una clave de idempotencia única (formato UUID v4, máx 100 caracteres) por cada intento de pago, reutilizándola ante reintentos de error de red o ante respuestas 409 `PAYMENT_IN_PROGRESS`, y regenerándola ante rechazos 402, errores 409 de expiración/compensación, errores 500 de persistencia o cambio del medio de pago.
- **FR-005**: El sistema DEBE deshabilitar el botón de confirmación de pago y prevenir clics adicionales mientras una solicitud de pago se encuentre en curso (protección anti-doble-envío).
- **FR-006**: Al confirmarse el pago exitosamente (200 OK con estado `RETAINED`), el sistema DEBE exhibir un banner superior con el número de comprobante emitido (`AT-AAAA-NNNNNN`), reflejar la solicitud en estado `HIRED` (etiqueta actual: "Con cotización aceptada"), marcar las cotizaciones restantes como rechazadas tras refrescar y ofrecer dos acciones claras: "Ir al chat" y "Ver comprobante" (`/mis-pagos/:id`).
- **FR-007**: El sistema DEBE proveer la sección de historial de pagos para el cliente en la ruta `/mis-pagos` con paginación (`page` y `size`), que liste cada pago con su fecha de retención (`retainedAt`), número de comprobante, profesional, servicio, monto bruto pagado y estado.
- **FR-008**: El sistema DEBE proveer una vista de detalle del pago propio para el cliente en `/mis-pagos/:id`, mostrando exclusivamente el monto bruto pagado (`grossAmount`), medio de pago utilizado, número de comprobante, la línea de tiempo del ciclo de fondos (`retainedAt`, `serviceCompletedAt`, `releaseDueAt`, `creditedAt`) y el estado de disputa (`hasOpenDispute`), omitiendo toda información sobre comisión o monto neto de la liquidación del profesional.
- **FR-009**: El sistema DEBE permitir la descarga del comprobante digital en formato PDF mediante una petición autenticada (`GET /api/v1/clients/me/payments/{paymentId}/receipt`) con el token de sesión y cabecera `Accept: application/pdf`, gestionando el archivo binario sin exponer enlaces públicos.
- **FR-010**: El sistema DEBE proveer a los usuarios con rol `PROFESSIONAL` la ruta `/mi-cuenta-bancaria` para consultar y configurar su cuenta bancaria vinculada (`GET` y `PUT /api/v1/professionals/me/bank-account`), soportando tipo `CBU` (22 dígitos numéricos) y `ALIAS` (6 a 20 alfanuméricos con punto/guion), titular (2 a 150 caracteres) y CUIT (11 dígitos con validación módulo 11).
- **FR-011**: El sistema DEBE exhibir el CUIT del profesional SIEMPRE en formato enmascarado (`20-******45-3`), tanto en la vista de cuenta bancaria como en cualquier resumen visible, garantizando la privacidad del dato fiscal.
- **FR-012**: Al registrar o actualizar la cuenta bancaria del profesional, el sistema DEBE informar la cantidad de liquidaciones que fueron transferidas automáticamente a partir del campo `transferredPendingCount` de la respuesta, refrescando la vista de liquidaciones.
- **FR-013**: El sistema DEBE proveer la sección de liquidaciones para el profesional en `/mis-liquidaciones` con listado paginado, exhibiendo monto bruto, porcentaje de comisión de la plataforma (`commissionRate`), monto de comisión deducido (`commissionAmount`), monto neto a percibir (`netAmount`), estado (`TRANSFERRED` o `PENDING_TRANSFER`), cuenta destino y referencia de transferencia.
- **FR-014**: Si el profesional posee liquidaciones en estado `PENDING_TRANSFER`, el sistema DEBE mostrar un llamado de atención visible y persistente instándolo a registrar su cuenta bancaria para liberar sus fondos.
- **FR-015**: El sistema DEBE incorporar en la bandeja de notificaciones in-app y en el menú de la campanita los nuevos tipos de notificación `PAYMENT_SETTLED` (con destino a `/mis-liquidaciones`) y `PAYMENT_BANK_ACCOUNT_REQUIRED` (con destino a `/mi-cuenta-bancaria`).
- **FR-016**: El sistema DEBE incorporar el estado `CLOSED` ("Cerrado") en los tipos de solicitud (`ServiceRequestStatus` y `ProfessionalServiceRequestStatus`), incluyéndolo en las listas de estados no editables (`NON_EDITABLE_STATUSES`) y no cancelables (`NON_CANCELABLE_STATUSES`), y reflejándolo con etiqueta y estilos de badge consistentes en toda la aplicación.
- **FR-017**: En las solicitudes en estado `COMPLETED` que cuenten con un pago en estado `PENDING_RELEASE`, el sistema DEBE mostrar la cuenta regresiva de la ventana de liberación (tomada de `releaseDueAt` informado por el backend a través de `GET /api/v1/clients/me/payments/{paymentId}`) y el botón "Iniciar reclamo" DEBE permanecer deshabilitado con el texto "Próximamente", sin llamar a ningún endpoint.
- **FR-018**: Todos los importes monetarios DEBEN formatearse según las convenciones de Argentina (`es-AR`) con dos decimales y símbolo de moneda (ej. `$ 15.000,00`), y todas las fechas y horas DEBEN presentarse en la zona horaria `America/Argentina/Buenos_Aires` con formato `dd/MM/yyyy HH:mm`.
- **FR-019**: El sistema DEBE mantener una separación estricta de identidades visuales basada en tokens de diseño existentes: verde (`brand-green`) para interfaces y acciones del Cliente (sin azul de marca), azul (`brand-blue`) para el Profesional (sin verde de marca como identidad), y gris pizarra (`slate`) para estados neutros/cerrados.
- **FR-020**: Toda pantalla y componente nuevo DEBE implementar estados explícitos de: carga (esqueletos o indicadores accesibles), error de red/servidor con botón de reintento, estado vacío con guía pedagógica, y manejo accesible con teclado, foco y etiquetas semánticas ARIA en español.

---

### Key Entities

- **Payment (Pago)**: Entidad central que representa la transacción financiera entre el cliente y el profesional por una solicitud. Atributos clave: identificador (`paymentId`), identificador de solicitud (`serviceRequestId`), identificador de cotización (`quotationId`), cliente, profesional, monto bruto (`grossAmount`), tasa de comisión (`commissionRate`), monto de comisión (`commissionAmount`), monto neto (`netAmount`), estado (`status`: `RETAINED`, `PENDING_RELEASE`, `CREDITED`, `REFUNDED`), medio de pago simulado (`paymentMethodCode`), número de comprobante único (`receiptNumber`: `AT-AAAA-NNNNNN`), indicador de disputa (`hasOpenDispute`), fecha de retención (`retainedAt`), fecha de finalización (`serviceCompletedAt`), fecha límite de liberación (`releaseDueAt`) y fecha de acreditación (`creditedAt`).
- **PaymentSettlement (Liquidación)**: Registro de la transferencia financiera efectuada o pendiente hacia el profesional tras el vencimiento de la ventana de revisión. Atributos clave: identificador, identificador de pago (`paymentId`), solicitud asociada, monto bruto, porcentaje de comisión, monto de comisión deducido, monto neto, estado (`status`: `TRANSFERRED` o `PENDING_TRANSFER`), tipo de cuenta destino (`destinationAccountType`: `CBU` o `ALIAS`), identificador de cuenta destino, código de referencia de transferencia (`transferReference`), fecha de transferencia (`transferredAt`) y fecha de creación (`createdAt`).
- **ProfessionalBankAccount (Cuenta Bancaria Vinculada)**: Datos bancarios del profesional para el depósito de liquidaciones. Atributos clave: tipo de cuenta (`accountType`: `CBU` o `ALIAS`), identificador de cuenta (`accountIdentifier`: 22 dígitos o alias de 6-20 caracteres), titular (`holderName`), CUIT enmascarado (`holderCuit`: `20-******45-3`), estado de verificación (`isVerified`) y fecha de actualización (`updatedAt`).
- **PaymentMethodCode (Código de Medio de Pago Simulado)**: Enumeración de los medios de pago simulados ofrecidos en el entorno de pruebas:
  - `APRO`: Cobro simulado exitoso y aprobado.
  - `FUND`: Rechazo por saldo o fondos insuficientes (HTTP 402 `PAYMENT_INSUFFICIENT_FUNDS`).
  - `OTHE`: Rechazo por la entidad emisora (HTTP 402 `PAYMENT_DECLINED_BY_ISSUER`).
  - `WALLET`: Billetera virtual simulada aprobada.
- **ServiceRequestStatus (Estado de la Solicitud)**: Ciclo de vida extendido de la solicitud de servicio: `OPEN`, `IN_QUOTATION`, `HIRED` (etiqueta actual: "Con cotización aceptada"), `COMPLETED` (etiqueta actual: "Completada"), `CANCELLED` ("Cancelada") y el nuevo `CLOSED` ("Cerrado").

---

## Estrategia de Pruebas Detallada

Para garantizar el cumplimiento de los principios de calidad de la constitución y la robustez del frontend ante cualquier contingencia del contrato, se define la siguiente matriz de cobertura obligatoria para componentes, hooks y servicios:

### 1. Servicios API y Mocks
- **`paymentService` y `paymentMockService`**:
  - `acceptAndPay`:
    - Éxito 200 con retorno completo de `AcceptAndPayResponseDTO`.
    - Error 400 `VALIDATION_ERROR` (medio de pago inválido o payload mal formado).
    - Error 402 `PAYMENT_INSUFFICIENT_FUNDS` con captura tipada del error.
    - Error 402 `PAYMENT_DECLINED_BY_ISSUER`.
    - Error 404 `RESOURCE_NOT_FOUND` (solicitud o cotización ajena/inexistente).
    - Error 409 `PAYMENT_IN_PROGRESS` (misma clave en vuelo).
    - Error 409 `PAYMENT_ALREADY_IN_PROGRESS` (otro pago en curso para la cotización).
    - Error 409 `IDEMPOTENCY_KEY_PAYLOAD_MISMATCH` (reutilización de clave con distinto payload).
    - Error 409 `PAYMENT_ATTEMPT_EXPIRED` (intento previo expirado).
    - Error 409 `PAYMENT_ATTEMPT_COMPENSATED` (intento previo compensado/revertido).
    - Error 409 `QUOTATION_CONFLICT` (solicitud o cotización no disponibles).
    - Error 500 `PAYMENT_PERSISTENCE_ERROR` (fallo de persistencia local y compensación automática).
    - Error de red (Axios sin response / timeout).
  - `listClientPayments`:
    - Éxito 200 con listado paginado y cálculo de total de páginas.
    - Éxito 200 con listado vacío (`content: []`).
    - Error 400 por paginación inválida.
    - Error de red y 500.
  - `getClientPaymentDetail`:
    - Éxito 200 con campos completos de detalle y fechas nulas/presentes.
    - Error 404 cuando el pago no existe o pertenece a otro usuario.
  - `downloadReceiptPdf`:
    - Éxito 200 con recepción de Blob `application/pdf` y extracción de filename de `Content-Disposition`.
    - Error 404 o fallo de red en la descarga.
- **`bankAccountService` y `bankAccountMockService`**:
  - `getBankAccount`:
    - 200 OK con cuenta existente y CUIT enmascarado.
    - 204 No Content cuando el profesional aún no registró cuenta.
    - 403 `PROFESSIONAL_PROFILE_NOT_FOUND`.
  - `updateBankAccount`:
    - 200 OK con retorno de cuenta y `transferredPendingCount`.
    - 400 `INVALID_CUIT_FORMAT` con lista `fields: [{ field: 'holderCuit', message }]`.
    - 400 `INVALID_BANK_ACCOUNT_FORMAT` con lista `fields: [{ field: 'accountIdentifier', message }]`.
    - 400 `VALIDATION_ERROR` genérico con múltiples campos.
- **`settlementService` y `settlementMockService`**:
  - `listSettlements`:
    - 200 OK con liquidaciones en estado `TRANSFERRED` y `PENDING_TRANSFER`.
    - 200 OK con lista vacía.
    - Errores de red y 500.

### 2. Hooks Personalizados
- **`useAcceptAndPay`**:
  - Estado inicial `idle`.
  - Transición a `paying` con bloqueo anti-doble-envío (ignora llamadas concurrentes mientras esté activo).
  - Transición a `success` y entrega de datos del comprobante.
  - Generación de UUID v4 para `idempotencyKey`.
  - Reutilización de la misma clave ante error de red o 409 `PAYMENT_IN_PROGRESS`.
  - Renovación de clave ante 402, 409 EXPIRED/COMPENSATED, 500 y cambio de medio de pago.
  - Limpieza de estado con función `reset()`.
- **`useClientPayments`** y **`useClientPaymentDetail`**:
  - Estados `loading`, `success`, `error`, con soporte de paginación y función `reload()`.
- **`useDownloadReceipt`**:
  - Estado `isDownloading`, disparo de descarga en DOM y manejo de errores.
- **`useProfessionalBankAccount`**:
  - Manejo de cuenta cargada, estado sin cuenta (204), mutación `save()` con captura de errores de campo.
- **`useProfessionalSettlements`**:
  - Paginación, cálculo de acumulados pendientes de transferencia y función `reload()`.

### 3. Pantallas y Componentes Visuales
- **Página de Pago (`ClientCheckoutPage` / `/solicitudes/:id/presupuestos/:quotationId/pago`)** (rediseño; diseño completo en `DISENO-CHECKOUT-ALTOQUE.md`, que manda ante cualquier contradicción):
  - Página completa de dos columnas, solo para el rol `CLIENT`, dentro de `DashboardLayout`: a la izquierda "Medio de pago" (dos tarjetas seleccionables: tarjeta y billetera virtual) y a la derecha "Detalle del pago" (fija en escritorio; una sola columna con el resumen arriba en 991 px o menos).
  - Obtiene del servidor el costo de visita a cobrar y la cotización particular a mostrar; ninguno se edita ni se envía en el request de pago. La pantalla también muestra el aviso de entorno de pruebas, la leyenda de retención y las cotizaciones restantes que pasarán a rechazadas.
  - Método tarjeta: tarjeta visual en verde de marca que se actualiza al escribir, formulario validado ("Requerido", "16 dígitos", "Formato MM/AA", "Mes inválido", "Tarjeta vencida", "Nombre muy corto", "3 dígitos") y chips `APRO`/`OTHE`/`FUND`.
  - Billetera virtual: pantalla propia con saldo remoto, recargas validadas y botón "Pagar con billetera virtual", además del enlace "← Volver a los medios de pago".
  - Botón principal deshabilitado mientras envía ("Procesando pago...") y "Reintentar" ante un resultado incierto.
  - Modal de error con título y mensaje específico ante cada código (402 saldo, 402 emisor, 409 en progreso, `QUOTATION_CONFLICT` con acción para volver y actualizar, etc.).
  - Accesibilidad de teclado y foco en toda la página; sin clases azules.
- **Historial de Pagos del Cliente (`ClientPaymentsPage` / `/mis-pagos`)**:
  - Estado de carga (skeleton).
  - Estado de error con botón "Reintentar".
  - Estado vacío instructivo.
  - Lista de pagos con formateo de importes y fechas, paginador interactivo y descarga de PDF.
- **Detalle de Pago del Cliente (`ClientPaymentDetailPage` / `/mis-pagos/:id`)**:
  - Renderizado exclusivo de `grossAmount` (sin mostrar comisión ni monto neto).
  - Línea de tiempo completa.
  - Visualización de ventana de 48 hs (`releaseDueAt`) cuando está en `PENDING_RELEASE`.
  - Visualización de banner "En reclamo" cuando `hasOpenDispute` es verdadero.
  - Estado 404 no encontrado.
- **Panel de Confirmación de Solicitud (`SolicitudConfirmationPanel`)**:
  - Consulta condicional de pago vía `GET /api/v1/clients/me/payments/{paymentId}` cuando `paymentId != null`.
  - En solicitud `COMPLETED` y pago `PENDING_RELEASE`: visualización de cuenta regresiva de 48 hs y botón "Iniciar reclamo" deshabilitado con texto "Próximamente".
  - En solicitud sin pago (`paymentId == null`): omisión de bloques de pago.
- **Gestión de Cuenta Bancaria del Profesional (`ProfessionalBankAccountPage` / `/mi-cuenta-bancaria`)**:
  - Formulario inicial vacío o pre-poblado.
  - Validación en cliente de longitud de CBU (22 dígitos) y Alias (6-20 chars).
  - Validación en cliente de CUIT mediante módulo 11.
  - Mapeo de errores de campo devueltos por el backend (`fields`).
  - Visualización de CUIT enmascarado tras guardar.
  - Notificación de liquidaciones transferidas (`transferredPendingCount`).
- **Listado de Liquidaciones del Profesional (`ProfessionalSettlementsPage` / `/mis-liquidaciones`)**:
  - Estados de carga, error y vacío.
  - Tabla de liquidaciones con desglose de comisión y neto.
  - Banner de advertencia si existen liquidaciones `PENDING_TRANSFER`.
- **Notificaciones (`NotificationsPage` y `NotificationBell`)**:
  - Visualización de `PAYMENT_SETTLED` y navegación a `/mis-liquidaciones`.
  - Visualización de `PAYMENT_BANK_ACCOUNT_REQUIRED` y navegación a `/mi-cuenta-bancaria`.

---

## Puntos de Integración en el Código Existente

1. **Flujo de Contratación (US 9 -> US 13)**:
   - `src/pages/ClientQuotationsPage.tsx`:
     - Reemplazar el uso de `AcceptQuotationDialog` y `useAcceptQuotation` por la navegación a la página de pago (`ClientCheckoutPage`) y `useAcceptAndPay`.
     - Actualizar el botón de acción de cada cotización de "Aceptar cotización" a "Contratar", que navega a `/solicitudes/:id/presupuestos/:quotationId/pago`.
     - Al aprobarse el pago, la página de pago vuelve a la lista (con el pago aprobado en el estado de navegación, nunca en la URL) y esta presenta el banner de éxito con el número de comprobante, acceso al chat ("Ir al chat") y enlace a "Ver comprobante" (`/mis-pagos/:id`).
   - `src/components/solicitudes/AcceptQuotationDialog.tsx`:
     - Se retiró. La contratación y el pago se resuelven en `ClientCheckoutPage` (página completa), con selección de medio simulado (`APRO`, `OTHE`, `FUND`, `WALLET`), aviso de entorno de pruebas y manejo de los códigos de rechazo y reintento con clave de idempotencia. El diálogo modal intermedio `AcceptAndPayDialog` quedó reemplazado por esta página (ver la fase "Rediseño del checkout" de `tasks.md`).
   - `src/hooks/useAcceptQuotation.ts`:
     - Se QUITA el hook `useAcceptQuotation.ts` y se sustituye por `useAcceptAndPay.ts`, gestionando la clave de idempotencia UUID v4 y los estados de error específicos.
   - `src/services/quotationService.ts` y `quotationService.mock.ts`:
     - Se QUITA el método histórico `accept()` de `quotationService` y su versión mock. La contratación pasa exclusivamente por `paymentService.acceptAndPay()`.
   - Tests de US 9 (`ClientQuotationsAcceptance.test.tsx`, `quotationService.test.ts`, `quotationService.mock.test.ts`):
     - Se eliminan los tests unitarios de `accept()` en `quotationService.test.ts` y `quotationService.mock.test.ts`.
     - Los tests de integración en `ClientQuotationsAcceptance.test.tsx` se reescriben para el flujo de la página de pago (`ClientCheckoutPage`) y `useAcceptAndPay`.

2. **Estados de Solicitud y Reglas de Edición/Cancelación (`CLOSED`)**:
   - `src/types/solicitud.ts`:
     - Agregar `'CLOSED'` al tipo `ServiceRequestStatus`:
       ```ts
       export type ServiceRequestStatus =
         | 'OPEN'
         | 'IN_QUOTATION'
         | 'HIRED'
         | 'COMPLETED'
         | 'CANCELLED'
         | 'CLOSED';
       ```
     - Agregar `readonly paymentId?: number | null;` a la interfaz `ServiceRequest`.
   - `src/types/professionalSolicitud.ts`:
     - Agregar `'CLOSED'` a `ProfessionalServiceRequestStatus`:
       ```ts
       export type ProfessionalServiceRequestStatus =
         | 'OPEN'
         | 'IN_QUOTATION'
         | 'HIRED'
         | 'COMPLETED'
         | 'CANCELLED'
         | 'CLOSED';
       ```
   - `src/utils/solicitudStatus.ts`:
     - Agregar `'CLOSED'` a `NON_EDITABLE_STATUSES` y a `NON_CANCELABLE_STATUSES`.
     - Actualizar `nonEditableReason(status)` para manejar `case 'CLOSED': return 'Esta solicitud está cerrada y no puede editarse.';`.
     - Actualizar `nonCancelableReason(status)` para manejar `case 'CLOSED': return 'No puede cancelarse: la solicitud ya fue completada y cerrada.';`.
     - Agregar a `STATUS_LABELS`: `CLOSED: 'Cerrado'`.
     - Agregar a `STATUS_BADGE_STYLES`: `CLOSED: 'bg-slate-200 text-slate-700'`.
   - `src/components/solicitudes/SolicitudSummaryHeader.tsx`:
     - Soporte para renderizar el badge de `CLOSED`.
   - `src/components/dashboard/ActiveJobsSection.tsx`:
     - No cambia: se verificó en el código que filtra exclusivamente por `HIRED` (`request.status === 'HIRED'` y `quotation.serviceRequest.status === 'HIRED'`), por lo que las solicitudes `CLOSED` y `COMPLETED` quedan excluidas de trabajos activos por diseño.
   - `src/pages/ClientSolicitudDetailPage.tsx`, `src/pages/MisSolicitudesPage.tsx` (ruta `/solicitudes`), `src/hooks/useClientSolicitudDetail.ts`:
     - Respetar el estado `CLOSED`, impidiendo edición y cancelación, y reflejando la conclusión final del servicio.

3. **Pantallas de US 11 y US 12 en dev**:
   - `src/components/solicitudes/SolicitudConfirmationPanel.tsx`:
     - Cuando la solicitud esté en `COMPLETED` y el pago en `PENDING_RELEASE` (obtenido a través de `paymentId`), exhibir la cuenta regresiva de la ventana de 48 hs de revisión.
     - El botón "Iniciar reclamo" permanece DESHABILITADO con el texto "Próximamente". No se llama a ningún endpoint de reclamo ni se despliega diálogo de asistencia alternativo (la resolución formal de disputas se desarrollará en US 15).
   - `src/components/solicitudes/CompleteServiceDialog.tsx` e `InitiateClaimDialog.tsx`:
     - Mantener intacto el flujo existente de la US 11 y 12.

4. **Notificaciones**:
   - `src/types/notification.ts`:
     - Incorporar los nuevos tipos en `NotificationType`:
       ```ts
       export type NotificationType =
         | 'QUOTATION_RECEIVED'
         | 'QUOTATION_ACCEPTED'
         | 'QUOTATION_REJECTED'
         | 'CHAT_MESSAGE'
         | 'SERVICE_REQUEST_OFFER'
         | 'PAYMENT_SETTLED'
         | 'PAYMENT_BANK_ACCOUNT_REQUIRED';
       ```
   - `src/utils/notifications.ts`:
     - Extender `notificationDestination(notification, role)`:
       - Si `notification.type === 'PAYMENT_SETTLED'`: retornar `/mis-liquidaciones`.
       - Si `notification.type === 'PAYMENT_BANK_ACCOUNT_REQUIRED'`: retornar `/mi-cuenta-bancaria`.

5. **Navegación y Rutas**:
   - `src/constants/routes.ts`:
     - Definir:
       - `CLIENT_PAYMENTS_PATH = '/mis-pagos'`
       - `clientPaymentDetailPath = (id: number) => '/mis-pagos/' + id`
       - `PROFESSIONAL_SETTLEMENTS_PATH = '/mis-liquidaciones'`
       - `PROFESSIONAL_BANK_ACCOUNT_PATH = '/mi-cuenta-bancaria'`
   - `src/App.tsx`:
     - Registrar las nuevas rutas bajo `ProtectedRoute` con `allowedRoles`:
       - `/mis-pagos` y `/mis-pagos/:id` (`allowedRoles={['CLIENT']}`).
       - `/mis-liquidaciones` y `/mi-cuenta-bancaria` (`allowedRoles={['PROFESSIONAL']}`).
   - `src/components/layout/DashboardLayout.tsx`:
     - Incorporar enlaces e iconos condicionales según el rol activo (ícono de pagos en verde para clientes, ícono de liquidaciones y cuenta bancaria en azul para profesionales).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de las contrataciones confirmadas por el cliente a través de la plataforma transicionan de manera atómica a estado con fondos retenidos (`RETAINED`) generando su respectivo número de comprobante digital.
- **SC-002**: El tiempo medio para completar el flujo de selección de medio de pago simulado y confirmación de la orden es inferior a 45 segundos para el cliente.
- **SC-003**: Cero incidencias de cobro duplicado o transacciones redundantes ante dobles clics o pérdidas momentáneas de conectividad, gracias al uso estricto de la clave de idempotencia y el bloqueo de reenvíos en la interfaz.
- **SC-004**: Los profesionales pueden registrar o actualizar su CBU o Alias bancario en menos de 2 minutos, recibiendo validación sintáctica inmediata en el cliente antes de despachar la petición.
- **SC-005**: El 100% de las solicitudes que transicionan al estado `CLOSED` impiden de forma absoluta cualquier acción de edición o cancelación en la interfaz de usuario.
- **SC-006**: Todos los comprobantes digitales en PDF pueden ser descargados de forma segura mediante peticiones autenticadas sin que existan URLs públicas expuestas.
- **SC-007**: El 100% de las pantallas y componentes desarrollados mantienen fidelidad visual con el sistema de diseño existente, cumpliendo con la separación estricta de colores por rol (verde para Cliente, azul para Profesional, gris pizarra para estados neutros/cerrados) y logrando cero regresiones en los 1999 tests existentes de la suite.

---

## Assumptions

- **Entorno de pruebas y pasarela simulada**: Dado que la plataforma opera con fines académicos y de prueba en esta fase, no se realiza integración con pasarelas reales (como Mercado Pago o Stripe) ni se almacenan números de tarjeta ni datos PCI. Toda la simulación se canaliza mediante los códigos predefinidos por el backend (`APRO`, `FUND`, `OTHE`, `WALLET`).
- **Comisión de la plataforma**: La comisión inicial del sistema es del 10% y el cálculo de la misma es responsabilidad exclusiva del backend. El frontend actúa como consumidor transparente mostrando los valores calculados que devuelve la API (`commissionRate`, `commissionAmount`, `netAmount`) exclusivamente al profesional.
- **Ventana de liberación de 48 hs**: La duración de la ventana y el cálculo de su vencimiento (`releaseDueAt`) provienen exclusivamente del backend. El frontend únicamente calcula el tiempo restante relativo respecto al reloj local y formatea la fecha en la zona horaria oficial `America/Argentina/Buenos_Aires`.
- **Autenticación y tokens**: Todas las peticiones a los endpoints bajo `/api/v1/clients/me/**` y `/api/v1/professionals/me/**` asumen la presencia de un token Bearer JWT válido en la sesión de `localStorage` (`al_toque_session`).
- **Resolución formal de disputas (US 15)**: El flujo exhaustivo de apertura de disputas complejas y mediación administrativa forma parte de una historia posterior (US 15). En la presente historia (US 13) se garantiza la visibilidad de los estados de reclamo (`hasOpenDispute`) para el cliente y el botón "Iniciar reclamo" deshabilitado con "Próximamente" durante la ventana de retención.

---

## Decisiones Tomadas

A continuación se registran las 10 decisiones de producto, arquitectura y diseño resueltas por el equipo para esta especificación:

1. **Navegación**: Rutas propias dedicadas `/mis-pagos` y `/mis-pagos/:id` (cliente) y `/mis-liquidaciones` (profesional), con ítem en el menú de `DashboardLayout` según el rol activo.  
   *Justificación: Otorga acceso directo y estructurado a los módulos financieros respetando la segmentación por rol sin sobrecargar otras pantallas.*

2. **Pasarela simulada**: Página de pago completa de dos columnas (`ClientCheckoutPage`, ruta `/solicitudes/:id/presupuestos/:quotationId/pago`), con tarjeta visual, formulario validado, chips `APRO`/`OTHE`/`FUND` y pantalla propia de billetera virtual con saldo consultado al backend y recarga simulada. Reemplaza al diálogo modal `AcceptAndPayDialog` de la versión inicial.
   *Justificación: Es la experiencia de pago del sistema de turnos (página completa con métodos como tarjetas seleccionables y resumen lateral), que el equipo y los clientes ya conocen; una página con ruta propia da espacio para el formulario, la tarjeta visual y el resumen sin comprimirlos en un modal, y mantiene estable la clave de idempotencia durante todo el intento. Los datos de tarjeta son decorativos y nunca salen del navegador (ver FR-002). Decidido por Mailen; diseño en `DISENO-CHECKOUT-ALTOQUE.md`.*

3. **Visualización de comprobante**: Resumen en pantalla en el detalle del pago (`/mis-pagos/:id`) más botón de descarga del archivo PDF autenticado.  
   *Justificación: Permite una consulta inmediata en cualquier dispositivo y brinda respaldo documental oficial descargable cuando se requiera.*

4. **Sección Trabajos Activos (`ActiveJobsSection`)**: No cambia y sigue filtrando exclusivamente solicitudes en estado `HIRED` (verificado en el código fuente de `ActiveJobsSection.tsx`).  
   *Justificación: La sección representa trabajos activamente en ejecución; las órdenes concluidas (`COMPLETED`) o cerradas (`CLOSED`) se consultan en el historial general.*

5. **Cuenta bancaria del profesional**: Ruta propia `/mi-cuenta-bancaria`, con enlace accesible desde liquidaciones, desde editar perfil y desde la notificación `PAYMENT_BANK_ACCOUNT_REQUIRED`.  
   *Justificación: Centraliza la configuración y consulta del CBU/Alias en un punto único y navegable desde todos los disparadores pertinentes.*

6. **Reclamo durante la ventana (solicitud `COMPLETED`, pago `PENDING_RELEASE`)**: Se exhibe la cuenta regresiva de la ventana de 48 hs y el botón "Iniciar reclamo" permanece DESHABILITADO con el texto "Próximamente" (sin invocar ningún endpoint ni inventar canales o diálogos de soporte alternativos).  
   *Justificación: El endpoint de US 12 requiere estado `HIRED` y la resolución formal de disputas post-servicio será provista por la US 15.*

7. **Visibilidad de montos para el cliente**: El cliente visualiza el costo de visita pagado (`grossAmount`) y, en la propuesta, el presupuesto particular de trabajo (`quotation.amount`) por separado. Los campos `commissionRate`, `commissionAmount` y `netAmount` se exhiben exclusivamente al profesional en sus liquidaciones.
   *Justificación: La comisión de AlToque es una deducción interna sobre los honorarios del profesional y no concierne al desglose del cliente.*

8. **Destino de métodos legados de aceptación (US 9)**: Se QUITA `quotationService.accept`, su mock en `quotationService.mock.ts`, el hook `useAcceptQuotation` y los tests de la US 9 que dependen de ellos; las pruebas de `ClientQuotationsAcceptance` se reescriben para el nuevo flujo atómico de pago.  
   *Justificación: El endpoint histórico es rechazado por el backend con 409 y conservar código en desuso genera deuda técnica innecesaria.*

9. **Etiquetas de estado de solicitud**: Se mantienen las etiquetas actuales consolidadas en `STATUS_LABELS` (`HIRED`: "Con cotización aceptada", `COMPLETED`: "Completada") y se añade `CLOSED`: "Cerrado".  
   *Justificación: Garantiza la estabilidad semántica de la aplicación y previene regresiones en las suites de pruebas existentes.*

10. **Navegación post-pago**: El usuario permanece en la vista de cotizaciones con un banner superior de éxito, visualización del número de comprobante, refresco automático de los listados y dos acciones claras: "Ir al chat" y "Ver comprobante" (`/mis-pagos/:id`).  
    *Justificación: Proporciona confirmación inmediata de la operación y otorga libertad de elegir entre coordinar el trabajo o revisar el comprobante.*

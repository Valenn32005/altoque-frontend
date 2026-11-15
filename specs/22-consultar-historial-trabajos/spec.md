# Feature Specification: US 22 — Consultar Historial de Trabajos y Liquidaciones

**Feature Branch**: `feature/us-22-historial-trabajo`

**Created**: 2026-11-13

**Status**: Draft

**Input**: User description: "US 22 - Consultar historial de trabajos
En curso
1
Description

Descripción:
COMO Profesional
QUIERO consultar mi historial de trabajos
PARA dar seguimiento a los servicios realizados y acceder directamente al detalle de su liquidación financiera.

Criterios de Aceptación:
Listado e Historial de Trabajos:
El profesional puede visualizar un listado con el historial de sus trabajos filtrados únicamente por dos estados: En curso (IN_PROGRESS) y Completados (COMPLETED).
Cada tarjeta/ítem del listado muestra la información principal del servicio asociado: título/descripción del trabajo, cliente y fecha.
Acceso Directo a Liquidaciones:
Cada trabajo listado en el historial incluye un botón de acción directo hacia el Apartado de Liquidaciones específico de ese servicio.
Detalle Financiero en Liquidaciones:
Al hacer clic en el botón de liquidación desde el historial, el profesional es redirigido a la sección de liquidaciones donde podrá consultar:
El monto cobrado/liquidado por la visita técnica (si aplicó).
El monto total cobrado al final tras la conclusión del servicio (en caso de estar completado).
Filtros de Búsqueda:
El profesional puede filtrar la lista de trabajos del historial por rango o período de tiempo., ademas en mi escritorio estan los prototipos a seguir us-22-1.png hasta us-22-10.png"

## User Scenarios & Testing *(mandatory)*

> **Enmienda (2026-11-15)** — User input: "Ok un cambio tanto en el front como en el back, solo vamos a filtrar por trabajos terminados y no por trabajos en progreso, y ademas para el cliente hay que agregar el historial de trabajos terminados para clientes". Desde esta enmienda: el historial del profesional lista únicamente trabajos Completados (sin pestaña "En curso") y se agrega el historial de trabajos terminados para clientes (User Story 5).
>
> **Enmienda 2 (2026-11-15)** — User input: "cuando un trabajo esta finalizado pero todavia no cobro pq hay un tiempo para que se libere el pago, cuando se libera ese pago se refleja bien el monto cobrado total?". Al liberarse el pago, el backend marca la solicitud como `CLOSED`; el historial y la liquidación deben seguir mostrándola. Desde esta enmienda: el historial (profesional y cliente) lista trabajos `Completado` (pago pendiente de liberar) y `Pagado` (CLOSED, pago ya liberado), con badge diferenciado, y la vista de liquidación es accesible para `CLOSED` mostrando el monto cobrado total.
>
> **Enmienda 3 (2026-11-15)** — User input: "Es mucho trabajo poner lo de pago pendiente de liberacion? Si hacelo". Mientras el pago está retenido, la liquidación muestra `$ 0` sin explicar la causa. Desde esta enmienda: la vista de liquidación muestra la leyenda "Pago pendiente de liberación" (con la aclaración de acreditación automática) cuando el trabajo está completado y el pago aún no se liberó, apoyándose en el nuevo campo `paymentStatus` del backend.

### User Story 1 - Listado de Trabajos Completados (Priority: P1) *(enmendada 2026-11-15)*

Como Profesional autenticado, quiero consultar una vista con el historial de mis trabajos terminados, para realizar un seguimiento ágil y claro de los servicios finalizados.

**Why this priority**: Es la funcionalidad troncal y punto de entrada para que el profesional tenga visibilidad integral de su actividad operativa en la plataforma.

**Enmienda 2026-11-15**: "solo vamos a filtrar por trabajos terminados y no por trabajos en progreso". La vista ya no presenta pestañas ni trabajos En curso: lista únicamente trabajos Completados. **Enmienda 2, 2026-11-15**: además lista los trabajos `Pagado` (CLOSED, pago ya liberado), que antes desaparecían del historial al acreditarse el pago.

**Independent Test**:
- Puede probarse navegando a la sección de historial de trabajos con una sesión de profesional activa, comprobando que se listan únicamente los trabajos completados con sus datos clave (título, descripción, cliente, fecha e identificador `#SRV-...`), con su contador y el filtro por período.

**Acceptance Scenarios**:

1. **Given** un profesional con trabajos registrados en estado en curso, completado y pagado (CLOSED), **When** accede a la sección "Historial de trabajos", **Then** el sistema presenta un listado únicamente con los trabajos en estado Completado y Pagado, con la cantidad correspondiente (ej. `3 trabajos completados`), y ningún trabajo En curso aparece. *(Enmienda 2, 2026-11-15)*
2. **Given** el profesional en el historial de trabajos, **When** visualiza la lista, **Then** cada tarjeta de trabajo exhibe: badge de estado (`Completado` para COMPLETED o `Pagado` para CLOSED), identificador único del servicio (ej. `#SRV-2072`), título del trabajo, descripción resumida del servicio, nombre del cliente solicitante, fecha asociada y el botón de acción "Ver liquidación →". *(Enmienda 2, 2026-11-15)*
3. **Given** el profesional en el historial de trabajos, **When** observa el panel lateral de resumen ("Tu actividad, al día"), **Then** visualiza el consolidado del período actual (cantidad de trabajos completados) y dispone de una acción para "Actualizar historial".

---

### User Story 2 - Consulta del Detalle Financiero de Liquidación por Servicio (Priority: P1)

Como Profesional autenticado, quiero pulsar en "Ver liquidación →" desde cualquier tarjeta de trabajo del historial para acceder al apartado de liquidación individual de ese servicio, para conocer con exactitud lo cobrado por la visita técnica y el cobro final al concluir el trabajo.

**Why this priority**: Cumple con el requerimiento crítico de transparencia financiera, permitiendo al trabajador verificar los cobros específicos de cada servicio sin mezclar importes con otros trabajos.

**Independent Test**:
- Puede probarse seleccionando "Ver liquidación →" tanto en un trabajo "En curso" como en uno "Completado" (con y sin visita técnica arancelada), verificando que la pantalla de liquidación presenta el encabezado con el total cobrado, el desglose correspondiente, el resumen lateral del servicio y el botón para volver al historial.

**Acceptance Scenarios**:

1. **Given** un profesional en el historial de trabajos que visualiza un trabajo **Completado**, **When** presiona "Ver liquidación →", **Then** el sistema lo redirige a la vista de "Liquidación del servicio" mostrando:
   - Bloque principal "TOTAL COBRADO POR EL SERVICIO" con el importe final acumulado en pesos argentinos (`$ XX.XXX`), divisa (`ARS`) y badge informativo `✓ Servicio completado · Importes cobrados`.
   - Bloque "Desglose de la liquidación" con el detalle de "Visita técnica" (monto cobrado y fecha, o bien `$ 0` con la aclaración `"No aplicó una visita técnica arancelada"`) y el "Monto cobrado al concluir" (monto final y fecha de cobro).
   - Nota explicativa: `"Total cobrado = visita técnica + cobro al concluir."`
2. **Given** un profesional en el historial de trabajos que visualiza un trabajo **En curso**, **When** presiona "Ver liquidación →", **Then** el sistema lo redirige a la vista de "Liquidación del servicio" mostrando:
   - Bloque principal "TOTAL COBRADO HASTA EL MOMENTO" con el importe percibido hasta el momento y el badge `• En curso · Aún no hay cobro de cierre`.
   - Bloque "Desglose de la liquidación" con el valor de la visita técnica si aplicó (o `$ 0` si no fue arancelada) y el ítem "Monto cobrado al concluir" en estado `"Pendiente de finalización"` con el texto aclaratorio `"El importe se mostrará cuando se complete el servicio."`
   - Nota explicativa: `"El total actual incluye únicamente cobros ya realizados."`
3. **Given** el profesional consultando la liquidación de cualquier servicio, **When** revisa el panel lateral, **Then** encuentra la tarjeta de contexto con el estado, título, identificador `#SRV-...`, descripción, cliente y fecha del servicio, junto con una tarjeta informativa que aclara que el detalle refleja únicamente los importes de ese trabajo puntual.
4. **Given** el profesional en la pantalla de liquidación, **When** hace clic en el botón "Volver al historial", **Then** regresa al listado de trabajos conservando la pestaña de estado y el período que tenía seleccionados previamente.

---

### User Story 3 - Filtrado por Rango o Período de Tiempo (Priority: P2)

Como Profesional autenticado, quiero filtrar la lista de trabajos por período (mes actual o un rango de fechas personalizado con inicio y fin), para auditar y consultar mis servicios realizados en intervalos de tiempo determinados.

**Why this priority**: Facilita la localización de trabajos pasados, liquidaciones históricas y análisis de ingresos en períodos contables o meses específicos.

**Independent Test**:
- Puede probarse haciendo clic en "Cambiar período" en la barra de filtros del historial, seleccionando "Este mes" o "Rango personalizado" con fechas "Desde" y "Hasta", aplicando el filtro y comprobando que el listado, los contadores y las tarjetas reflejan exclusivamente los servicios comprendidos en dicho rango.

**Acceptance Scenarios**:

1. **Given** un profesional en el historial de trabajos, **When** hace clic en "Cambiar período", **Then** se despliega la interfaz de selección de período ("¿Qué período querés consultar?") informando que el filtro se aplicará al estado seleccionado, con las opciones "Este mes · [Nombre del mes y año]" y "Rango personalizado".
2. **Given** el profesional que selecciona la opción "Rango personalizado", **When** ingresa una fecha "Desde" y una fecha "Hasta" válidas y pulsa "Aplicar período", **Then** el sistema filtra los trabajos mostrados, actualiza el indicador superior de período activo (ej. `1 oct – 31 oct 2026`) y ajusta las cantidades de las pestañas a los registros comprendidos en dicho intervalo.
3. **Given** el profesional en la interfaz de filtrado por período, **When** presiona el botón "Cancelar", **Then** se cancela la acción y se regresa al historial manteniendo intacto el período previamente establecido.

---

### User Story 4 - Visualización de Estados Vacíos, Errores y Acceso Seguro (Priority: P3)

Como Profesional autenticado, quiero recibir información clara y acciones de recuperación cuando no existan trabajos bajo los filtros seleccionados o ante problemas de conexión, para poder restablecer la búsqueda o reintentar sin perder contexto.

**Why this priority**: Garantiza una experiencia de usuario robusta ante situaciones límite, errores de red y filtros sin coincidencias, evitando estados confusos o bloqueantes.

**Independent Test**:
- Puede probarse estableciendo un rango de fechas sin trabajos y simulando fallos de red en la carga, verificando que se muestran los mensajes explicativos y botones de recuperación ("Restablecer este mes", "Cambiar período", "Reintentar").

**Acceptance Scenarios**:

1. **Given** un profesional que aplica un filtro de período bajo el cual no existen trabajos completados, **When** consulta el historial, **Then** el sistema presenta una vista vacía amigable con el título `"No hay trabajos en este período"`, un texto explicativo invitando a probar otro período o volver al mes actual, y dos botones directos: `"Restablecer este mes"` y `"Cambiar período"`.
2. **Given** el profesional en el estado vacío por período, **When** pulsa en `"Restablecer este mes"`, **Then** el sistema reconfigura el filtro con el mes en curso y recarga automáticamente los trabajos de dicho mes.
3. **Given** una falla de conectividad o indisponibilidad temporal del servicio al cargar el historial, **When** se produce el error, **Then** la pantalla exhibe el mensaje `"No pudimos cargar tu historial"` explicando que se conserva el estado y período elegido, y ofrece un botón `"Reintentar"` que reintenta la consulta sin recargar toda la aplicación.
4. **Given** un usuario que no ha iniciado sesión o cuya cuenta posee únicamente el rol Cliente, **When** intenta ingresar a la ruta del historial de trabajos o liquidación del profesional, **Then** el sistema intercepta el acceso redirigiendo a la pantalla de inicio de sesión o al panel principal según corresponda.

---

### User Story 5 - Historial de Trabajos Terminados del Cliente (Priority: P1) *(agregada 2026-11-15)*

Como Cliente autenticado, quiero consultar el historial de mis trabajos terminados, para revisar los servicios que contraté y que ya finalizaron, y acceder al detalle de pago de cada uno.

**Why this priority**: Espeja para el cliente la visibilidad operativa que el profesional obtiene con US 22; sin ella el cliente no tiene un histórico de trabajos concluidos.

**Independent Test**:
- Puede probarse navegando a la sección de historial de trabajos con una sesión de cliente activa, comprobando que se listan únicamente las solicitudes propias en estado Completado con sus datos clave (título, descripción, profesional, fecha) y acción directa al detalle de pago.

**Acceptance Scenarios**:

1. **Given** un cliente con solicitudes en estados en curso, completado y pagado (CLOSED), **When** accede al historial de trabajos, **Then** el sistema lista únicamente sus solicitudes en estado Completado y Pagado con el contador correspondiente (ej. `2 trabajos completados`), y ninguna solicitud En curso aparece. *(Enmienda 2, 2026-11-15)*
2. **Given** el cliente en el historial, **When** visualiza la lista, **Then** cada tarjeta exhibe: badge `Completado`, identificador del servicio (ej. `#SRV-2072`), título, descripción resumida, nombre del profesional que realizó el trabajo y fecha.
3. **Given** el cliente en el historial, **When** presiona la acción de una tarjeta, **Then** el sistema lo redirige al detalle de pago de ese trabajo (análogo al "Ver liquidación →" del profesional).
4. **Given** un cliente autenticado, **When** consulta el historial, **Then** no visualiza solicitudes de otros clientes ni solicitudes en otros estados.
5. **Given** el cliente en el historial, **When** filtra por período (Este mes o rango personalizado), **Then** el listado, el contador y las tarjetas reflejan solo los trabajos comprendidos en el rango.

### Edge Cases

- **Trabajo completado sin visita técnica arancelada**: El monto total cobrado coincide exactamente con el monto cobrado al concluir el trabajo, y el renglón de visita técnica muestra `$ 0` con la leyenda explicativa. *(Enmienda 2026-11-15: la vista de liquidación solo se alcanza desde trabajos completados)*
- **Rango de fechas invertido o incompleto**: Si el profesional ingresa una fecha `"Hasta"` cronológicamente anterior a la fecha `"Desde"`, o deja campos incompletos, el sistema debe impedir la aplicación del filtro y señalar la corrección requerida.
- **Profesional sin ningún trabajo registrado**: Si el profesional es nuevo y no tiene ningún trabajo completado, la vista debe indicar claramente la ausencia de trabajos históricos sin errores de cálculo ni contadores negativos. *(Enmienda 2026-11-15)*
- **Acceso directo a la liquidación de un servicio ajeno o inexistente**: Si un profesional intenta ingresar por URL a la liquidación de un servicio que no le pertenece o no existe, el sistema debe mostrar un mensaje de acceso denegado o no encontrado con un enlace para volver a su historial.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE ofrecer una vista de "Historial de trabajos" accesible exclusivamente para usuarios autenticados con rol Profesional.
- **FR-002**: La vista de historial DEBE listar únicamente los trabajos terminados: `Completado` (`COMPLETED`, pago pendiente de liberar) y `Pagado` (`CLOSED`, pago ya liberado); los trabajos En curso (`HIRED`) no se muestran. *(Enmiendas 2026-11-15)*
- **FR-003**: El encabezado de la vista DEBE mostrar la cantidad de trabajos completados encontrados para el período actual (ej. `3 trabajos completados`). *(Enmienda 2026-11-15)*
- **FR-004**: Cada tarjeta de trabajo en el listado DEBE mostrar:
  - Badge visual identificador del estado actual (`Completado` o `Pagado`). *(Enmiendas 2026-11-15)*
  - Código identificador del servicio (formato `#SRV-XXXX`).
  - Título o nombre del servicio.
  - Descripción breve o alcance de la tarea.
  - Nombre del cliente solicitante.
  - Fecha del servicio.
  - Botón de acción destacado "Ver liquidación →".
- **FR-005**: Al hacer clic en "Ver liquidación →", el sistema DEBE navegar a la vista de "Liquidación del servicio" correspondiente al servicio seleccionado.
- **FR-006**: La vista de liquidación DEBE mostrar un encabezado con el monto consolidado del servicio: título `"TOTAL COBRADO POR EL SERVICIO"`, monto total en ARS y etiqueta `"✓ Servicio completado · Importes cobrados"`. *(Enmienda 2026-11-15: la vista solo se alcanza desde trabajos completados)*
- **FR-007**: La vista de liquidación DEBE detallar el desglose de cobros en dos conceptos:
  - **Visita técnica**: monto liquidado por la visita y su fecha de cobro; si no aplicó visita arancelada, debe mostrar `$ 0` y el texto `"No aplicó una visita técnica arancelada"`.
  - **Monto cobrado al concluir**: muestra el monto final cobrado y su fecha. *(Enmienda 2026-11-15)*
- **FR-008**: La vista de liquidación DEBE incluir un panel lateral con los datos contextuales del servicio (badge de estado, título, ID `#SRV-...`, descripción, cliente y fecha) y una tarjeta recordatoria de que la liquidación visualizada es específica de ese servicio.
- **FR-009**: La vista de liquidación DEBE proveer un botón "Volver al historial" que retorne al listado conservando el período seleccionado previamente. *(Enmienda 2026-11-15: ya no hay pestaña de estado)*
- **FR-010**: El sistema DEBE permitir filtrar la lista de trabajos por período temporal, soportando:
  - Período predeterminado del mes en curso (`Este mes`).
  - Período personalizado mediante selección de fecha de inicio (`Desde`) y fecha de fin (`Hasta`).
- **FR-011**: La barra de filtros superior DEBE exhibir visiblemente el rango de fechas activo (ej. `1 nov – 30 nov 2026`) junto al botón `"Cambiar período"`.
- **FR-012**: Cuando no existan trabajos para el período o estado seleccionado, el sistema DEBE mostrar un estado vacío con opciones para `"Restablecer este mes"` y `"Cambiar período"`.
- **FR-013**: Ante fallos en la obtención de datos, el sistema DEBE mostrar un estado de error con el botón `"Reintentar"`, preservando el estado y período seleccionados por el usuario.
- **FR-014**: La barra lateral del historial DEBE mostrar una tarjeta informativa de resumen mensual (`Tu actividad, al día`) con el recuento de trabajos y el botón `"Actualizar historial"`.
- **FR-015**: El sistema DEBE ofrecer una vista de "Historial de trabajos" para el Cliente autenticado, que liste únicamente sus propias solicitudes en estado Completado. *(Enmienda 2026-11-15)*
- **FR-016**: Cada tarjeta del historial del cliente DEBE mostrar: badge (`Completado` para COMPLETED o `Pagado` para CLOSED), código del servicio (formato `#SRV-XXXX`), título, descripción breve, nombre del profesional que realizó el trabajo y fecha. *(Enmiendas 2026-11-15)*
- **FR-017**: Cada tarjeta del historial del cliente DEBE incluir una acción directa hacia el detalle de pago de ese trabajo. *(Enmienda 2026-11-15)*
- **FR-018**: El historial del cliente DEBE soportar el filtro por período temporal (mes en curso o rango personalizado), igual que el historial del profesional. *(Enmienda 2026-11-15)*
- **FR-019**: El sistema DEBE garantizar que un Cliente solo consulte sus propios trabajos terminados. *(Enmienda 2026-11-15)*
- **FR-020**: Cuando no existan trabajos completados para el período, el historial del cliente DEBE mostrar el estado vacío con `"Restablecer este mes"` y `"Cambiar período"`; ante fallos, el estado de error con `"Reintentar"` preservando el período elegido. *(Enmienda 2026-11-15)*
- **FR-021**: Cuando el trabajo está completado y el pago aún no se liberó (`paymentStatus` `RETAINED`/`PENDING_RELEASE`), la vista de liquidación DEBE mostrar la leyenda `"Pago pendiente de liberación"` con la aclaración de acreditación automática, en lugar de un `$ 0` sin contexto. *(Enmienda 3, 2026-11-15)*

### Key Entities

- **Trabajo del Historial (ProfessionalJobItem)**: Representa un servicio completado por el profesional. Atributos: identificador del servicio (`id`, código `serviceCode` ej. `#SRV-2072`), título del trabajo (`title`), descripción (`description`), datos del cliente (`clientName`), fecha del servicio (`serviceDate`), estado del trabajo (`status`: `COMPLETED`), e identificador de liquidación asociado. *(Enmienda 2026-11-15: solo trabajos completados)*
- **Liquidación de Servicio (ServiceSettlementDetail)**: Detalle financiero exclusivo del servicio. Atributos: identificador (`id`), identificador del servicio asociado (`serviceId`), estado del servicio (`status`), monto total cobrado (`totalAmount`), divisa (`currency`), desglose de visita técnica (`technicalVisit`: `applied`, `amount`, `chargedDate`), desglose de cobro al concluir (`finalPayment`: `status` [cobrado | pendiente], `amount`, `chargedDate`), y resumen contextual del servicio (`serviceSummary`).
- **Filtro de Período (DatePeriodFilter)**: Configuración temporal para acotar el historial. Atributos: tipo (`current_month` | `custom_range`), fecha de inicio (`startDate`), fecha de fin (`endDate`), y etiqueta legible (`label` ej. `"1 nov – 30 nov 2026"`).
- **Trabajo Terminado del Cliente (ClientWorkHistoryItem)** *(Enmienda 2026-11-15)*: Solicitud propia del cliente en estado Completado. Atributos: identificador del servicio, título (`title`), descripción (`description`), nombre del profesional (`professionalName`), fecha del servicio (`serviceDate`), estado (`status`: `COMPLETED`) e identificador del pago asociado (`paymentId`) para el acceso directo al detalle de pago.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El profesional accede al listado de trabajos completados y visualiza título, descripción, cliente, fecha, código `#SRV-...` y contador con una actualización visual inmediata en menos de 1 segundo. *(Enmienda 2026-11-15: la vista ya no alterna pestañas)*
- **SC-002**: El 100% de los trabajos listados muestran de manera precisa y legible el título, descripción, cliente, fecha, código `#SRV-...` y el botón de acceso directo a la liquidación.
- **SC-003**: Al hacer clic en "Ver liquidación →", el profesional visualiza la pantalla de liquidación correspondiente en un solo paso, con el desglose exacto de visita técnica y monto al concluir según el estado del trabajo.
- **SC-004**: El profesional puede configurar y aplicar un rango de fechas personalizado y obtener los resultados filtrados en menos de 2 segundos.
- **SC-005**: Ante un período sin registros, el 100% de los usuarios visualizan un mensaje explicativo con un botón directo para restablecer el mes actual en un solo clic.
- **SC-006**: Si ocurre una interrupción de red, el sistema conserva el estado y rango de fechas elegido y permite reintentar la carga con una tasa de recuperación del 100% una vez restablecida la conexión.
- **SC-007**: Los usuarios sin autenticar o con rol Cliente tienen un 0% de acceso a las vistas de historial y liquidación de servicios del profesional.
- **SC-008**: El cliente accede a su historial de trabajos terminados y visualiza únicamente sus trabajos completados con profesional, fecha y acceso al detalle de pago en un solo paso. *(Enmienda 2026-11-15)*

## Assumptions

- El profesional dispone de una cuenta verificada con rol `PROFESSIONAL` y sesión activa en la aplicación.
- Las solicitudes de servicio que se visualizan en el historial corresponden a contratos formalizados (en ejecución o completados) asignados al profesional autenticado.
- Las fechas y montos financieros provienen de las órdenes de pago y liquidaciones gestionadas por la plataforma, utilizando el Peso Argentino (`ARS`) como moneda de curso legal.
- La navegación y estilos visuales se acoplan a los lineamientos del sistema de diseño AlToque (`brand-*`, `DashboardLayout`, tarjetas y paleta de colores de referencia expuesta en los prototipos `us-22-1.png` a `us-22-10.png`).
- Las visitas técnicas pueden no haber aplicado o tener un arancel de `$ 0`, caso contemplado expresamente en la interfaz de liquidación.
- *(Enmienda 2026-11-15)* El historial del profesional y el del cliente listan únicamente trabajos Completados; los trabajos En curso quedan fuera del alcance de ambas vistas.
- *(Enmienda 2026-11-15)* La acción de la tarjeta del cliente navega al detalle de pago del trabajo (`/mis-pagos/:paymentId`), análoga al "Ver liquidación →" del profesional; se asume que todo trabajo completado tiene un pago asociado con su identificador disponible en el ítem del historial.

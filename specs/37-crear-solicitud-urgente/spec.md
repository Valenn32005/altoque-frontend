# Feature Specification: Creación de Solicitud de Servicio Urgente (US 37)

**Feature Branch**: `feature/us-37-Creacion-de-solicitudes-urgentes`

**Created**: 2026-11-13

**Status**: Draft

**Input**: User description: "COMO Cliente QUIERO crear una solicitud de servicio marcada como urgente PARA recibir atención inmediata de profesionales disponibles en mi zona ante imprevistos críticos."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publicar una solicitud urgente desde un acceso dedicado (Priority: P1)

Como Cliente autenticado, quiero disponer en mi panel principal de un botón dedicado y visualmente diferenciado para crear una solicitud urgente, de modo que ante un imprevisto crítico llegue al formulario correcto en un solo paso y sin configuraciones adicionales.

**Why priority**: Es el punto de entrada de toda la historia. Sin un acceso claro y directo, el cliente con una urgencia real no descubre la funcionalidad y la propuesta de valor de atención inmediata queda inaccesible.

**Independent Test**: Un Cliente autenticado ingresa a su dashboard, identifica el botón "Crear solicitud urgente" separado del acceso convencional "Publicar una solicitud", hace clic y llega al formulario ya configurado en modo urgente, sin tener que activar ninguna casilla ni opción extra. Se completa y publica con éxito.

**Acceptance Scenarios**:

1. **Given** un Cliente autenticado en el dashboard, **When** observa la pantalla principal, **Then** ve un botón dedicado rotulado "Crear solicitud urgente" visualmente diferenciado de los accesos convencionales "Publicar una solicitud" (dashboard) o "Nueva solicitud" (menú), y ambos tipos de acceso coexisten sin reemplazarse.
2. **Given** un Cliente en el dashboard, **When** hace clic en el botón de solicitud urgente, **Then** se abre directamente el formulario de creación configurado en modo urgente, sin pasos intermedios y sin casillas o interruptores adicionales para activar la urgencia.
3. **Given** un Cliente en el formulario urgente, **When** revisa los campos de disponibilidad, **Then** el formulario no ofrece selección de fechas futuras ni rangos horarios y muestra la disponibilidad fijada automáticamente como "Lo antes posible", sin posibilidad de modificarla.
4. **Given** un Cliente que completa los datos obligatorios del formulario urgente, **When** confirma la publicación, **Then** la solicitud se crea marcada como urgente y el cliente accede a la pantalla de confirmación correspondiente.

---

### User Story 2 - Conocer costos y condiciones antes de publicar (Priority: P1)

Como Cliente, quiero ver antes de publicar un aviso claro sobre las tarifas diferenciadas por atención inmediata y la exigencia de pagar previamente la visita técnica, para decidir con transparencia y sin sorpresas de costo.

**Why priority**: La urgencia tiene implicancias económicas distintas de una solicitud programada. Ocultarlas o mostrarlas después de publicar genera reclamos, cancelaciones y pérdida de confianza, por lo que la advertencia debe preceder a la publicación.

**Independent Test**: Un Cliente abre el formulario urgente y verifica que el aviso de costos y condiciones está visible antes de enviar. Al intentar publicar, el sistema reitera las condiciones en una confirmación explícita y solo publica tras aceptarla.

**Acceptance Scenarios**:

1. **Given** un Cliente completando el formulario urgente, **When** se dispone a publicar, **Then** la interfaz muestra de forma destacada y en lenguaje claro que las solicitudes urgentes pueden tener tarifas diferenciadas por atención inmediata y que se requiere el pago previo de la visita técnica para confirmar el traslado del profesional.
2. **Given** un Cliente que ya completó el formulario urgente, **When** solicita publicar, **Then** el sistema presenta una confirmación final que reitera la condición de urgencia, el costo potencial y el pago previo requerido, y solo publica cuando el cliente confirma.
3. **Given** un Cliente que decide no continuar con la publicación urgente, **When** cancela la confirmación, **Then** la solicitud no se publica, no se envían alertas y los datos ingresados se conservan en el formulario para que pueda retomarlos o abandonar la pantalla.

---

### User Story 3 - Ver la solicitud publicada identificada como urgente (Priority: P2)

Como Cliente, quiero que mi solicitud publicada quede identificada con una insignia "Urgente" y disponibilidad inmediata, para reconocerla fácilmente y confirmar que fue registrada con la prioridad correcta.

**Why priority**: Da certeza inmediata sobre el resultado de la acción y permite al cliente distinguir sus pedidos urgentes del resto en el seguimiento posterior.

**Independent Test**: Tras publicar una solicitud urgente, la pantalla de confirmación, el listado "Mis solicitudes" y la vista de detalle muestran la solicitud con la insignia "Urgente" y la disponibilidad "Lo antes posible"; el feed del Profesional también la destaca como urgente.

**Acceptance Scenarios**:

1. **Given** un Cliente que confirma una solicitud urgente, **When** la publicación finaliza correctamente, **Then** la pantalla de confirmación identifica la solicitud como urgente y muestra su disponibilidad inmediata.
2. **Given** un Cliente con una solicitud urgente publicada, **When** consulta "Mis solicitudes", **Then** esa solicitud aparece con una insignia distintiva "Urgente" y su disponibilidad se muestra como "Lo antes posible".
3. **Given** un Cliente con una solicitud urgente publicada, **When** abre el detalle de esa solicitud, **Then** la vista de detalle reitera la insignia "Urgente" y la disponibilidad inmediata.
4. **Given** un Cliente con solicitudes urgentes y convencionales mezcladas, **When** revisa el listado, **Then** puede distinguir visualmente unas de otras sin ambigüedad y sin que la insignia dependa de abrir el detalle.
5. **Given** un Profesional elegible, **When** consulta su feed de solicitudes disponibles, **Then** la solicitud urgente aparece destacada con la insignia "Urgente".

---

### User Story 4 - Alertar a profesionales elegibles de la zona (Priority: P2)

Como Cliente, quiero que al publicar la urgencia el sistema avise en el momento a los profesionales verificados del oficio correspondiente que trabajan en mi zona cubierta, para maximizar la probabilidad de recibir una respuesta inmediata.

**Why priority**: Es el mecanismo que convierte la solicitud en atención real. Sin la alerta prioritaria, la marca de urgencia no produce ningún beneficio concreto para el cliente.

**Independent Test**: Con al menos un profesional verificado, del oficio solicitado, con urgencias activadas y dentro de su radio de cobertura, se publica una solicitud urgente desde el cliente y el profesional recibe la alerta en su panel en tiempo real, mientras que un profesional no elegible no la recibe.

**Acceptance Scenarios**:

1. **Given** una solicitud urgente publicada con un oficio determinado, **When** el sistema procesa la publicación, **Then** envía alertas en tiempo real a los profesionales verificados de ese oficio, activos, con urgencias habilitadas y dentro de su radio de cobertura.
2. **Given** una solicitud urgente publicada sin oficio determinado, **When** el sistema procesa la publicación, **Then** la alerta alcanza a todos los profesionales verificados con urgencias habilitadas y dentro de su radio de cobertura.
3. **Given** un profesional que no acepta trabajos urgentes, que está inactivo, no verificado o fuera de su radio de cobertura, **When** se publica una solicitud urgente, **Then** ese profesional no recibe ninguna alerta por esa solicitud.
4. **Given** una solicitud urgente publicada con `notifiedProfessionalsCount > 0`, **When** el cliente consulta el resultado, **Then** el sistema le informa cuántos profesionales elegibles fueron alertados.
5. **Given** una solicitud urgente publicada en un momento sin profesionales elegibles disponibles (`notifiedProfessionalsCount === 0`), **When** el cliente consulta el resultado, **Then** la solicitud permanece publicada y visible, y el cliente recibe un mensaje que indica que no hubo profesionales disponibles en ese momento pero que su solicitud urgente ya quedó publicada.

---

### Edge Cases

- **Sin profesionales elegibles**: la solicitud urgente igualmente se publica y queda visible; si `notifiedProfessionalsCount === 0`, el cliente es informado de que no hubo profesionales alertados en ese instante y de que el pedido continúa publicado y abierto, sin bloquear la operación ni simular una alerta inexistente.
- **Falla de red o del servidor al publicar**: no se duplica la solicitud, se conserva todo lo ingresado y se informa un error claro con opción de reintentar; si el reintento tiene éxito, se publica una única solicitud urgente.
- **Doble clic o envío repetido**: mientras la publicación está en curso, la acción de confirmar se deshabilita y no se generan solicitudes ni alertas duplicadas.
- **Oficio no informado**: la solicitud se publica igual y la alerta se difunde a todos los profesionales elegibles por zona, sin fallar por falta de oficio.
- **Ubicación ausente o inválida**: se aplican las mismas validaciones que en la solicitud convencional y no se permite publicar sin ubicación válida, ya que sin zona no es posible determinar el radio de cobertura.
- **Sesión vencida o rol distinto de Cliente**: el acceso al botón y al formulario urgente queda restringido a Clientes autenticados; un usuario no autorizado es redirigido o recibe el mensaje de permisos correspondiente.
- **Cliente que abandona la confirmación**: no se publica nada y no se dispara ninguna alerta.
- **Edición posterior de una solicitud urgente**: la condición de urgencia se conserva y no se degrada a solicitud convencional por el solo hecho de editar otros campos.
- **Cancelación de una solicitud urgente**: aplica el flujo de cancelación existente; una vez cancelada no se generan nuevas alertas por esa solicitud.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE ofrecer en el dashboard del Cliente un botón dedicado rotulado exactamente "Crear solicitud urgente", visualmente diferenciado de los accesos convencionales "Publicar una solicitud" (dashboard) y "Nueva solicitud" (menú), coexistiendo con ellos sin reemplazarlos.
- **FR-002**: Al activar ese botón, el sistema DEBE abrir directamente el formulario de creación de solicitud configurado en modo urgente, sin pasos intermedios ni controles adicionales para activar la urgencia.
- **FR-003**: El formulario urgente DEBE omitir la selección de fechas futuras y de rangos horarios, y DEBE establecer y mostrar la disponibilidad como "Lo antes posible" de manera automática y no editable.
- **FR-004**: El formulario urgente DEBE conservar los campos y validaciones de la solicitud convencional: título y descripción obligatorios con sus límites vigentes, ubicación obligatoria, oficio opcional y fotos opcionales con las restricciones ya definidas.
- **FR-005**: Antes de publicar, la interfaz DEBE informar de forma destacada que las solicitudes urgentes pueden tener tarifas diferenciadas por atención inmediata y que requieren el pago previo de la visita técnica para confirmar el traslado del profesional.
- **FR-006**: Al solicitar la publicación, el sistema DEBE presentar una confirmación final que resuma la condición urgente, la disponibilidad inmediata y las condiciones de costo y pago previo, y DEBE publicar únicamente tras la confirmación explícita del Cliente.
- **FR-007**: Al confirmarse la publicación, el sistema DEBE registrar la solicitud con la marca de urgencia y estado abierto, conservando la ubicación y el oficio informados.
- **FR-008**: La solicitud urgente publicada DEBE quedar identificada con una insignia distintiva "Urgente" en las cuatro vistas siguientes: (1) pantalla de confirmación post-creación, (2) listado "Mis solicitudes" del Cliente, (3) vista de detalle de la solicitud y (4) feed de solicitudes disponibles del Profesional.
- **FR-009**: La pantalla de confirmación base (US1) DEBE indicar que la solicitud fue publicada como urgente y mostrar su disponibilidad inmediata. US4 DEBE completar esa pantalla con el mensaje dinámico de alertas calculado a partir de `notifiedProfessionalsCount`.
- **FR-010**: Tras la publicación, el sistema DEBE disparar alertas en tiempo real a los profesionales elegibles según las reglas de `contracts/service-requests-urgent.md` (§3), restringidas al oficio solicitado cuando se haya informado uno.
- **FR-011**: El sistema NO DEBE notificar a profesionales que no cumplan las condiciones de elegibilidad definidas en `contracts/service-requests-urgent.md` (§3).
- **FR-012**: El sistema DEBE informar el resultado de la notificación según `notifiedProfessionalsCount`: si es mayor que 0, DEBE indicar cuántos profesionales elegibles fueron alertados; si es igual a 0, DEBE informar explícitamente que no hubo profesionales disponibles en ese momento, manteniendo la solicitud urgente publicada, abierta y visible.
- **FR-013**: El sistema DEBE impedir envíos duplicados mientras una publicación está en curso y DEBE conservar los datos ingresados ante un error, permitiendo reintentar sin recrear el formulario.
- **FR-014**: El sistema DEBE restringir el acceso al botón y al formulario urgente a usuarios autenticados con rol Cliente.
- **FR-015**: El sistema DEBE preservar la condición de urgencia cuando una solicitud urgente se edite posteriormente y NO DEBE generar nuevas alertas por solicitudes canceladas.
- **FR-016**: La experiencia visual del acceso urgente, del formulario y de la insignia DEBE respetar la identidad visual vigente del dashboard y los tokens del sistema de diseño, diferenciando la urgencia sin introducir patrones ajenos a la referencia.

### Key Entities *(include if data involved)*

- **Solicitud de servicio urgente**: pedido publicado por un Cliente que, además de los datos de una solicitud convencional, queda marcado como urgente, con disponibilidad inmediata ("Lo antes posible") y estado abierto al publicarse.
- **Profesional elegible para urgencias**: profesional verificado y activo que acepta trabajos urgentes, declara el oficio solicitado cuando corresponde y cuya zona de cobertura incluye la ubicación del servicio.
- **Aviso de condiciones de urgencia**: comunicación previa a la publicación que informa la posible tarifa diferenciada y la exigencia de pago previo de la visita técnica.
- **Alerta urgente**: notificación en tiempo real enviada a los profesionales elegibles al confirmarse la publicación de una solicitud urgente.
- **Resultado de notificación de urgencia**: valor `notifiedProfessionalsCount` (entero mayor o igual a 0) que indica cuántos profesionales elegibles fueron alertados inmediatamente; un valor 0 no impide la publicación ni la visibilidad de la solicitud.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un Cliente puede pasar desde su dashboard al formulario urgente en una sola acción, sin pasos intermedios ni configuración adicional.
- **SC-002**: El 90% de los Clientes que inician una solicitud urgente la publica en menos de 2 minutos.
- **SC-003**: El 100% de las solicitudes urgentes publicadas muestra la insignia "Urgente" y la disponibilidad "Lo antes posible" en la confirmación, en el listado "Mis solicitudes", en la vista de detalle y en el feed del Profesional.
- **SC-004**: El 100% de las publicaciones urgentes muestra el aviso de tarifas diferenciadas y pago previo de la visita técnica antes de confirmar.
- **SC-005**: Cuando existe al menos un profesional elegible, el 95% de las solicitudes urgentes genera su alerta en un plazo máximo de 10 segundos desde la confirmación.
- **SC-006**: El 0% de los profesionales que no aceptan urgencias, están inactivos, no verificados o fuera de cobertura recibe alertas de solicitudes urgentes.
- **SC-007**: El 90% de los Clientes encuestados declara haber entendido, antes de publicar, que la urgencia puede tener un costo diferenciado y que la visita técnica se paga por adelantado.

## Assumptions

- El backend ya admite la marca de urgencia al crear solicitudes y ya despacha alertas posteriores al commit; las reglas de elegibilidad y notificación se definen en `contracts/service-requests-urgent.md`, única fuente de verdad, y esta historia consume esa capacidad sin redefinirla.
- El contrato de alta debe exponer `notifiedProfessionalsCount` y el contrato de consulta debe exponer `isUrgent`, de modo que el Cliente pueda ver el resultado de la notificación y la insignia en sus listados y detalle.
- La urgencia no altera el cálculo de precios ni ejecuta cobros en esta historia: el aviso es informativo y el pago previo de la visita técnica se resuelve en los flujos de cotización y pago existentes.
- "Tiempo real" se refiere al sistema de notificaciones vigente de la plataforma (notificación in-app y correo cuando corresponda); no se incorporan nuevos canales.
- La elegibilidad de profesionales se resuelve del lado del servidor conforme a `contracts/service-requests-urgent.md`; el Cliente no selecciona destinatarios.
- El oficio sigue siendo opcional, igual que en la solicitud convencional; su impacto en la difusión se rige por `contracts/service-requests-urgent.md`.
- No existen mockups específicos de US 37 en `docs/ui-reference`; el diseño se apoya en el dashboard y el formulario existentes, respetando la constitución visual del proyecto.
- Los flujos de edición y cancelación de solicitudes (US 17/18) se reutilizan sin cambios de alcance; la urgencia se conserva al editar.
- Quedan fuera de alcance: cálculo o cobro de la tarifa de urgencia, configuración de radios de cobertura, configuración de disponibilidad del profesional, ordenamiento o ranking de solicitudes urgentes y el chat asociado a la solicitud.

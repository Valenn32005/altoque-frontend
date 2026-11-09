# Feature Specification: US 12 — Confirmar Conformidad del Trabajo

**Feature Branch**: `feature/us-12-conformidad-trabajo`

**Created**: 2026-11-09

**Status**: Draft

**Input**: User description: "US 12 - Confirmar conformidad del trabajo Como Cliente quiero entregar el código de confirmación al profesional una vez finalizado el trabajo para confirmar mi conformidad con el servicio recibido. Criterios de Aceptación: El sistema genera un código único para el servicio y lo muestra solo al cliente en la solicitud en curso. El cliente entrega el código al profesional cuando el trabajo está finalizado y está conforme. Si no está conforme, no entrega el código y puede iniciar un reclamo desde la solicitud en curso. (La disputa en si sera del proximo sprint). Ademas en mi escritorio hay tres imagenes que son el prototipo de como deberia verse esto us12-1.png, us12-2.png, us13-3.png. Checkea el repo del backend para poder entender los endpoints a usar"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visualización del Código de Confirmación por el Cliente (Priority: P1)

Como Cliente que contrató un profesional para una solicitud de servicio,
quiero visualizar de forma destacada y exclusiva un código de confirmación numérico en el detalle de la solicitud en curso,
para poder conservarlo de manera segura y entregárselo en mano o verbalmente al profesional únicamente cuando el trabajo haya sido concluido y yo esté plenamente conforme con el resultado.

**Why this priority**: Es la funcionalidad central que garantiza la seguridad y la conformidad del trabajo: asegura que el cliente tenga control total sobre la aprobación del servicio y que el profesional no pueda dar por concluido el trabajo sin la expresa validación del cliente.

**Independent Test**: Se puede probar accediendo con una cuenta de cliente al detalle de una solicitud en estado contratado ("En curso" / "Pendiente") que cuente con una cotización aceptada. El cliente debe observar el panel lateral con el estado del trabajo, la advertencia de privacidad "Solo vos podés verlo", el código de 6 dígitos claramente visible, y las indicaciones pedagógicas para entregarlo solo al finalizar conforme.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado que es propietario de una solicitud con cotización aceptada y trabajo en estado contratado ("Pendiente"),  
   **When** accede a la vista de detalle de la solicitud,  
   **Then** visualiza en el panel lateral el bloque "Código de confirmación", con el indicador "Solo vos podés verlo", el código numérico único de 6 dígitos formateado prominentemente, el texto explicativo de compartirlo únicamente cuando el trabajo esté finalizado y conforme, y la aclaración de que al entregárselo le permite al profesional marcar el trabajo como realizado.
2. **Given** una persona que no es el cliente titular de la solicitud (por ejemplo, el profesional contratado o un visitante no autenticado),  
   **When** intenta consultar la solicitud o el código de confirmación,  
   **Then** el sistema no exhibe el código de confirmación bajo ningún concepto, garantizando confidencialidad absoluta.

---

### User Story 2 - Inicio de Reclamo por Disconformidad (Priority: P2)

Como Cliente que no está conforme con el trabajo realizado por el profesional (o ante un inconveniente durante el servicio),
quiero poder retener el código de confirmación e iniciar una disconformidad o reclamo preliminar directamente desde la solicitud en curso,
para formalizar mi queja, pausar el cierre automático del servicio y evitar que el profesional cierre el trabajo como completado.

**Why this priority**: Proporciona el mecanismo de salvaguarda y protección al cliente en caso de que el trabajo presente fallas, retrasos o incumplimientos, ofreciendo una vía clara para no validar el trabajo y dejar asentado el problema.

**Independent Test**: Desde el detalle de la solicitud contratada, el cliente hace clic en el botón "¿No estás conforme? -> Iniciar reclamo", completa el motivo en el modal interactivo y envía el reclamo, observando el cambio inmediato de estado y la confirmación en pantalla.

**Acceptance Scenarios**:

1. **Given** un cliente en el detalle de su solicitud contratada que no está conforme con el trabajo realizado,  
   **When** hace clic en la acción "Iniciar reclamo" dentro de la sección "¿No estás conforme?",  
   **Then** se abre un diálogo modal con título "Iniciar reclamo", un texto aclaratorio indicando a qué profesional y solicitud quedará asociado, un campo de texto para describir el problema (con límite de hasta 500 caracteres), una advertencia recordando no compartir el código mientras la disputa esté abierta, y los botones "Cancelar" y "Enviar reclamo".
2. **Given** el modal de reclamo abierto,  
   **When** el cliente describe el problema observado y confirma la acción pulsando "Enviar reclamo",  
   **Then** el sistema registra la disconformidad, cierra el modal, muestra una notificación banner destacada de éxito comunicando "Tu reclamo fue enviado. La solicitud está En disputa. Podés consultar tu reclamo desde el detalle", y actualiza la vista de la solicitud al estado en disputa.
3. **Given** el modal de reclamo abierto,  
   **When** el cliente decide hacer clic en "Cancelar" o cerrar el modal con la cruz o tecla de escape sin confirmar,  
   **Then** el diálogo se cierra sin enviar ninguna información y la solicitud permanece inalterada en su estado previo.

---

### User Story 3 - Visualización de Solicitud en Disputa y Bloqueo de Confirmación (Priority: P3)

Como Cliente cuya solicitud tiene un reclamo preliminar en curso,
quiero ver claramente reflejado el estado "En disputa" en el detalle de la solicitud con el código de confirmación deshabilitado y un enlace a la consulta del reclamo,
para tener certeza visual de que el trabajo no podrá marcarse como realizado mientras persista el conflicto.

**Why this priority**: Da visibilidad continua y tranquilidad al cliente sobre el estado de protección de su solicitud una vez abierto el reclamo preliminar, preparándolo para el futuro módulo formal de resolución de disputas.

**Independent Test**: Consultar una solicitud que ya tiene un reclamo preliminar registrado. Se verifica que el código numérico ya no se muestre visible para su entrega, que se indique "Confirmación no disponible" y que se presente el panel "Tu reclamo" con la opción de ver el detalle.

**Acceptance Scenarios**:

1. **Given** una solicitud en estado de reclamo o disputa activa,  
   **When** el cliente ingresa o permanece en el detalle de la solicitud,  
   **Then** la tarjeta de estado exhibe la etiqueta "En disputa", el bloque del código se reemplaza por "Confirmación no disponible" indicando que el trabajo no puede marcarse como realizado mientras la disputa esté abierta (con aviso "Código de confirmación no disponible"), y la sección inferior muestra la tarjeta "Tu reclamo" con la opción "Ver reclamo".

---

### Edge Cases

- **Carga de datos y demoras de red**: Si la solicitud aún no ha cargado los datos del código, el sistema muestra esqueletos o indicadores de carga visual sin bloquear el resto de la interfaz.
- **Acceso por usuario no propietario**: Si un usuario diferente al cliente creador intenta ver el detalle, no se revela en ningún momento el código numérico ni los controles de reclamo.
- **Solicitud en estado no contratado (ej. abierta o cancelada)**: En solicitudes que no tienen cotización aceptada ni trabajo en curso, la tarjeta de código de confirmación y el botón de reclamo no se muestran.
- **Intento de iniciar reclamo con texto vacío o con espacios en blanco**: El cliente puede enviar el reclamo con o sin observaciones opcionales; si decide ingresar una descripción, el sistema valida que no exceda los 500 caracteres máximos.
- **Doble clic o múltiples envíos simultáneos en el modal**: Al pulsar "Enviar reclamo", el botón entra en estado deshabilitado/cargando para prevenir registros duplicados.
- **Fallo de conexión o error en el servidor al enviar reclamo**: El modal permanece abierto y expone un mensaje de error claro y accesible, permitiendo al usuario reintentar sin perder el texto redactado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar en el detalle de la solicitud del cliente el panel de "Estado del trabajo" indicando el estado actual de la prestación (por ejemplo, "Pendiente" o "En disputa").
- **FR-002**: El sistema DEBE exhibir de manera destacada el "Código de confirmación" único de 6 dígitos únicamente al cliente titular de la solicitud cuando la prestación esté en estado contratado ("Pendiente" / "En curso").
- **FR-003**: El sistema DEBE mostrar explícitamente una indicación de privacidad ("Solo vos podés verlo") junto al código de confirmación para informar al cliente sobre la confidencialidad del dato.
- **FR-004**: El sistema DEBE incluir texto instructivo indicando al cliente que comparta el código con el profesional solo cuando el trabajo esté terminado y esté conforme, aclarando que la entrega permite al profesional marcar el trabajo como realizado.
- **FR-005**: El sistema DEBE proveer un panel de disconformidad "¿No estás conforme?" con la acción interactiva "Iniciar reclamo" para solicitudes contratadas que no tengan un reclamo activo previo.
- **FR-006**: Al accionar "Iniciar reclamo", el sistema DEBE desplegar un diálogo modal accesible que identifique al profesional y a la solicitud vinculada.
- **FR-007**: El diálogo modal DEBE contener un campo de texto multilínea para la descripción del problema con validación de longitud máxima de hasta 500 caracteres.
- **FR-008**: El diálogo modal DEBE mostrar un aviso de advertencia aclarando que no se debe compartir el código y que mientras la disputa esté abierta el trabajo no podrá marcarse como realizado.
- **FR-009**: Al confirmar el reclamo, el sistema DEBE registrar la disconformidad, actualizar el estado de la solicitud y mostrar un banner superior informativo confirmando el envío ("Tu reclamo fue enviado. La solicitud está En disputa. Podés consultar tu reclamo desde el detalle").
- **FR-010**: Cuando una solicitud tenga un reclamo iniciado o se encuentre en disputa, el sistema DEBE ocultar el código de confirmación utilizable y presentar el bloque "Confirmación no disponible" con la advertencia "El trabajo no puede marcarse como realizado mientras la disputa esté abierta".
- **FR-011**: Cuando la solicitud se encuentre en disputa, el sistema DEBE presentar la tarjeta "Tu reclamo" indicando que el reclamo quedó asociado a la solicitud y proveyendo un botón de acción "Ver reclamo".
- **FR-012**: El sistema DEBE mantener consistencia visual estricta con las pantallas prototipo (`us12-1.png`, `us12-2.png`, `us12-3.png`) y con la constitución de diseño de la plataforma AlToque.

### Key Entities *(include if feature involves data)*

- **Solicitud de Servicio (Service Request)**: Registro central de la contratación que contiene datos del trabajo, cotización aceptada, profesional asignado, estado general, código de confirmación único y estado de reclamo.
- **Código de Confirmación**: Código numérico de exactamente 6 dígitos generado por el sistema al confirmarse la contratación, accesible y visible exclusivamente por el cliente titular.
- **Reclamo Preliminar / Intención de Disputa**: Registro de disconformidad emitido por el cliente ante problemas con el servicio, compuesto por la fecha/hora de inicio, el motivo u observaciones descriptivas del problema (hasta 500 caracteres) y la marca de disconformidad activa que suspende la confirmación regular del trabajo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los clientes con solicitudes en estado contratado pueden visualizar de inmediato su código de 6 dígitos sin requerir pasos de navegación adicionales más allá del detalle de la solicitud.
- **SC-002**: Ningún usuario ajeno a la titularidad de la solicitud (profesionales, terceros o invitados) puede visualizar el código de confirmación del cliente en ninguna pantalla ni respuesta de datos.
- **SC-003**: Un cliente disconforme puede completar e iniciar un reclamo en menos de 1 minuto a través del modal guiado de disconformidad.
- **SC-004**: Al enviarse un reclamo, la interfaz refleja el bloqueo del código de confirmación y el cambio de estado de manera inmediata (en menos de 1 segundo tras la confirmación).

## Assumptions

- La generación física del código de 6 dígitos y el almacenamiento del reclamo preliminar son provistos por el servicio central del sistema cuando se acepta una cotización y se contrata al profesional.
- La validación del código por parte del profesional para dar por concluido el trabajo se ejecuta desde el flujo del perfil profesional del sistema.
- El flujo integral de resolución formal de disputas, mediación y dictamen arbitral forma parte del alcance del siguiente sprint, por lo que en esta etapa el inicio de reclamo actúa como registro preliminar de disconformidad, bloqueo de código y notificación en el detalle de la solicitud.
- La visualización y estilo de los componentes deben apegarse fielmente a las referencias visuales suministradas (`us12-1.png`, `us12-2.png`, `us12-3.png`) respetando la paleta institucional, tipografía y disposición de columnas de AlToque.

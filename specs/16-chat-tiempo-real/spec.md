# Feature Specification: US 16 — Chat en Tiempo Real entre Cliente y Profesional

**Feature Branch**: `feature/us-16-chat`

**Created**: 2026-11-01

**Status**: Draft

**Input**: User description: "US 16 - Chat en tiempo real entre Cliente y Profesional. Como Cliente quiero chatear directamente con el profesional contratado dentro de la aplicación para coordinar detalles técnicos, horario exacto de llegada o cambios de último momento. Criterios de Aceptación: El chat solo se habilita entre un cliente y un profesional que mantengan una cotización aceptada. Permite el envío de mensajes de texto, fotos en formato .jpg, .png o .jpeg (hasta 5MB) de la falla e indicaciones de ubicación (texto libre, dirección o link a mapa)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Conversar por texto con la contraparte contratada (Priority: P1)

Como Cliente con una cotización aceptada, quiero enviar y recibir mensajes de texto con el profesional contratado para coordinar detalles técnicos, el horario exacto de llegada o cambios de último momento. El Profesional debe poder hacer lo mismo desde su propia sesión.

**Why this priority**: Es el núcleo de la funcionalidad. Sin mensajería de texto no existe un canal de coordinación dentro de la aplicación y las partes deben recurrir a canales externos, perdiendo trazabilidad y contexto del trabajo.

**Independent Test**: Con una cotización aceptada entre un cliente y un profesional, iniciar sesión como una de las partes, abrir la conversación, enviar un mensaje de texto y verificar que la contraparte lo visualiza en su conversación con el remitente, la hora y el contenido correctos.

**Acceptance Scenarios**:

1. **Given** un Cliente con una cotización aceptada y el profesional correspondiente, **When** el Cliente abre la conversación y envía un mensaje de texto, **Then** el mensaje aparece en su conversación y la contraparte lo ve sin recargar manualmente la pantalla en un plazo breve.
2. **Given** una conversación activa, **When** el Profesional responde con un mensaje de texto, **Then** el Cliente visualiza la respuesta en la misma conversación, identificada como enviada por el profesional.
3. **Given** una conversación con mensajes de ambas partes, **When** cualquiera de las partes la abre, **Then** los mensajes se muestran en orden cronológico ascendente con fecha y hora, diferenciando claramente los mensajes propios de los de la contraparte.
4. **Given** una conversación abierta, **When** el usuario intenta enviar un mensaje vacío o compuesto solo por espacios, **Then** el sistema no envía nada y mantiene el foco en la conversación sin generar errores confusos.

---

### User Story 2 - Enviar fotos de la falla al profesional (Priority: P2)

Como Cliente, quiero adjuntar fotos de la falla o del problema al chat para que el profesional evalúe visualmente la situación antes de llegar y pueda prepararse con las herramientas y repuestos adecuados.

**Why this priority**: Las imágenes reducen malentendidos y visitas improductivas. Es la extensión de mayor valor del chat después del texto y está explícitamente exigida por los criterios de aceptación.

**Independent Test**: En una conversación activa, adjuntar una imagen `.jpg`, `.jpeg` o `.png` de hasta 5 MB, verificar que se envía, que aparece como burbuja de imagen en ambas sesiones y que puede ampliarse para verla en detalle.

**Acceptance Scenarios**:

1. **Given** una conversación activa, **When** el Cliente adjunta una foto `.jpg` de 3 MB, **Then** la imagen se envía correctamente y la contraparte puede verla en la conversación.
2. **Given** una conversación activa, **When** el usuario intenta adjuntar una imagen de 6 MB, **Then** el sistema impide el envío antes de salir de la aplicación e informa que el tamaño máximo es de 5 MB.
3. **Given** una conversación activa, **When** el usuario intenta adjuntar un archivo `.gif`, `.pdf` u otro formato no permitido, **Then** el sistema rechaza el envío e indica que solo se aceptan `.jpg`, `.jpeg` y `.png`.
4. **Given** una conversación con imágenes enviadas previamente, **When** el usuario abre la conversación, **Then** las imágenes se muestran como miniaturas dentro del historial y pueden ampliarse y cerrarse sin perder el hilo de la conversación.
5. **Given** una imagen que supera el límite o tiene un formato/contenido inválido detectado por el servidor, **When** el envío es rechazado, **Then** el usuario recibe un mensaje claro con el motivo y puede elegir otro archivo conservando el resto de la conversación.

---

### User Story 3 - Compartir indicaciones de ubicación (Priority: P2)

Como Cliente, quiero enviar indicaciones de ubicación al profesional —texto libre, dirección exacta o un enlace a un mapa— para que llegue sin contratiempos al lugar del servicio.

**Why this priority**: La coordinación logística es una de las razones principales del chat. El criterio de aceptación exige explícitamente las indicaciones de ubicación.

**Independent Test**: Enviar un mensaje con una dirección textual y otro con un enlace de mapa, verificando que la contraparte los recibe como texto y que el enlace puede abrirse.

**Acceptance Scenarios**:

1. **Given** una conversación activa, **When** el Cliente envía "Av. Corrientes 1234, piso 3, depto B. Timbre 3B", **Then** el mensaje se muestra completo en la conversación del profesional respetando los saltos de línea.
2. **Given** una conversación activa, **When** el Cliente envía un enlace a un mapa, **Then** el enlace se muestra como texto seleccionable y clickeable, y se abre en una pestaña nueva sin abandonar la conversación.
3. **Given** una conversación con indicaciones de ubicación, **When** el usuario vuelve a abrirla más tarde, **Then** las indicaciones siguen visibles en el historial junto al resto de los mensajes.

---

### User Story 4 - Acceder al chat solo cuando corresponde y revisar historial (Priority: P3)

Como Cliente o Profesional, quiero ver mis conversaciones disponibles únicamente para trabajos con cotización aceptada y poder repasar el historial completo (texto, fotos e indicaciones) incluso después de que el trabajo haya finalizado.

**Why this priority**: Garantiza que el chat sea un canal privado y acotado al trabajo contratado, y que la información compartida quede disponible como respaldo de lo acordado.

**Independent Test**: Verificar que una cuenta sin cotizaciones aceptadas ve un estado vacío sin conversaciones y que un usuario ajeno a una conversación no puede abrirla; luego, con un trabajo finalizado, comprobar que el historial se lee pero el envío está bloqueado.

**Acceptance Scenarios**:

1. **Given** un usuario sin cotizaciones aceptadas, **When** accede a su sección de chats, **Then** ve un estado vacío que explica que el chat se habilita al aceptar una cotización.
2. **Given** un usuario autenticado, **When** accede a la sección de chats, **Then** ve únicamente las conversaciones en las que participa, ordenadas por actividad más reciente, con nombre de la contraparte, título del trabajo y vista previa del último mensaje (incluyendo una marca cuando el último mensaje es una imagen).
3. **Given** un usuario autenticado con una cotización aceptada, **When** ingresa al detalle del trabajo o de la cotización aceptada, **Then** encuentra un acceso directo a la conversación correspondiente.
4. **Given** un trabajo cuya contratación finalizó o fue cancelada, **When** cualquiera de las partes abre la conversación, **Then** puede leer todo el historial pero el campo de escritura y el envío de imágenes están deshabilitados con un aviso de que el chat es de solo lectura.
5. **Given** un visitante no autenticado o un usuario que no participa de una conversación, **When** intenta acceder a la sección de chats o a una conversación ajena, **Then** el sistema lo redirige al inicio de sesión o le informa que la conversación no está disponible, sin revelar información del trabajo.

---

### Edge Cases

- **Contratación cancelada o finalizada con el chat abierto**: el siguiente intento de envío se rechaza, la interfaz pasa a modo solo lectura y se explica el motivo sin cerrar el historial.
- **Imagen de exactamente 5 MB**: se acepta. **Imagen de 5 MB + 1 byte o de 0 bytes**: se rechaza con un mensaje claro.
- **Archivo con extensión válida pero contenido inválido o corrupto**: se rechaza; no se muestra como imagen rota en el historial.
- **Archivo no-imagen renombrado a `.jpg`**: se rechaza aunque la extensión parezca válida.
- **Pérdida de conexión durante el envío de texto o imagen**: se informa el fallo, se conserva el texto escrito o el archivo seleccionado y se ofrece reintentar.
- **Envíos simultáneos de ambas partes**: ambos mensajes se conservan y se muestran en orden cronológico estable.
- **Texto de más de 2000 caracteres**: se impide el envío y se informa el límite.
- **Imagen enviada pero no accesible al abrir el historial**: se muestra un marcador de imagen no disponible con opción de abrir el enlace, sin romper la conversación.
- **Conversación sin mensajes**: se muestra un estado inicial que invita a escribir el primer mensaje.
- **Usuario con ambos roles (Cliente y Profesional)**: cada conversación se presenta desde el rol que ocupa en ese trabajo, con la contraparte correcta.
- **Sesión expirada durante el uso del chat**: se cierra la sesión de forma segura y se redirige al inicio de sesión conservando el destino original.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE habilitar el chat únicamente entre un Cliente y un Profesional que mantengan una cotización aceptada para el mismo trabajo.
- **FR-002**: El sistema DEBE impedir el acceso a una conversación a cualquier usuario que no sea uno de sus dos participantes, sin revelar la existencia del trabajo ni del historial.
- **FR-003**: El sistema DEBE permitir el envío y la recepción de mensajes de texto de entre 1 y 2000 caracteres por ambas partes.
- **FR-004**: El sistema DEBE rechazar mensajes vacíos o compuestos únicamente por espacios en blanco.
- **FR-005**: El sistema DEBE permitir el envío de imágenes en formato `.jpg`, `.jpeg` y `.png` con un tamaño máximo de 5 MB por archivo.
- **FR-006**: El sistema DEBE validar formato y tamaño de la imagen antes de iniciar el envío y volver a reflejar con un mensaje claro cualquier rechazo informado por el servidor.
- **FR-007**: El sistema DEBE mostrar las imágenes recibidas como miniaturas dentro del historial y permitir ampliarlas y cerrarlas.
- **FR-008**: El sistema DEBE permitir el envío de indicaciones de ubicación como texto libre, dirección postal o enlace a un mapa, tratándolas como mensajes de texto.
- **FR-009**: El sistema DEBE detectar enlaces dentro de los mensajes de texto y permitir abrirlos en una pestaña nueva sin abandonar la conversación.
- **FR-010**: El sistema DEBE mostrar los mensajes en orden cronológico ascendente con fecha y hora, diferenciando visualmente los mensajes propios de los de la contraparte.
- **FR-011**: El sistema DEBE presentar la lista de conversaciones del usuario ordenada por actividad más reciente, indicando contraparte, trabajo asociado y vista previa del último mensaje (con una marca cuando sea una imagen).
- **FR-012**: El sistema DEBE ofrecer un acceso directo a la conversación desde el detalle del trabajo o de la cotización aceptada.
- **FR-013**: El sistema DEBE actualizar la conversación abierta y la lista de conversaciones de forma automática y periódica, de modo que los mensajes nuevos de la contraparte aparezcan sin recargar la página.
- **FR-014**: El sistema DEBE conservar el historial completo de texto, imágenes e indicaciones y permitir su lectura incluso cuando la contratación haya finalizado o sido cancelada.
- **FR-015**: El sistema DEBE bloquear el envío de nuevos mensajes cuando la contratación haya finalizado o sido cancelada, mostrando un aviso de solo lectura y deshabilitando los controles de envío.
- **FR-016**: El sistema DEBE informar cuando un mensaje o imagen no pudo enviarse, conservar el contenido para reintentar y evitar envíos duplicados por doble confirmación.
- **FR-017**: El sistema DEBE mostrar estados de carga, estado vacío y estado de error con acción de reintento tanto en la lista de conversaciones como en la conversación abierta.
- **FR-018**: El sistema DEBE redirigir al inicio de sesión a los visitantes no autenticados que intenten acceder al chat y gestionar de forma segura la expiración de la sesión.
- **FR-019**: El sistema DEBE respetar el sistema de diseño de AlToque (tipografías, paleta, componentes y estados) en todos los elementos del chat, incluyendo las burbujas de mensaje, la carga de imágenes y el modo solo lectura.

### Key Entities

- **Conversación**: canal uno a uno entre el Cliente y el Profesional de un trabajo contratado. Atributos: identificador, trabajo asociado (título e identificador), contraparte (identificador y nombre), rol del usuario autenticado (`Cliente` o `Profesional`), último mensaje (tipo, vista previa, fecha) y fecha de creación.
- **Mensaje**: unidad de comunicación dentro de una conversación. Atributos: identificador, conversación, autor (usuario), indicador de autoría propia, tipo (`Texto` o `Imagen`), contenido textual, adjunto opcional, fecha de lectura y fecha de creación.
- **Adjunto de imagen**: metadatos de la foto asociada a un mensaje de tipo imagen. Atributos: enlace público a la imagen, tipo de contenido (`image/jpeg` o `image/png`), tamaño en bytes y nombre original del archivo.
- **Indicación de ubicación**: mensaje de texto libre que puede contener una dirección, referencias o un enlace a un mapa; no constituye una entidad separada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Al menos el 95% de los mensajes de texto enviados se hacen visibles para la contraparte en 5 segundos o menos con conectividad normal.
- **SC-002**: El 100% de los intentos de acceder a una conversación sin cotización aceptada o por parte de un no participante son bloqueados y no exponen información del trabajo.
- **SC-003**: El 99% de las imágenes válidas (formato y tamaño permitidos) se envían y visualizan correctamente al primer intento.
- **SC-004**: El 100% de las imágenes con formato no permitido, contenido inválido o tamaño superior a 5 MB son rechazadas con un mensaje comprensible para el usuario.
- **SC-005**: El historial de una conversación de hasta 200 mensajes se muestra en menos de 2 segundos desde la apertura.
- **SC-006**: Al menos el 90% de los usuarios logra enviar una foto de la falla en su primer intento sin asistencia.
- **SC-007**: Ningún mensaje enviado se pierde por fallos de red: el usuario conserva el contenido y puede reintentar en el 100% de los casos.
- **SC-008**: El 100% de las conversaciones de trabajos finalizados o cancelados quedan en modo lectura, sin posibilidad de envío, manteniendo el historial accesible.

## Assumptions

- El backend de AlToque ya expone el contrato de chat (listado de conversaciones, historial, envío de texto y envío de imagen multipart) y aplica las reglas de habilitación por cotización aceptada y de solo lectura al finalizar o cancelar la contratación.
- La conversación se crea automáticamente al aceptar la cotización; el frontend no crea conversaciones ni conoce usuarios destinatarios por fuera de las conversaciones existentes.
- La actualización en tiempo real se resuelve por refresco periódico del historial y de la lista de conversaciones; no se requiere un canal de conexión persistente en esta versión.
- Las imágenes se sirven desde la URL pública de medios del backend y no requieren autenticación para visualizarse.
- Ambos roles tienen las mismas capacidades de envío (texto e imagen) dentro de una conversación; las fotos "de la falla" son el caso de uso principal pero no exclusivo del Cliente.
- Las indicaciones de ubicación se comparten como texto y enlaces; no se integra un selector de mapas ni geolocalización automática en esta versión.
- No se contemplan mensajes de audio, video, documentos ni chat grupal.
- La sección de chat existente (bandeja y conversación con texto) se extiende en esta historia, conservando sus rutas y su comportamiento de acceso.
- El texto de la interfaz se presenta en español rioplatense, consistente con el resto de la aplicación.

# Feature Specification: Verificación de Identidad del Profesional (US 34)

**Feature Branch**: `feature/us-34-verificacion-identidad`

**Created**: 2026-11-16

**Status**: Draft

**Input**: User description: "COMO Profesional QUIERO verificar mi identidad subiendo fotos de mi DNI y una selfie cumpliendo un desafío de gesto PARA obtener la distinción/estado de cuenta verificada y transmitir mayor confianza a los clientes que visitan mi perfil. Criterios de Aceptación: El profesional puede acceder a la sección 'Verificar Identidad' desde la gestión de su perfil o panel inicial. El sistema genera y muestra una instrucción visual de un gesto aleatorio (ej. pulgar arriba, victoria, palma abierta) que el profesional debe realizar en su selfie. El profesional debe adjuntar o tomar 3 fotos obligatorias: frente del DNI, dorso del DNI y selfie realizando el gesto indicado. El sistema valida que las fotos cargadas no superen el tamaño máximo permitido, tengan formato válido (.jpg, .jpeg, .png) y cuenten con nitidez suficiente; en caso de fallo, muestra un mensaje de error especificando qué imagen corregir. Si los datos del DNI coinciden con los registrados, la validación facial es correcta y el gesto coincide con el solicitado, la cuenta del profesional cambia de forma inmediata al estado 'Verificada'. El profesional dispone de un máximo de 3 intentos consecutivos para completar el proceso de verificación automática en caso de error en la captura de datos o gestos. Si se agotan los intentos o existen inconsistencias en la información, el sistema notifica al profesional que su solicitud ha quedado en estado 'Pendiente de revisión' por un administrador. Las fotos enviadas para la validación son de carácter privado, nunca se muestran en el perfil público del profesional y son eliminadas permanentemente del sistema una vez finalizado el proceso de verificación."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acceder a la verificación y conocer el estado de la cuenta (Priority: P1)

Como Profesional autenticado, quiero encontrar "Verificar Identidad" tanto en la gestión de mi perfil como en mi panel inicial y ver de un vistazo el estado de mi cuenta, los intentos que me quedan y qué me falta para completar el trámite, para saber siempre en qué situación estoy y cuál es el próximo paso.

**Why priority**: Es la puerta de entrada de toda la historia. Si el profesional no descubre la sección ni entiende su estado, no puede iniciar el proceso y el beneficio de la cuenta verificada queda inaccesible.

**Independent Test**: Un Profesional autenticado ingresa a su panel y a la gestión de su perfil, encuentra en ambos un acceso claro a "Verificar Identidad" y llega a una sección que muestra su estado real (no verificada, pendiente de revisión o verificada), los intentos disponibles y, cuando corresponde, el gesto vigente. Un Cliente o un Administrador no ven ese acceso.

**Acceptance Scenarios**:

1. **Given** un Profesional autenticado con perfil creado y sin verificación, **When** recorre su panel inicial y la gestión de su perfil, **Then** encuentra en ambos lugares un acceso visible a "Verificar Identidad" que lo lleva a la misma sección.
2. **Given** un Profesional que abre la sección por primera vez, **When** la pantalla carga, **Then** ve su estado "No verificada", los 3 intentos disponibles y una explicación clara de qué debe hacer para verificar su identidad.
3. **Given** un Profesional en estado "Pendiente de revisión", **When** abre la sección, **Then** ve un mensaje que explica que su solicitud está siendo revisada por un administrador, que no debe enviar nuevas fotos y cuántos intentos quedaron registrados.
4. **Given** un Profesional en estado "Verificada", **When** abre la sección, **Then** ve la confirmación de que su identidad ya fue verificada, la distinción correspondiente y ninguna acción para volver a iniciar el trámite.
5. **Given** un usuario con rol Cliente o Administrador, **When** intenta acceder a la sección, **Then** no visualiza el acceso ni puede usar la funcionalidad, y recibe el tratamiento de permisos que ya aplica la plataforma.
6. **Given** una sesión vencida, **When** el profesional intenta abrir la sección, **Then** se lo redirige al inicio de sesión y, tras autenticarse, vuelve a la sección de verificación.

---

### User Story 2 - Recibir un desafío de gesto con instrucción visual (Priority: P1)

Como Profesional, quiero que el sistema me indique un gesto aleatorio con una instrucción visual inequívoca y un tiempo de vigencia, para saber exactamente qué debo hacer en mi selfie y evitar rechazos por desconocer la consigna.

**Why priority**: El gesto es la prueba de presencia que acompaña a la selfie. Sin una instrucción clara y vigente, el intento falla incluso con fotos correctas y el proceso se vuelve frustrante.

**Independent Test**: Un Profesional inicia el trámite y recibe un gesto aleatorio del catálogo soportado, con su nombre y una representación visual que coinciden exactamente. Al volver a la sección mientras el desafío sigue vigente, ve el mismo gesto y su tiempo restante; al vencer, se le permite generar uno nuevo sin consumir intentos.

**Acceptance Scenarios**:

1. **Given** un Profesional sin verificación y sin desafío vigente, **When** inicia el trámite, **Then** el sistema le asigna un gesto aleatorio entre pulgar arriba, victoria, palma abierta, dedo índice arriba y puño cerrado.
2. **Given** un desafío recién generado, **When** la sección lo muestra, **Then** la instrucción visual (representación y nombre del gesto) coincide exactamente con el gesto solicitado y se indica que debe realizarlo en la selfie.
3. **Given** un desafío vigente, **When** el profesional consulta el tiempo restante, **Then** la pantalla muestra su vigencia y, si vence, deja claro que debe generar uno nuevo antes de enviar las fotos.
4. **Given** un desafío vencido, **When** el profesional solicita un nuevo gesto, **Then** el sistema reemplaza el anterior por uno nuevo y no consume ningún intento.
5. **Given** un profesional que vuelve a la sección con un desafío aún vigente, **When** la pantalla carga, **Then** se mantiene el mismo gesto y su vigencia, sin generar un desafío distinto innecesariamente.

---

### User Story 3 - Cargar las tres fotos obligatorias con validación previa (Priority: P1)

Como Profesional, quiero adjuntar o tomar las fotos del frente del DNI, del dorso del DNI y de mi selfie con el gesto, recibiendo avisos inmediatos y específicos si alguna imagen no cumple las condiciones, para corregir solo la que falla y no perder tiempo ni intentos.

**Why priority**: Es el insumo indispensable de la validación. Una captura incompleta o inválida impide verificar y, si el error no se identifica con precisión, el profesional consume intentos sin saber qué corregir.

**Independent Test**: Un Profesional con un gesto vigente completa los tres espacios de imagen, reemplaza y elimina fotos antes de enviar, y comprueba que el sistema bloquea el envío y señala la imagen concreta cuando falta una foto, el formato no es JPG/JPEG/PNG o el archivo supera los 5 MB.

**Acceptance Scenarios**:

1. **Given** un Profesional con un gesto vigente, **When** abre el formulario de captura, **Then** ve tres espacios claramente identificados: frente del DNI, dorso del DNI y selfie realizando el gesto indicado.
2. **Given** un espacio de imagen vacío, **When** el profesional intenta enviar, **Then** el sistema impide el envío e indica exactamente cuál de las tres fotos falta.
3. **Given** una imagen con formato distinto de JPG, JPEG o PNG, **When** el profesional la selecciona, **Then** el sistema la rechaza antes de enviar e indica qué imagen corregir y qué formatos se aceptan.
4. **Given** una imagen que supera el tamaño máximo permitido, **When** el profesional la selecciona, **Then** el sistema la rechaza antes de enviar e indica qué imagen corregir y cuál es el límite.
5. **Given** tres imágenes válidas seleccionadas, **When** el profesional revisa el formulario, **Then** puede previsualizar cada una, reemplazarla o quitarla antes de enviar, y el envío solo se habilita con las tres presentes.
6. **Given** un envío en curso, **When** el profesional hace clic más de una vez, **Then** el envío se realiza una sola vez, los controles se deshabilitan y se muestra el progreso.
7. **Given** un intento ya procesado por el sistema, **When** el resultado vuelve a la pantalla, **Then** las fotos enviadas dejan de mostrarse y el profesional debe generar un nuevo gesto antes de volver a enviar.
8. **Given** una falla de red antes de que el intento sea procesado, **When** el envío no se completa, **Then** el profesional ve un mensaje claro, conserva las fotos seleccionadas y puede reintentar sin volver a cargarlas.

---

### User Story 4 - Obtener la verificación automática y la distinción pública (Priority: P1)

Como Profesional, quiero que, cuando mis datos de DNI coincidan, mi rostro corresponda y el gesto sea el solicitado, mi cuenta pase de inmediato a "Verificada" y esa distinción se vea en mi perfil público, para transmitir confianza a los clientes que me visitan.

**Why priority**: Es el objetivo central de la historia y el beneficio visible tanto para el profesional como para los clientes. Sin el cambio inmediato de estado y su reflejo público, la funcionalidad no cumple su propósito.

**Independent Test**: Se completa un intento con las tres fotos correctas y el gesto indicado; la cuenta pasa de inmediato a "Verificada", la pantalla confirma el resultado y, al abrir el perfil público de ese profesional como cliente, se muestra la distinción de identidad verificada sin ninguna imagen del DNI ni de la selfie.

**Acceptance Scenarios**:

1. **Given** un Profesional que envía las tres fotos con un gesto vigente y cumple todas las condiciones, **When** la validación finaliza correctamente, **Then** su cuenta cambia de inmediato a "Verificada" y la pantalla confirma el resultado exitoso.
2. **Given** una cuenta recién verificada, **When** el profesional vuelve a la sección, **Then** ve el estado "Verificada" y no se le ofrece iniciar un nuevo trámite.
3. **Given** una cuenta verificada, **When** un cliente visita el perfil público del profesional, **Then** el perfil muestra la distinción de identidad verificada de forma clara y comprensible.
4. **Given** un perfil público de un profesional verificado, **When** el cliente lo recorre, **Then** no aparece ninguna foto del DNI, selfie ni enlace a las imágenes del proceso.
5. **Given** un profesional que ya está verificado, **When** intenta iniciar o enviar un nuevo trámite, **Then** el sistema lo rechaza explicando que su cuenta ya se encuentra verificada.

---

### User Story 5 - Gestionar fallos de captura, intentos y derivación a revisión (Priority: P2)

Como Profesional, quiero conocer con precisión por qué falló mi intento, cuántos intentos me quedan y, si se agotan o hay una inconsistencia, que mi solicitud quede "Pendiente de revisión" para que un administrador la evalúe, sin quedar bloqueado sin salida.

**Why priority**: Protege la integridad del proceso frente a errores reiterados y garantiza una vía de resolución humana cuando la validación automática no puede aprobar, evitando que usuarios legítimos queden atrapados.

**Independent Test**: Se ejecutan fallos de captura sucesivos y se comprueba que cada uno informa el motivo, la imagen a corregir y los intentos restantes; al tercer fallo la cuenta pasa a "Pendiente de revisión" y la pantalla impide seguir enviando. Se comprueba también que una inconsistencia de identidad deriva de inmediato a revisión y que una falla transitoria del servicio no consume intentos.

**Acceptance Scenarios**:

1. **Given** un intento fallido por un problema de captura (documento ilegible, imagen borrosa, selfie sin cara, mano no detectada o gesto incorrecto), **When** el resultado vuelve a la pantalla, **Then** se informa el motivo concreto, se identifica la imagen a corregir y se indica cuántos intentos quedan.
2. **Given** un intento fallido con intentos disponibles, **When** el profesional decide reintentar, **Then** el sistema le muestra un nuevo gesto y le permite enviar un nuevo intento.
3. **Given** un profesional que registra su tercer fallo de captura, **When** el sistema procesa el intento, **Then** la cuenta pasa a "Pendiente de revisión", se informa que un administrador evaluará el caso y no se permiten envíos adicionales.
4. **Given** un intento con una inconsistencia de identidad (DNI distinto del registrado o rostro que no coincide), **When** el sistema lo detecta, **Then** la solicitud pasa de inmediato a "Pendiente de revisión", sin consumir los intentos restantes, y se explica el motivo sin revelar datos sensibles del documento.
5. **Given** un profesional en "Pendiente de revisión", **When** intenta cargar o enviar nuevas fotos, **Then** el sistema lo impide y reitera que debe esperar la revisión administrativa.
6. **Given** una falla transitoria del servicio de validación o del almacenamiento, **When** el envío no puede procesarse, **Then** el intento no se contabiliza, el gesto vigente se conserva y el profesional recibe un mensaje reintentable.
7. **Given** un profesional al que un administrador le rechazó la solicitud, **When** vuelve a la sección, **Then** ve el estado "No verificada" con intentos disponibles y puede iniciar un nuevo proceso.

---

### User Story 6 - Proteger la privacidad y eliminar las imágenes del proceso (Priority: P1)

Como Profesional, quiero que mis fotos del DNI y mi selfie se traten como información estrictamente privada, que nunca se publiquen en mi perfil y que se eliminen al finalizar el proceso, para proteger mis datos personales.

**Why priority**: Son datos sensibles. Su exposición o retención indebida constituye un riesgo legal y de seguridad que condiciona la aceptación del resto de la funcionalidad.

**Independent Test**: Se completan procesos con resultados distintos (verificado, derivado a revisión y resuelto) y se comprueba que las imágenes no aparecen en el perfil público ni en ninguna vista de terceros, que el navegador no las conserva después del envío ni al salir de la sección, y que el sistema las elimina una vez finalizado el proceso.

**Acceptance Scenarios**:

1. **Given** un Profesional que envió sus tres fotos, **When** cualquier cliente, visitante anónimo u otro profesional consulta su perfil público, **Then** ninguna imagen del DNI ni la selfie se muestran, enlazan ni descargan.
2. **Given** un profesional cargando fotos, **When** abandona la sección sin enviarlas, **Then** las previsualizaciones se descartan y no quedan almacenadas en el navegador.
3. **Given** un intento ya enviado, **When** el profesional permanece o sale de la sección, **Then** la aplicación no conserva las imágenes ni referencias persistentes a ellas.
4. **Given** un proceso finalizado por verificación automática o por resolución administrativa, **When** el proceso concluye, **Then** las imágenes son eliminadas permanentemente del sistema.
5. **Given** un profesional que va a enviar sus fotos, **When** revisa la pantalla de captura, **Then** ve un aviso claro de que las imágenes son privadas, no se muestran en su perfil y se eliminan al finalizar el proceso.

---

### Edge Cases

- **Falta una de las tres fotos o alguna está vacía**: se bloquea el envío y se identifica exactamente cuál de las tres imágenes falta o debe reemplazarse.
- **Formato no permitido**: si una imagen no es JPG, JPEG o PNG, se rechaza antes de enviar; si su contenido real no corresponde al formato declarado, el sistema lo rechaza al procesar el intento e indica la imagen afectada, sin otorgar la verificación.
- **Tamaño excedido**: si una imagen supera los 5 MB, se rechaza antes de enviar, se identifica la imagen y se informa el límite, sin consumir intentos.
- **Nitidez o legibilidad insuficiente**: si el sistema detecta una imagen borrosa o ilegible, se informa cuál de las tres corregir; si el intento fue procesado, se descuenta un intento.
- **Gesto incorrecto o no detectado en la selfie**: se informa el gesto que debía realizarse y se descuenta un intento.
- **Desafío vencido**: no se permite enviar; se ofrece generar uno nuevo sin consumir intentos y sin perder las fotos ya seleccionadas.
- **Desafío reutilizado o no vigente**: el envío se rechaza, se solicita un nuevo gesto y no se consumen intentos.
- **Número de DNI distinto del registrado**: la solicitud pasa de inmediato a "Pendiente de revisión"; no se consumen los intentos restantes.
- **Selfie que no corresponde a la persona del DNI**: la solicitud pasa de inmediato a "Pendiente de revisión"; no se consumen los intentos restantes.
- **Tercer fallo de captura**: la cuenta pasa a "Pendiente de revisión" y se notifica al profesional, sin permitir un cuarto envío.
- **Cuenta ya verificada**: no se ofrece ni se permite un nuevo trámite; se muestra el estado verificado.
- **Solicitud pendiente de revisión**: no se permite cargar ni enviar; se explica que un administrador está evaluando el caso.
- **Perfil profesional inexistente**: se informa que primero debe completar su perfil profesional y se ofrece el camino para hacerlo.
- **DNI no registrado en el perfil**: se informa que debe cargar su DNI en la gestión de perfil antes de verificar y se ofrece el acceso correspondiente.
- **Falla transitoria del servicio de validación**: no se otorga la verificación, no se consume el intento, se conserva el gesto vigente y se ofrece reintentar.
- **Falla de red o del servidor al enviar**: no se duplica el intento, se conservan las fotos seleccionadas cuando el envío no fue procesado y se permite reintentar; si el resultado es incierto, se consulta el estado real antes de habilitar un nuevo envío.
- **Doble clic o envío repetido**: mientras el envío está en curso, la acción se deshabilita y no se generan intentos duplicados.
- **Sesión vencida durante el proceso**: se solicita volver a iniciar sesión y, al regresar, se consulta el estado real antes de permitir otro envío.
- **Cámara no disponible o permiso denegado**: el profesional puede continuar adjuntando archivos desde su dispositivo sin quedar bloqueado.
- **Rechazo administrativo**: la cuenta vuelve a "No verificada" con intentos disponibles y el profesional puede iniciar un nuevo proceso.
- **Imágenes del proceso**: nunca se muestran en el perfil público, ni a otros usuarios, ni se conservan en el navegador después de enviarlas o de abandonar la sección.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE ofrecer la sección "Verificar Identidad" desde el panel inicial del Profesional y desde la gestión de su perfil, con accesos visibles y coherentes entre sí.
- **FR-002**: La sección DEBE mostrar el estado vigente de la cuenta ("No verificada", "Pendiente de revisión" o "Verificada"), los intentos usados y disponibles, el gesto vigente cuando exista y una explicación del próximo paso.
- **FR-003**: El acceso y el uso de la funcionalidad DEBEN estar restringidos a usuarios autenticados con rol Profesional; Clientes y Administradores no deben ver el acceso ni operar la sección.
- **FR-004**: Si la sesión vence, el sistema DEBE redirigir al inicio de sesión y, tras autenticarse, devolver al profesional a la sección de verificación.
- **FR-005**: El sistema DEBE generar un gesto aleatorio por proceso, seleccionado del catálogo soportado (pulgar arriba, victoria, palma abierta, dedo índice arriba y puño cerrado), y asociarlo al intento correspondiente.
- **FR-006**: La pantalla DEBE mostrar el gesto solicitado con una instrucción visual inequívoca (representación y nombre) que coincida exactamente con el gesto exigido, e indicar que debe realizarse en la selfie.
- **FR-007**: El sistema DEBE informar la vigencia del desafío y, al vencer, impedir el envío y ofrecer generar uno nuevo sin consumir intentos y sin perder las fotos ya seleccionadas.
- **FR-008**: El sistema DEBE exigir exactamente tres imágenes por intento: frente del DNI, dorso del DNI y selfie realizando el gesto solicitado, bloqueando el envío si falta alguna o está vacía.
- **FR-009**: El profesional DEBE poder adjuntar archivos o tomar las fotos con la cámara del dispositivo cuando esté disponible, previsualizarlas, reemplazarlas y quitarlas antes de enviar.
- **FR-010**: El sistema DEBE validar en el cliente, antes de enviar, que cada imagen tenga formato JPG, JPEG o PNG y no supere los 5 MB, mostrando un mensaje específico que identifique la imagen a corregir.
- **FR-011**: El sistema DEBE mostrar los errores de nitidez, legibilidad, contenido o detección devueltos por la validación identificando explícitamente cuál de las tres imágenes corregir.
- **FR-012**: El sistema DEBE impedir el envío sin un gesto vigente y DEBE enviar el gesto correspondiente al desafío mostrado.
- **FR-013**: Mientras un envío está en curso, el sistema DEBE deshabilitar la acción, mostrar progreso e impedir envíos duplicados.
- **FR-014**: Si el envío falla por un problema de red o el resultado es incierto, el sistema DEBE consultar el estado real antes de habilitar un nuevo envío, conservar las fotos seleccionadas cuando el intento no fue procesado, informar el error y permitir reintentar sin volver a cargarlas, evitando intentos duplicados.
- **FR-015**: Cuando el resultado sea exitoso, el sistema DEBE reflejar de inmediato el estado "Verificada", confirmar el resultado al profesional y retirar la posibilidad de iniciar un nuevo trámite.
- **FR-016**: Cuando el intento falle por un error de captura, el sistema DEBE informar el motivo concreto, la imagen a corregir y los intentos restantes, y DEBE permitir un nuevo intento mientras queden intentos disponibles.
- **FR-017**: Cuando se detecte una inconsistencia de identidad (DNI distinto del registrado o rostro que no coincide), el sistema DEBE pasar la solicitud a "Pendiente de revisión", informar el motivo sin revelar datos sensibles del documento y no consumir los intentos restantes.
- **FR-018**: Cuando se registre el tercer fallo de captura, el sistema DEBE pasar la cuenta a "Pendiente de revisión", notificar al profesional dentro de la plataforma y bloquear nuevos envíos.
- **FR-019**: En estado "Pendiente de revisión", el sistema DEBE mostrar una pantalla informativa que explique la revisión administrativa y DEBE impedir la carga y el envío de nuevas fotos.
- **FR-020**: Cuando una falla transitoria del servicio de validación o del almacenamiento impida procesar el intento, el sistema DEBE informar un error reintentable, no consumir el intento y conservar el gesto vigente.
- **FR-021**: Después de cualquier intento procesado que no termine en "Verificada" ni "Pendiente de revisión", el sistema DEBE descartar las fotos enviadas y solicitar un nuevo gesto antes de habilitar otro envío.
- **FR-022**: Tras la resolución administrativa, el sistema DEBE reflejar el estado resultante: "Verificada" si se aprobó, o "No verificada" con intentos disponibles si se rechazó, habilitando un nuevo proceso en este último caso.
- **FR-023**: Cuando el profesional no tenga perfil profesional o no tenga DNI registrado, el sistema DEBE explicar la situación y ofrecer el acceso a la gestión de perfil correspondiente, sin permitir el envío.
- **FR-024**: El perfil público del profesional DEBE mostrar la distinción de identidad verificada cuando la cuenta esté en estado "Verificada", de forma clara y comprensible para el cliente.
- **FR-025**: El perfil público y cualquier vista accesible a terceros NO DEBEN mostrar, enlazar ni permitir descargar las imágenes del DNI ni la selfie del proceso.
- **FR-026**: La aplicación NO DEBE persistir las imágenes del proceso en almacenamiento local del navegador, caché persistente ni ningún mecanismo que sobreviva a la sesión de la pantalla; las previsualizaciones DEBEN descartarse al quitarlas, al enviarlas o al abandonar la sección.
- **FR-027**: La pantalla de captura DEBE mostrar un aviso de privacidad que indique que las imágenes no se publican en el perfil y se eliminan al finalizar el proceso.
- **FR-028**: La experiencia visual de la sección, del desafío de gesto, de la captura, de los estados y de la distinción pública DEBE respetar la identidad visual vigente del panel del Profesional y los tokens del sistema de diseño, sin introducir patrones ajenos a la referencia.
- **FR-029**: La sección DEBE ser usable en escritorio y en dispositivos móviles, con controles accesibles por teclado y mensajes de error asociados a la imagen correspondiente.

### Key Entities *(include if data involved)*

- **Estado de verificación del profesional**: situación vigente de la cuenta (No verificada, Pendiente de revisión o Verificada), con intentos usados, intentos disponibles, gesto vigente y motivo de bloqueo cuando corresponda.
- **Desafío de gesto**: instrucción aleatoria vigente que el profesional debe realizar en su selfie; incluye el código del gesto, su nombre, su representación visual y su fecha de vencimiento. Es de un solo uso.
- **Intento de verificación**: cada envío de las tres imágenes asociado a un desafío; registra el gesto esperado y detectado, los resultados de coincidencia de DNI, rostro y gesto, la nitidez, el motivo de fallo y el resultado (verificado, fallido reintentable o derivado a revisión).
- **Imagen de verificación**: fotografía del frente del DNI, del dorso del DNI o selfie con el gesto; debe cumplir formato y tamaño, es privada, no se publica y se elimina al finalizar el proceso.
- **Distinción de identidad verificada**: señal visible en el perfil público que comunica que la identidad del profesional fue verificada, sin exponer imágenes ni datos del documento.
- **Aviso de privacidad del proceso**: comunicación previa al envío que informa el carácter privado de las imágenes y su eliminación al finalizar la verificación.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un Profesional puede llegar a la sección "Verificar Identidad" desde su panel inicial y desde la gestión de su perfil en una sola acción desde cada punto de entrada.
- **SC-002**: El 90% de los profesionales que inician el trámite con fotografías válidas lo completa en menos de 3 minutos.
- **SC-003**: El 100% de los archivos con extensión no permitida o tamaño superior al límite se detecta antes del envío y el mensaje identifica explícitamente cuál de las tres imágenes corregir.
- **SC-004**: El 100% de los intentos exitosos refleja el estado "Verificada" en la pantalla del profesional en un máximo de 10 segundos y muestra la distinción en su perfil público.
- **SC-005**: El 0% de las imágenes del DNI y selfies queda accesible en el perfil público, en vistas de terceros o en almacenamiento persistente del navegador.
- **SC-006**: El 100% de los intentos fallidos informa el motivo, la imagen a corregir cuando corresponda y los intentos restantes; al tercer fallo se comunica el estado "Pendiente de revisión" y se bloquean nuevos envíos.
- **SC-007**: El 100% de los desafíos vencidos puede regenerarse sin consumir intentos y sin perder las fotos ya seleccionadas.
- **SC-008**: El 100% de las cuentas verificadas o pendientes de revisión no muestra el formulario de carga ni permite iniciar un nuevo trámite.
- **SC-009**: Al menos el 95% de los profesionales que completan el proceso declara haber entendido qué gesto debía realizar y qué foto debía corregir en caso de error.

## Assumptions

- La funcionalidad del backend ya está implementada para la US 34. Los estados, límites y resultados se rigen por el contrato documentado en `../altoque_backend/specs/34-verificacion-identidad-profesional/contracts/identity-verification-api.md`, que es la fuente de verdad: formatos JPG/JPEG/PNG, máximo de 5 MB por imagen, tres intentos para errores de captura, desafío de un solo uso con vigencia de 10 minutos y estados "No verificada", "Pendiente de revisión" y "Verificada".
- La validación de nitidez, legibilidad del documento, coincidencia de DNI, similitud facial y gesto se resuelve del lado del servidor. El cliente valida obligatoriedad, formato y tamaño antes de enviar, y muestra con precisión los motivos que devuelve el servidor.
- "Tres intentos consecutivos" se interpreta como un contador acumulativo por proceso aplicado a errores de captura. Las inconsistencias de identidad derivan de inmediato a revisión sin consumir los intentos restantes. Solo un rechazo administrativo reinicia el contador y habilita un nuevo proceso.
- La interfaz de administración para revisar y resolver solicitudes pendientes queda fuera del alcance de esta historia: el backend ya expone esa capacidad y podrá abordarse en una historia de administración separada. Esta historia solo refleja el estado "Pendiente de revisión" en la pantalla del profesional y su notificación dentro de la plataforma.
- El perfil profesional ya existe y contiene el DNI registrado (US 29/31). La corrección de datos personales y la carga del DNI se resuelven en la gestión de perfil existente; esta historia solo enlaza a ella cuando falta el dato.
- La distinción de identidad verificada se muestra en el perfil público del profesional. Los listados de búsqueda y favoritos quedan fuera de alcance porque hoy no exponen el estado de verificación de identidad.
- La leyenda de credenciales de la US 31 ("AlToque no verifica la autenticidad de la documentación técnica") se mantiene para las credenciales y matrículas. La distinción de identidad verificada es un concepto distinto y no implica validación de autenticidad del documento ante organismos públicos ni consultas a RENAPER.
- La captura con cámara se ofrece cuando el dispositivo y el navegador lo permiten; en todos los casos se mantiene disponible la selección de archivos como alternativa.
- Las notificaciones al profesional se realizan dentro de la plataforma; no se incorporan canales adicionales como correo o notificaciones push en esta historia.
- Las imágenes solo se retienen mientras la solicitud está pendiente de revisión y se eliminan al resolverse. El frontend no las persiste ni las incluye en ninguna respuesta o vista pública.
- No existen mockups específicos de la US 34 en `docs/ui-reference`; el diseño se apoya en las referencias vigentes del panel y el perfil profesional, respetando la constitución visual del proyecto.
- Quedan fuera de alcance: el flujo administrativo de resolución, la validación de autenticidad del documento ante organismos externos, el DNI digital en PDF, la revocación de la verificación por sanción o fraude, y cualquier cambio en los listados de búsqueda o favoritos.

# Feature Specification: Gestión y Carga de Portfolio del Profesional (US-33)

**Feature Branch**: `feature/us-33-cargar-portfolio-profesional`

**Created**: 2026-10-19

**Status**: Draft

**Input**: User description: "US-33-UI: Sección \"Mi Portfolio\" para el profesional. Como todavía no existe la pantalla de edición de perfil, vive en una página propia (ruta \"/mi-portfolio\") que luego se enlazará desde esa edición. El profesional puede ver su galería (máximo 5 fotos, con contador \"X/5\"), agregar fotos (jpg, jpeg o png, hasta 5 MB, con título y descripción opcionales de hasta 200 caracteres cada uno y contador de caracteres), previsualizar la imagen antes de subirla, editar los textos de una foto, reordenar las fotos con botones de mover a la izquierda o a la derecha, y eliminar una con confirmación. Puede quedar sin fotos (estado vacío con invitación a cargar la primera). Validaciones en el cliente antes de subir: tipo de archivo, peso y cupo restante, con mensaje claro; el backend se considera la fuente de verdad. Estados de UI: cargando (por foto), éxito, error y vacío; mientras se sube, el botón se deshabilita para evitar doble envío. Contrato del backend (base /api/v1/professionals/me/portfolio, requiere Authorization: Bearer, solo rol PROFESSIONAL): GET lista [{id (UUID string), title (puede ser null), description (puede ser null), imageUrl (URL absoluta), displayOrder}] ordenada por displayOrder; POST multipart (file, title, description) responde 201 con el item; PATCH /{id} con { title, description } donde null no cambia el campo y \"\" lo borra; DELETE /{id} responde 204; PUT /order con { itemIds: [uuid...] } debe incluir todos los ids actuales y responde la lista reordenada. Errores: 409 cupo lleno, 413 archivo mayor a 5 MB, 415 formato inválido, 400 archivo vacío o textos mayores a 200 o ids desajustados, 404 item inexistente o sin perfil, 401 sin sesión válida, 403 sin rol profesional. El cuerpo del error trae un campo message para mostrar al usuario. El front no tiene login: ante un 401 se muestra un mensaje de sesión no válida en lugar de redirigir, y el token se lee de un único lugar para poder inyectarlo en desarrollo. El título puede ser null, así que la UI debe tolerarlo; la galería pública existente del perfil del profesional (US 31) también debe mostrar el portfolio tolerando título nulo. Dependencia: la validación real del JWT en el backend todavía no existe, por lo que el desarrollo se hace contra un mock del API."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visualización de Galería, Estado Vacío y Contador de Cupo en Ruta Propia (Priority: P1)

Como profesional autenticado, quiero ingresar a la página propia "Mi Portfolio" (ruta `/mi-portfolio`) para consultar mis trabajos fotográficos ordenados de forma secuencial y monitorear mi cupo disponible ("X/5"), o encontrar una invitación clara a subir mi primera foto si mi portfolio está vacío.

**Why this priority**: Es el punto de entrada y la experiencia principal de la funcionalidad. Debido a que la pantalla integral de edición de perfil aún no existe, disponer de una página dedicada accesible en `/mi-portfolio` permite al profesional gestionar de forma aislada e inmediata su contenido, garantizando feedback instantáneo sobre su cupo.

**Independent Test**:
- Navegar directamente a `/mi-portfolio` con una cuenta sin fotos: comprobar que se exhiba el estado vacío con mensaje de invitación a cargar la primera foto y el contador indicando "0/5".
- Navegar a `/mi-portfolio` con una cuenta que tiene fotos cargadas: verificar que se muestre la galería ordenada por su posición de despliegue (`displayOrder`), con el contador reflejando exactamente la cantidad cargada (ej. "3/5") y renderizando fotos sin título limpiamente sin errores ni textos rotos.

**Acceptance Scenarios**:

1. **Given** un profesional que accede a la ruta `/mi-portfolio` y no posee fotos cargadas, **When** la página completa la carga, **Then** visualiza un estado vacío con una invitación visual a cargar su primera foto y el contador de cupo indicando "0/5".
2. **Given** un profesional con fotos cargadas en su portfolio, **When** accede a `/mi-portfolio`, **Then** visualiza las fotos ordenadas de acuerdo con su posición relativa (`displayOrder`) y el contador exhibe exactamente la cantidad actual de fotos sobre el límite permitido (por ejemplo, "3/5").
3. **Given** una foto en la galería que posee título nulo (`null`) o vacío, **When** se renderiza en la galería de `/mi-portfolio`, **Then** la foto se muestra adecuadamente sin título, sin la cadena literal `"null"` ni espacios rotos.

---

### User Story 2 - Carga de Nueva Foto con Previsualización y Validaciones de Cliente (Priority: P1)

Como profesional con cupo disponible, quiero seleccionar una imagen desde mi dispositivo, previsualizarla inmediatamente antes de subirla, completar opcionalmente un título y una descripción de hasta 200 caracteres con contador en tiempo real, y confirmar la subida, para enriquecer mi portfolio con muestras representativas de mi trabajo.

**Why this priority**: La subida de imágenes es la acción central que permite poblar el portfolio. Las validaciones en cliente y el bloqueo del botón evitan llamadas fallidas y envíos duplicados.

**Independent Test**:
- Seleccionar un archivo JPG, JPEG o PNG de hasta 5 MB: comprobar que la previsualización aparezca en pantalla de inmediato antes de confirmar la subida.
- Completar título y descripción observando que los contadores actualicen en tiempo real (0/200).
- Confirmar la subida: verificar que el botón se deshabilite instantáneamente con indicador de progreso, que se incorpore la foto a la galería y el contador incremente en 1.
- Seleccionar un archivo mayor a 5 MB o un formato no permitido (ej. PDF, GIF): constatar que el cliente rechace el archivo inmediatamente con un mensaje de validación claro sin emitir peticiones de red.

**Acceptance Scenarios**:

1. **Given** un profesional en `/mi-portfolio` con cupo disponible (< 5 fotos), **When** selecciona un archivo JPG, JPEG o PNG de hasta 5 MB, **Then** el sistema presenta una previsualización inmediata de la imagen y habilita los campos opcionales de título y descripción con contadores "0/200".
2. **Given** una imagen previsualizada y campos válidos dentro del límite de 200 caracteres, **When** el profesional presiona el botón de confirmación de subida, **Then** el botón se deshabilita instantáneamente mostrando un indicador de progreso, se envía la foto y al finalizar exitosamente se muestra feedback de éxito y la foto se incorpora a la galería actualizando el contador a "X/5".
3. **Given** un archivo que supera los 5 MB o posee una extensión no permitida (ej. PDF, GIF, SVG o ejecutable), **When** el usuario intenta seleccionarlo o subirlo, **Then** el sistema interrumpe la acción en el cliente, muestra un mensaje descriptivo del error y mantiene habilitada la interfaz sin realizar peticiones de red.
4. **Given** una galería que ya tiene 5 fotos cargadas ("5/5"), **When** el profesional visualiza la página, **Then** la opción de agregar fotos se muestra bloqueada/deshabilitada con un mensaje indicando que se ha alcanzado el límite de 5 fotos.

---

### User Story 3 - Edición de Textos de Fotos Existentes (Priority: P2)

Como profesional, quiero modificar el título o la descripción de una foto ya publicada en mi galería, o vaciar dichos textos si deseo remover la información textual previa, para mantener actualizados los detalles de mis trabajos sin tener que volver a cargar la imagen.

**Why this priority**: Brinda autonomía al profesional para realizar correcciones o actualizaciones en los textos de forma ágil.

**Independent Test**:
- En una foto existente de la galería, ingresar a la edición de textos, cambiar el título o descripción respetando el límite de 200 caracteres y guardar: comprobar que se actualice inmediatamente en la interfaz.
- Borrar por completo el contenido de un campo de texto: verificar que se envíe la solicitud de borrado (cadena vacía `""`) y que la tarjeta visual pase a mostrar la foto sin texto.

**Acceptance Scenarios**:

1. **Given** una foto existente en la galería, **When** el profesional edita su título o descripción dentro del límite de 200 caracteres y confirma los cambios, **Then** el sistema guarda las modificaciones y actualiza la tarjeta visual de la foto con los nuevos textos.
2. **Given** una foto con título o descripción existentes, **When** el usuario borra por completo el contenido del campo (dejándolo vacío) y confirma, **Then** el sistema persiste la eliminación del texto y la foto se visualiza limpiamente sin dicho texto.
3. **Given** el formulario de edición de textos, **When** el profesional intenta ingresar más de 200 caracteres, **Then** el sistema bloquea caracteres adicionales o muestra un indicador de exceso impidiendo el guardado.

---

### User Story 4 - Eliminación de Fotos con Confirmación Previa Obligatoria (Priority: P2)

Como profesional, quiero eliminar una foto de mi galería cuando ya no sea representativa de mis servicios, requiriendo una confirmación explícita previa para evitar borrados accidentales, liberando cupo para cargar otra imagen en el futuro.

**Why this priority**: Garantiza la gestión segura del cupo estricto de 5 fotos y protege al usuario contra pérdidas accidentales de contenido mediante una barrera de confirmación.

**Independent Test**:
- Presionar el botón de eliminar en una foto: constatar que aparezca un diálogo o modal accesible de confirmación bloqueando interacciones de fondo.
- Cancelar la confirmación: comprobar que el diálogo se cierre y la foto continúe en la galería sin cambios.
- Confirmar la eliminación: comprobar que la foto sea removida de la galería, se informe el éxito y el contador decremente en 1 (por ejemplo, de "5/5" a "4/5"), rehabilitando la opción de subir una nueva foto.
- Si se elimina la única foto existente: comprobar que la interfaz transicione limpiamente al estado vacío ("0/5").

**Acceptance Scenarios**:

1. **Given** una foto en la galería, **When** el profesional presiona la opción de eliminar, **Then** se abre un diálogo de confirmación accesible que advierte sobre la acción destructiva e impide la interacción con el fondo.
2. **Given** el diálogo de confirmación abierto, **When** el profesional selecciona cancelar, **Then** el diálogo se cierra y la foto permanece en la galería sin alteraciones.
3. **Given** el diálogo de confirmación abierto, **When** el profesional confirma la eliminación, **Then** la foto es removida de la galería, se muestra una notificación de éxito y el contador de fotos se decrementa en 1, liberando cupo.
4. **Given** una galería con exactamente 1 foto ("1/5"), **When** el profesional confirma la eliminación de dicha foto, **Then** la galería pasa automáticamente al estado vacío ("0/5") con la invitación a subir la primera foto.

---

### User Story 5 - Reordenamiento de Fotos con Botones Izquierda / Derecha (Priority: P2)

Como profesional, quiero reordenar las fotos de mi galería utilizando botones direccionales ("mover a la izquierda" y "mover a la derecha") para definir fácilmente qué trabajos se exhiben en primer lugar ante los clientes.

**Why this priority**: Proporciona un mecanismo de reordenamiento intuitivo, predecible y altamente accesible sin las complejidades de interfaces táctiles o de arrastre (drag-and-drop).

**Independent Test**:
- Con 2 o más fotos en la galería, verificar que la primera foto tenga el botón de mover a la izquierda deshabilitado y la última tenga el de mover a la derecha deshabilitado.
- Pulsar el botón para mover una foto a la derecha o izquierda: verificar que intercambie su posición con la foto adyacente y que se envíe la totalidad de identificadores actuales en el nuevo orden al servidor.
- Simular un fallo del servidor al guardar el orden: comprobar que la interfaz revierta visualmente a la posición anterior (rollback) y muestre un mensaje de error claro.

**Acceptance Scenarios**:

1. **Given** una foto situada en la primera posición de la galería, **When** el profesional visualiza sus controles de orden, **Then** el botón de "mover a la izquierda" se encuentra deshabilitado.
2. **Given** una foto situada en la última posición de la galería, **When** el profesional visualiza sus controles de orden, **Then** el botón de "mover a la derecha" se encuentra deshabilitado.
3. **Given** una foto con controles direccionales habilitados, **When** el profesional presiona "mover a la derecha" o "mover a la izquierda", **Then** la foto intercambia su posición visual con la adyacente y se envía la lista completa de identificadores actuales en el nuevo orden para su persistencia.
4. **Given** una operación de reordenamiento en curso, **When** el servidor rechaza o falla la petición, **Then** la interfaz restaura el orden previo en la pantalla (rollback) y presenta una alerta con el mensaje descriptivo del error.

---

### User Story 6 - Manejo de Errores de Servidor y Sesión No Válida (Priority: P2)

Como profesional o usuario, quiero que la interfaz me comunique claramente cualquier error ocurrido en el servidor (errores 400, 401, 403, 404, 409, 413 o 415) mediante el mensaje provisto por el backend, y que ante una sesión no válida (401) se muestre un mensaje explicativo en la propia página en lugar de redirigir a un login inexistente, de modo que entienda qué ocurrió sin interrupciones abruptas.

**Why this priority**: Al no existir actualmente una pantalla ni flujo de inicio de sesión en el frontend, la redirección ante un error 401 rompería la experiencia de usuario. Mostrar el mensaje en la propia página y centralizar la lectura del token permite un desarrollo y testing fluidos.

**Independent Test**:
- Simular una respuesta 401 (sin sesión válida o token expirado): verificar que la interfaz capture el error y muestre en la propia página un mensaje indicando que la sesión no es válida, sin intentar redirigir a una ruta de login inexistente.
- Simular una respuesta 403 (sin rol profesional): comprobar que se muestre un aviso indicando permisos insuficientes.
- Simular respuestas de error 400, 404, 409, 413 y 415: verificar que la interfaz extraiga y exhiba visiblemente el contenido del campo `message` retornado por el servidor.

**Acceptance Scenarios**:

1. **Given** una petición al portfolio rechazada con código 401 (sin sesión válida o token no válido), **When** se procesa la respuesta, **Then** la interfaz muestra en la propia página un mensaje visible indicando que la sesión no es válida, sin realizar ninguna redirección externa o de ruta.
2. **Given** una petición rechazada con código 403 (sin rol profesional), **When** se procesa la respuesta, **Then** la interfaz exhibe un mensaje indicando que el acceso es exclusivo para usuarios con rol profesional.
3. **Given** una respuesta de error del servidor con códigos 400, 404, 409, 413 o 415 que incluya un campo `message` en el cuerpo, **When** la interfaz captura el error, **Then** dicho mensaje se presenta directamente al usuario en un banner o notificación de error.

---

### User Story 7 - Tolerancia a Títulos Nulos en Galería Pública del Perfil del Profesional US-31 (Priority: P2)

Como visitante o cliente que consulta el perfil público de un profesional (US-31), quiero explorar su galería de portfolio previa visualizando los trabajos de forma armónica aun cuando alguna foto no tenga título asignado (`title: null`), evitando textos "null" o tarjetas rotas.

**Why this priority**: La galería de portfolio existente de la US-31 actualmente presupone títulos en texto obligatorio. Ajustarla para tolerar valores nulos evita regresiones y garantiza una presentación estética y consistente del portfolio público.

**Independent Test**:
- Consultar el perfil público de un profesional (US-31) que posea fotos con título y fotos con `title: null`: comprobar que la galería pública renderice todas las fotos sin mostrar `"null"`, sin etiquetas vacías y sin alterar el layout visual ni los accesos de apertura modal.

**Acceptance Scenarios**:

1. **Given** un profesional con fotos en su portfolio donde al menos una posee `title: null`, **When** un cliente visualiza su perfil público en la vista de US-31, **Then** la galería existente renderiza la imagen limpiamente sin mostrar la cadena `"null"` y sin desajustes visuales.
2. **Given** una foto con `title: null` en el perfil público, **When** el usuario interactúa con ella o examina su detalle, **Then** la interfaz omite el título o utiliza una alternativa genérica accesible sin romper la accesibilidad ni el diseño.

---

### Edge Cases

- **Intento de subir una sexta foto con cupo completo**: El control de carga permanece bloqueado en el cliente mostrando "Límite de 5 fotos alcanzado". Si existiera un envío concurrente que reciba un error 409 del servidor, la UI muestra el mensaje recibido y sincroniza el listado.
- **Archivo con formato no admitido (SVG, PDF, GIF, ejecutable)**: Al intentar seleccionar un archivo que no sea JPG, JPEG o PNG, el cliente lo bloquea de inmediato mostrando: "Formato no válido. Solo se admiten archivos JPG, JPEG o PNG".
- **Archivo superior a 5 MB**: Si el archivo pesa más de 5 MB, el cliente detiene la subida y muestra: "El archivo supera el tamaño máximo permitido de 5 MB".
- **Clics rápidos repetidos en el botón de subida**: Al hacer clic, el botón se deshabilita instantáneamente y muestra un estado de carga, impidiendo dobles envíos.
- **Sesión no válida o token expirado (401)**: Como el frontend no tiene flujo de login implementado, la aplicación muestra un mensaje de sesión no válida en la interfaz en lugar de redirigir.
- **Usuario sin rol profesional (403)**: El cliente captura la respuesta y presenta un aviso indicando que se requiere rol profesional.
- **Título o descripción nulos, vacíos o con solo espacios**: Se tratan como ausencia de contenido; una cadena vacía enviada en edición borra el campo (`""`), y la visualización nunca muestra "null" ni cajas vacías.
- **Reordenamiento en extremos de la lista**: La primera foto tiene inhabilitado el botón "mover a la izquierda" y la última foto tiene inhabilitado el botón "mover a la derecha".
- **Pérdida de conexión durante la subida**: La interfaz captura el error de red, rehabilita los controles y notifica el problema invitando a reintentar.
- **Error del servidor al reordenar**: La interfaz revierte visualmente al orden previo (rollback) e informa el error al usuario mediante el mensaje recibido.
- **Eliminación de la última foto**: Al borrar la única foto restante ("1/5"), la interfaz transiciona fluidamente al estado vacío ("0/5") con la invitación a subir la primera foto.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La funcionalidad de portfolio DEBE residir temporalmente en una página propia accesible en la ruta `/mi-portfolio`, permitiendo su posterior vinculación a la pantalla de edición de perfil una vez que ésta exista.
- **FR-002**: La interfaz DEBE permitir al profesional visualizar su galería completa de fotos (máximo 5 fotos) ordenada según el campo `displayOrder`.
- **FR-003**: La interfaz DEBE exhibir de manera visible un contador de cupo con el formato exacto "X/5", donde X refleja la cantidad actual de fotos publicadas.
- **FR-004**: Si la galería tiene 0 fotos, el sistema DEBE mostrar un estado vacío con una invitación amigable a subir la primera foto.
- **FR-005**: El sistema DEBE permitir seleccionar imágenes en formatos JPG, JPEG o PNG de hasta 5 MB de tamaño por archivo.
- **FR-006**: El sistema DEBE validar en el cliente el formato del archivo, el peso máximo (<= 5 MB) y el cupo restante (< 5 fotos) antes de iniciar cualquier envío hacia el backend, con mensajes claros ante cualquier incumplimiento.
- **FR-007**: El sistema DEBE generar una previsualización de la imagen en el cliente inmediatamente después de seleccionarla y antes de confirmar su subida.
- **FR-008**: El formulario de carga DEBE disponer de campos opcionales para título y descripción, limitados estrictamente a 200 caracteres cada uno, con un contador de caracteres en tiempo real.
- **FR-009**: Al iniciar la subida de una foto, el botón de envío DEBE deshabilitarse automáticamente y mostrar un estado de carga explícito para prevenir dobles envíos.
- **FR-010**: La interfaz DEBE permitir editar el título y la descripción de fotos existentes, permitiendo actualizar sus textos o borrarlos por completo (enviando cadena vacía `""`).
- **FR-011**: La interfaz DEBE permitir el reordenamiento de fotos mediante botones individuales de "mover a la izquierda" y "mover a la derecha", inhabilitando la opción de mover a la izquierda en la primera foto y a la derecha en la última foto.
- **FR-012**: El reordenamiento DEBE persistirse enviando la totalidad de identificadores actuales de la galería en su nueva secuencia; si la operación falla, la interfaz DEBE revertir visualmente al orden anterior y mostrar un mensaje de error.
- **FR-013**: Toda eliminación de una foto DEBE requerir confirmación explícita mediante un modal accesible que bloquee interacciones de fondo antes de ejecutar el borrado.
- **FR-014**: La interfaz DEBE soportar cuatro estados visuales bien definidos: cargando (indicador por foto/operación), éxito (confirmación de acción), error (mensaje descriptivo) y vacío (galería sin fotos).
- **FR-015**: La interfaz DEBE tolerar valores nulos (`null`) en el título tanto en la vista propia `/mi-portfolio` como en la galería pública existente del perfil del profesional (US-31), mostrándolas limpiamente sin la cadena `"null"` ni espacios desalineados.
- **FR-016**: Ante cualquier respuesta de error del servidor, la interfaz DEBE extraer y mostrar prioritariamente el texto del campo `message` presente en el cuerpo de la respuesta.
- **FR-017**: Dado que el frontend no cuenta con pantalla de login, ante un error 401 (sin sesión válida o token no válido) el sistema DEBE mostrar un mensaje descriptivo de sesión no válida en la propia interfaz en lugar de redirigir.
- **FR-018**: El token de autorización para las peticiones DEBE leerse de un único punto centralizado en el cliente, permitiendo su inyección manual para fines de desarrollo y pruebas locales.
- **FR-019**: El backend se considera la fuente de verdad definitiva; ante discrepancias o fallos de red, la interfaz DEBE sincronizar el listado local contra los datos provistos por el servidor.

### Key Entities *(include if feature involves data)*

- **PortfolioItem**: Entidad que modela un trabajo o fotografía dentro de la galería del profesional.
  - `id`: Identificador único (UUID en formato texto).
  - `title`: Título descriptivo (texto opcional/anulable, máximo 200 caracteres).
  - `description`: Descripción o detalle del trabajo (texto opcional/anulable, máximo 200 caracteres).
  - `imageUrl`: Dirección URL absoluta a la imagen alojada.
  - `displayOrder`: Número entero que determina la posición relativa de la foto en la galería.
- **PortfolioGallery**: Entidad que representa la colección de fotos del profesional activo.
  - `items`: Lista de 0 a 5 elementos `PortfolioItem` ordenados por `displayOrder`.
  - `count`: Cantidad actual de elementos (0 a 5).
  - `isFull`: Booleano que indica si se alcanzó el cupo máximo de 5 fotos.
- **PortfolioError**: Estructura de error recibida desde el backend.
  - `message`: Mensaje explicativo legible para el usuario final.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El profesional puede seleccionar una foto válida, previsualizarla y completar la subida en la ruta `/mi-portfolio` en menos de 30 segundos en condiciones normales de uso.
- **SC-002**: El 100% de los intentos de carga con formatos no permitidos, archivos superiores a 5 MB o cuando el cupo ya alcanzó las 5 fotos son bloqueados en el cliente sin generar peticiones de red innecesarias.
- **SC-003**: Cero (0) incidencias de subidas duplicadas por pulsaciones rápidas repetidas gracias a la inhabilitación inmediata del botón y despliegue del estado de carga.
- **SC-004**: El 100% de las fotos con títulos nulos o vacíos se visualizan de manera armónica sin mostrar la cadena `"null"` ni espacios rotos, tanto en `/mi-portfolio` como en la galería pública del perfil del profesional (US-31).
- **SC-005**: El 100% de las eliminaciones requieren confirmación previa obligatoria en modal, evitando borrados accidentales de contenido.
- **SC-006**: El 100% de los errores devueltos por el servidor exhiben en pantalla el mensaje provisto en el campo `message`, y ante un error 401 se muestra el mensaje de sesión no válida en la propia página sin producir redirecciones a rutas inexistentes.

---

## Assumptions & External Dependencies

- **Ubicación de la Vista**: Al no existir aún la pantalla integral de edición de perfil, la funcionalidad se implementa de manera autónoma en la ruta `/mi-portfolio` para ser vinculada en el futuro.
- **Ausencia de Flujo de Login y Gestión del Token**: El frontend no cuenta con un sistema de login; el token de autorización se lee desde un único punto centralizado (por ejemplo, variable de entorno o almacenamiento local configurable) para facilitar su inyección durante el desarrollo, y ante respuestas 401 se presenta un mensaje informativo en pantalla en lugar de redirigir.
- **Dependencia de Backend y Mocking**: La validación real de JWT en el backend todavía no se encuentra disponible, por lo que el desarrollo y pruebas se realizarán contra un mock de la API que cumpla fielmente con el contrato definido (`/api/v1/professionals/me/portfolio`).
- **Mecanismo de Reordenamiento**: El reordenamiento se realiza mediante botones direccionales ("mover a la izquierda" y "mover a la derecha"), prescindiendo de dependencias complejas de drag-and-drop.
- **Galería Pública Existente (US-31)**: El componente de galería pública existente en el perfil del profesional se adapta para aceptar `title: string | null`, asegurando total compatibilidad y ausencia de regresiones visuales.

---

## Out of Scope (Fuera de Alcance)

- Implementación de pantallas o flujos de inicio de sesión (login) o registro de usuarios.
- Pantalla completa de edición de perfil profesional (la funcionalidad queda aislada en `/mi-portfolio`).
- Modificaciones estructurales o cambios de lógica en los servicios del backend.
- Subida múltiple simultánea por lotes (la carga se realiza individualmente foto por foto).

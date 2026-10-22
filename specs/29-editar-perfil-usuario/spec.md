# Feature Specification: Edición del Perfil de Usuario (US 29)

**Feature Branch**: `feature/us-29-editar-perfil-usuario`

**Created**: 2026-10-20

**Status**: Draft

**Input**: User description: "Historia de usuario (frontend): Como Usuario quiero editar mi perfil para mantener mis datos actualizados. Criterios de aceptación: El cliente puede editar sus datos personales: nombre, foto, teléfono y ubicación. El profesional puede editar sus datos técnicos: especialidad, matrícula/credenciales, portfolio y disponibilidad. Los campos obligatorios no pueden guardarse vacíos. Los cambios guardados deben reflejarse inmediatamente en el perfil. La plataforma permite cargar, almacenar y consultar documentación profesional, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos. Alcance: SOLO este repositorio (frontend). Fuente de verdad técnica: specs/29-editar-perfil-usuario/contracts/backend-profile-api.yaml (provisional, rama backend en desarrollo)."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Edición de datos personales del Cliente (Priority: P1)

Como Cliente autenticado de AlToque, quiero ingresar a la edición de mi perfil para actualizar mi nombre completo, foto de perfil (URL), teléfono de contacto y zona de ubicación aproximada, asegurando que mis datos se encuentren al día para las contrataciones con profesionales.

**Why this priority**: Es la funcionalidad central para el rol Cliente en esta historia. Permite mantener actualizados los canales de contacto y la información de geolocalización que observan los profesionales al responder cotizaciones o coordinar visitas.

**Independent Test**: Iniciar sesión como Cliente, navegar a la edición de perfil, modificar el nombre, teléfono, zona y URL de foto, guardar cambios y verificar que la interfaz actualice inmediatamente los datos mostrados en la vista de perfil propio y en la barra superior.

**Acceptance Scenarios**:

1. **Given** un Cliente autenticado en la pantalla de edición de perfil, **When** actualiza su `full_name` con un texto válido (no vacío ni espacios en blanco), `phone`, `location_zone` y `profile_photo_url`, y presiona "Guardar cambios", **Then** el sistema despacha `PATCH /api/v1/clients/me/profile`, actualiza el perfil con la respuesta del backend, muestra una notificación de éxito ("Cambios guardados.") y refleja de inmediato los datos modificados.
2. **Given** un Cliente editando su perfil, **When** borra completamente el campo opcional `phone` o `location_zone` (cadena vacía) y guarda, **Then** el sistema envía `""` en el payload PATCH y el perfil almacena y muestra dicho campo como "Sin completar".
3. **Given** un Cliente editando su perfil, **When** intenta guardar dejando el campo obligatorio `full_name` vacío o con puros espacios en blanco, **Then** el formulario bloquea el envío en el cliente, muestra el mensaje de error "El nombre no puede quedar vacío." y no emite petición de red.
4. **Given** un Cliente en la edición de perfil, **When** visualiza el campo de correo electrónico, **Then** el correo se muestra en estado de solo lectura (deshabilitado) con un mensaje aclaratorio indicando que es el correo de acceso y no puede modificarse desde dicha vista.

---

### User Story 2 - Edición de datos técnicos y disponibilidad del Profesional (Priority: P1)

Como Profesional autenticado, quiero editar mis datos técnicos (nombre completo, teléfono, URL de foto de perfil, selección de especialidades y disponibilidad operativa) para comunicar de forma certera mis servicios y controlar si estoy disponible para recibir nuevas solicitudes de trabajo.

**Why this priority**: Es la funcionalidad nuclear para el rol Profesional. Define la visibilidad del profesional en el marketplace y su oferta de especialidades ante los clientes.

**Independent Test**: Iniciar sesión como Profesional, acceder a la edición de perfil, modificar el estado de disponibilidad (`active`), modificar las especialidades seleccionadas, guardar los cambios y verificar que el perfil propio refleje la nueva disponibilidad y especialidades.

**Acceptance Scenarios**:

1. **Given** un Profesional autenticado en la edición de perfil, **When** modifica su nombre completo, teléfono, URL de foto, conmuta su disponibilidad (`active: true/false`) y actualiza sus especialidades (asegurando al menos una especialidad seleccionada), **Then** el sistema despacha `PATCH /api/v1/professionals/me/profile`, persiste los cambios y los refleja inmediatamente en la interfaz.
2. **Given** un Profesional con disponibilidad activa (`active: true`), **When** cambia el interruptor o selector a inactivo (`active: false`) y guarda, **Then** el perfil propio se actualiza reflejando el estado no disponible, advirtiendo que su perfil público no responderá a consultas de clientes mientras se encuentre inactivo (404 en ficha pública).
3. **Given** un Profesional en la edición de especialidades, **When** intenta quitar una de sus especialidades existentes, **Then** el sistema solicita confirmación explícita previa advirtiendo que, al no haber catálogo público, no podrá volver a agregarla desde la interfaz; y si intenta quitar la última restante, el sistema bloquea la acción indicando que debe conservar al menos una especialidad antes de guardar.
4. **Given** un Profesional cuyo perfil no incluye el campo `phone` en la respuesta de la API (campo ausente en el payload), **When** la pantalla de perfil y el formulario se renderizan, **Then** la interfaz maneja la ausencia interpretándola como "Sin completar" sin generar errores de renderizado.

---

### User Story 3 - Carga, almacenamiento y consulta de credenciales técnicas y documentación (Priority: P1)

Como Profesional autenticado, quiero registrar credenciales técnicas (matrícula oficial, certificación o declaración jurada) y subir el documento respaldatorio en formato PDF o imagen de hasta 5 MB, de modo que pueda documentar mi capacitación técnica, dejando en claro que "AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos".

**Why this priority**: Brinda respaldo técnico y transparencia al perfil profesional, implementando el ciclo de registro de credenciales y subida segura de comprobantes documentales.

**Independent Test**: Registrar una credencial con tipo, título, emisor y número; posteriormente subir un comprobante documental (PDF o JPG menor a 5 MB) y consultar su visualización mediante cliente autenticado.

**Acceptance Scenarios**:

1. **Given** un Profesional en la sección de credenciales de la edición de perfil, **When** completa el formulario de registro de credencial con tipo (`OFFICIAL_LICENSE`, `SWORN_STATEMENT` o `TECHNICAL_CERTIFICATION`), título obligatorio, emisor y número de matrícula/credencial, **Then** el sistema emite `POST /api/v1/professionals/me/credentials` con payload `{ type, title, issuer, licenseNumber }`, la credencial se crea con estado inicial `PENDING` y se muestra en la lista.
2. **Given** una credencial registrada, **When** el Profesional selecciona un comprobante documental (PDF, JPG, JPEG o PNG de hasta 5 MB) y confirma su subida, **Then** el sistema envía `POST /api/v1/professionals/me/credentials/{credentialId}/document` vía `multipart/form-data`, reemplaza cualquier documento previo, mantiene el estado `PENDING` y confirma la carga exitosa.
3. **Given** un archivo que supera los 5 MB o no corresponde a los tipos MIME permitidos (`application/pdf`, `image/jpeg`, `image/png`), **When** el Profesional intenta seleccionarlo, **Then** la validación del cliente bloquea la subida mostrando el error correspondiente ("El archivo supera el límite máximo de 5 MB" o "Formato no permitido") sin realizar peticiones de red.
4. **Given** un Cliente autenticado consultando un profesional activo o el propio Profesional consultando su credencial, **When** solicita ver el documento respaldatorio, **Then** el frontend invoca `GET /api/v1/professionals/{publicId}/credentials/{credentialId}/document` adjuntando el token de sesión en la cabecera `Authorization: Bearer`, descarga el contenido como Blob binario y lo presenta en un visor accesible o descarga segura, sin recurrir a etiquetas directas `<a href>` o `<img src>` no autenticadas.
5. **Given** cualquier vista de credenciales (propia o pública), **When** se renderizan las credenciales y documentos, **Then** la interfaz muestra la leyenda visible obligatoria ("AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos") y en ningún caso muestra la credencial como "Verificada" ni utiliza distintivos de verificación oficial por parte de AlToque.

---

### User Story 4 - Navegación a "Mi perfil", "Editar perfil" y enlace al Portfolio (Priority: P2)

Como Usuario autenticado (Cliente o Profesional), quiero acceder a mi perfil desde la barra superior de navegación, visualizar mis datos consolidados y tener enlaces directos hacia "Editar perfil" y hacia "Mi Portfolio" (en caso de profesionales), para recorrer fluidamente la gestión de mi cuenta.

**Why this priority**: Establece la arquitectura de navegación e integración de las pantallas de perfil de usuario y conecta con la funcionalidad existente de Portfolio (US 33).

**Independent Test**: Iniciar sesión, hacer clic en el avatar o nombre en la barra de navegación, acceder a la vista de perfil propio, pulsar "Editar perfil" para abrir el formulario, y en el caso de profesionales presionar el botón "Mi Portfolio" para navegar a `/mi-portfolio`.

**Acceptance Scenarios**:

1. **Given** un usuario autenticado en cualquier pantalla del sitio, **When** despliega el menú de usuario en el encabezado y selecciona "Mi perfil", **Then** la aplicación navega a la ruta de perfil propio correspondiente a su rol.
2. **Given** un usuario en la vista de su perfil propio, **When** presiona el botón "Editar perfil", **Then** navega a la vista de edición de perfil cargada con los datos actuales.
3. **Given** un Profesional en la pantalla de edición de perfil, **When** visualiza el bloque de Portfolio, **Then** se muestra un acceso con el botón "Mi Portfolio (X de 5 fotos)" que al ser presionado navega hacia la ruta `/mi-portfolio`.

---

### User Story 5 - Resiliencia ante fallos de servidor, validaciones y sesión inválida (Priority: P2)

Como Usuario, quiero recibir mensajes de error comprensibles cuando los datos ingresados no cumplan las reglas del servidor o existan problemas de red o sesión, para poder corregirlos sin perder el trabajo realizado.

**Why this priority**: Protege la experiencia de usuario y asegura que los errores HTTP devueltos por el backend (400, 401, 403, 404, 413, 415) sean procesados y comunicados claramente.

**Independent Test**: Provocar un error 400 por nombre con espacios en el servidor, un error 413 por archivo pesado, y un 401 por token expirado, comprobando los mensajes visuales.

**Acceptance Scenarios**:

1. **Given** un intento de guardado donde el backend responde 400 con un mensaje de validación en el campo `message`, **When** se recibe la respuesta, **Then** el formulario extrae el mensaje y lo despliega en un banner de error visible.
2. **Given** un error 401 (sesión no válida o expirada) al consultar o editar el perfil, **When** la respuesta es capturada, **Then** la interfaz informa que la sesión ha expirado y requiere reautenticación, evitando estados inconsistentes o bloqueos de pantalla.
3. **Given** un intento de subir un documento para una credencial inexistente o que responde 403 / 404 por permisos o titularidad, **When** falla la solicitud, **Then** el sistema presenta el error "Credencial no disponible o no encontrada" sin exponer detalles internos de seguridad.

---

### Edge Cases

- **Nombre con solo espacios en blanco**: El cliente valida y bloquea cadenas compuestas únicamente por espacios; si llegase al backend, este responde 400 (`@NotBlank`).
- **Profesional sin teléfono (`phone` ausente en JSON)**: El backend puede omitir la propiedad en lugar de enviar `null`. El frontend debe verificar `"phone" in response` y asignar `null` o valor vacío por defecto.
- **Lista de especialidades vacía**: Al actualizar el perfil técnico, si el usuario desmarca todas las especialidades, el frontend impide el envío porque el backend rechaza listas vacías con 400.
- **Acceso a documento de profesional inactivo por parte de un cliente**: Si un cliente intenta ver el documento de un profesional que cambió a `active: false`, el backend responde 404; el visor debe mostrar un mensaje "El documento no está disponible".
- **Descarga autenticada de documentos**: Al no poder usarse tags `<a href>` directos para descargar archivos protegidos, el frontend debe solicitar el archivo vía `apiClient` con `responseType: 'blob'`, generar una URL de objeto (`URL.createObjectURL(blob)`) y revocarla una vez completada la visualización o descarga para prevenir fugas de memoria.
- **Discrepancia de código 403 vs 404 en subida de documentos**: El contrato YAML especifica 403 si la credencial no pertenece al profesional, pero la política general del backend puede devolver 404 para no divulgar la existencia de identificadores ajenos. La UI tratará ambos códigos de forma unificada como "Credencial no disponible".
- **Sesión guardada previa sin rol (`role` ausente en `localStorage`)**: Si el navegador contiene una sesión previa persistida sin el atributo `role`, el sistema debe tratarla como incompleta e instruir al usuario a iniciar sesión nuevamente (redirigiendo a `/login` o requiriendo reautenticación), sin romper la pantalla ni generar excepciones no controladas.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE proveer vistas dedicadas para la visualización del perfil propio y para la edición del perfil, accesibles para usuarios autenticados.
- **FR-002**: Para el rol Cliente, el sistema DEBE consultar el perfil propio mediante `GET /api/v1/clients/me/profile` y actualizarlo mediante `PATCH /api/v1/clients/me/profile`.
- **FR-003**: En la actualización de Cliente (`PATCH /api/v1/clients/me/profile`), el payload DEBE respetar los nombres de campo en snake_case: `full_name`, `phone`, `profile_photo_url` y `location_zone`.
- **FR-004**: En la respuesta de Cliente (`ClientProfileResponseDTO`), el sistema DEBE mapear las propiedades devueltas en camelCase: `clientId`, `fullName`, `phone`, `avatarUrl`, `approximateZone`, `memberSince`, `averageRating`, `totalReviewsCount`, `totalRequestsCount`, `completedHiringsCount` y `reviews`.
- **FR-005**: Para el rol Profesional, el sistema DEBE consultar el perfil técnico propio mediante `GET /api/v1/professionals/me/profile` y actualizarlo mediante `PATCH /api/v1/professionals/me/profile`.
- **FR-006**: En la actualización de Profesional (`PATCH /api/v1/professionals/me/profile`), el payload DEBE respetar los nombres de campo en snake_case: `full_name`, `phone`, `profile_image_url`, `active` y `specialty_ids`.
- **FR-007**: En la respuesta de Profesional (`ProfessionalProfileResponse`), el sistema DEBE mapear las propiedades devueltas en camelCase: `id`, `fullName`, `profileImageUrl`, `phone`, `active`, `trades`, `specialties`, `credentials`, `ratingSummary`, `recentReviews` y `portfolio`.
- **FR-008**: El campo `full_name` es OBLIGATORIO en ambos roles; el formulario DEBE validar en el cliente que no esté vacío ni compuesto exclusivamente de espacios en blanco antes de enviar el formulario.
- **FR-009**: Los campos opcionales (`phone`, foto, ubicación) DEBEN enviar cadena vacía `""` si el usuario desea borrarlos, o omitirse / mantenerse si no sufrieron modificaciones.
- **FR-010**: El formulario de edición DEBE mostrar la dirección de correo electrónico del usuario en modo deshabilitado/solo lectura obtenida directamente de la sesión (`UserSession.email`) —ya que los perfiles retornados por la API no incluyen el campo de correo—, informando que no es editable desde esta vista.
- **FR-011**: El sistema DEBE permitir al profesional registrar nuevas credenciales técnicas mediante `POST /api/v1/professionals/me/credentials`, enviando en formato camelCase: `type` (`OFFICIAL_LICENSE`, `SWORN_STATEMENT`, `TECHNICAL_CERTIFICATION`), `title` (obligatorio), `issuer` (opcional) y `licenseNumber` (opcional).
- **FR-012**: El sistema DEBE permitir al profesional asociar un archivo comprobante a una credencial propia mediante `POST /api/v1/professionals/me/credentials/{credentialId}/document` con `multipart/form-data` (campo `file`).
- **FR-013**: El frontend DEBE validar en el cliente que los archivos de credencial sean exclusivamente de formato PDF, JPG, JPEG o PNG y que su peso no supere los 5 MB (5.242.880 bytes).
- **FR-014**: La consulta o descarga de documentos respaldatorios (`GET /api/v1/professionals/{publicId}/credentials/{credentialId}/document`) DEBE ejecutarse mediante peticiones autenticadas enviando el token Bearer y consumirse como Blob binario para su visualización o descarga segura.
- **FR-015**: La interfaz NUNCA DEBE mostrar credenciales como "Verificada" ni atribuir validación o fiscalización a AlToque. Toda credencial creada nace en estado `PENDING` y debe exhibirse con la leyenda de respaldo autodeclarado.
- **FR-016**: La interfaz DEBE incorporar la leyenda visible: *"AlToque permite cargar y almacenar documentación técnica, pero no verifica su autenticidad ni realiza consultas o cruzamientos con organismos públicos externos"*.
- **FR-017**: En la edición de perfil del profesional, el sistema DEBE enlazar hacia la ruta existente `/mi-portfolio` mostrando el indicador de fotos cargadas ("X de 5 fotos").
- **FR-018**: Tras un guardado exitoso, los cambios DEBEN reflejarse inmediatamente en la interfaz y en el contexto de la aplicación (incluyendo avatar y nombre en el `Header`).
- **FR-019**: El sistema DEBE capturar y presentar amigablemente los errores de validación (400), archivos excedidos (413), formatos no soportados (415) y credenciales no disponibles (403/404) a partir del campo `message` de la respuesta de error del backend.
- **FR-020**: El rol del usuario (`CLIENT` o `PROFESSIONAL`) se obtiene directamente de la respuesta del login (tradicional y Google) y se persiste en `UserSession` (dependencia del backend: debe incluir el campo `role` en la respuesta de autenticación; el frontend no decodifica el token JWT). A partir de dicho rol, el sistema determina automáticamente si debe acceder a los endpoints y vistas de Cliente o de Profesional.
- **FR-021**: Dado que no existe endpoint de catálogo de especialidades con IDs, en la edición de especialidades del profesional la interfaz solo DEBE permitir quitar especialidades actuales (el reordenamiento no aplica, ya que el backend no almacena orden). El sistema DEBE requerir confirmación explícita previa antes de quitar una especialidad (advirtiendo que no podrá volver a agregarse desde la UI) y DEBE bloquear el intento si se busca eliminar la última, asegurando que siempre quede al menos una especialidad seleccionada.
- **FR-022**: Para las credenciales propias del profesional, la interfaz DEBE mostrar título, emisor y número de matrícula/credencial con la opción accesible de subir o reemplazar documento, sin indicar estado ni indicar si ya cuenta con documento cargado (registrado como dependencia del backend no bloqueante: que `ProfessionalProfileResponse` incluya `status` y `documentUrl` en el perfil propio).
- **FR-023**: Con sesión iniciada, el componente `Header` DEBE permitir que la interacción con el avatar o nombre de usuario despliegue un menú contextual con las opciones "Mi perfil", "Editar perfil" y "Cerrar sesión" (incorporando este menú interactivo como una adición a la cabecera actual).
- **FR-024**: Las vistas de perfil propio y de edición de perfil DEBEN restringir su acceso según autenticación y rol: ante un intento de acceso sin sesión iniciada, el sistema DEBE redirigir inmediatamente a `/login`; ante un acceso con sesión pero con un rol que no corresponde a la vista solicitada (por ejemplo, un cliente intentando acceder a la edición del perfil profesional), el sistema DEBE mostrar el mensaje "No tenés permiso para ver esta página" sin renderizar ni exponer datos del otro rol.
- **FR-025**: Las interfaces de perfil propio y de edición de perfil DEBEN gestionar explícitamente los estados de UI: cargando (indicador visual mientras se obtienen los datos del perfil), guardando (botón de confirmación deshabilitado con indicador visual de progreso para evitar doble envío), éxito (notificación visible tras persistir los cambios) y error (banner informativo con el mensaje devuelto por el backend o fallback amigable). Este mismo ciclo de estados DEBE aplicar a la subida de comprobantes documentales.
- **FR-026**: La acción "Ver documento" DEBE ofrecerse para cada credencial tanto en la lista de credenciales de la edición del profesional como en la tarjeta de credenciales de la ficha pública (`CredentialsCard`, US 31) para clientes autenticados. Dado que los perfiles no indican si una credencial cuenta con documento cargado, la opción se ofrece de manera uniforme para cada credencial y, ante una respuesta 404 del backend al solicitar el archivo, el visor DEBE mostrar "El documento no está disponible".

---

### Key Entities

- **ClientProfileOwn**: Entidad del perfil propio del cliente autenticado. Atributos: `clientId`, `fullName`, `avatarUrl`, `phone`, `approximateZone`, `memberSince`, `averageRating`, `totalReviewsCount`, `totalRequestsCount`, `completedHiringsCount`, `reviews`.
- **ClientProfileUpdateRequest**: Payload enviado para modificar los datos del cliente (`full_name`, `phone`, `profile_photo_url`, `location_zone`).
- **ProfessionalProfileOwn**: Entidad del perfil propio del profesional autenticado. Atributos: `id`, `fullName`, `profileImageUrl`, `phone` (puede venir ausente), `active` (booleano de disponibilidad), `trades`, `specialties`, `credentials`, `ratingSummary`, `recentReviews`, `portfolio`.
- **ProfessionalProfileUpdateRequest**: Payload enviado para modificar los datos del profesional (`full_name`, `phone`, `profile_image_url`, `active`, `specialty_ids`).
- **Credential**: Certificación técnica o matrícula profesional. Atributos: `id`, `type`, `title`, `issuer`, `licenseNumber`, `status` (`PENDING`), `documentUrl`.
- **CreateCredentialRequest**: Payload para registrar una credencial (`type`, `title`, `issuer`, `licenseNumber`).
- **Specialty**: Especialidad técnica (`id`, `tradeName`, `name`).
- **Trade (Catálogo de Oficios)**: Modelo reutilizado de `src/types/auth.ts` con `{ code: string; name: string; }` proveniente de `GET /api/v1/trades`.
- **Trade (Oficio de Perfil)**: Modelo reutilizado de `src/types/professional.ts` con `{ readonly id: string; readonly name: string; readonly iconUrl?: string | null; }`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los usuarios pueden completar la edición y actualización de sus datos de perfil en menos de 3 clics y con una respuesta visual confirmatoria en menos de 1 segundo tras la respuesta de la API.
- **SC-002**: El 100% de los intentos de guardar campos obligatorios vacíos (`full_name`, o lista de especialidades vacía) son prevenidos en el cliente antes de consumir recursos de red.
- **SC-003**: El 100% de los archivos documentales que superan 5 MB o poseen formatos no admitidos son interceptados y rechazados en el cliente de manera inmediata.
- **SC-004**: Los cambios confirmados de nombre y foto de perfil se sincronizan instantáneamente en toda la aplicación (Header, vista de perfil propio y vistas relacionadas) sin necesidad de recargar la página (`F5`).
- **SC-005**: 0% de ocurrencia de términos equívocos como "Verificada por AlToque" o distintivos de validación oficial en las credenciales del profesional.

---

## Assumptions & Pending Decisions

### Decisiones Pendientes y Brechas de Integración (Sin Asumir)

1. **Resolución del Rol del Usuario**: El rol (`CLIENT` o `PROFESSIONAL`) es provisto por el backend en la respuesta del inicio de sesión (tanto login tradicional como federado con Google) y se almacena en `UserSession`. El frontend no decodifica el JWT. Se registra formalmente como **dependencia del backend** incluir la propiedad `role` en los DTOs de respuesta de autenticación.
2. **Catálogo de Especialidades**: El backend no expone un catálogo con identificadores UUID de especialidades (solo `GET /api/v1/trades` con `{ code, name }`). Por ende, el alcance de edición en esta versión se restringe a quitar especialidades preexistentes del profesional (con confirmación obligatoria previa y garantizando que conserve al menos una). No aplica reorganización porque el backend no persiste orden.
3. **Detalle de Credenciales Propias y Consulta de Documentos**: El perfil propio del profesional retorna el `CredentialDTO` público (`id`, `type`, `title`, `issuer`, `licenseNumber`, `isVerified`), omitiendo `status` y `documentUrl`. La UI muestra título, emisor y número con opción de subir/reemplazar documento, sin exponer estado ni presencia de archivo previo. Se registra como **dependencia del backend no bloqueante** que `ProfessionalProfileResponse` incluya `status` y `documentUrl` en el perfil propio. Asimismo, la acción "Ver documento" se incorpora para clientes autenticados en la tarjeta de credenciales de la ficha pública (US 31, componente `CredentialsCard`), modificando dicha pantalla existente para ofrecer la acción en cada credencial y mostrar "El documento no está disponible" ante respuestas 404.
4. **Carga de Foto de Perfil**: Implementado mediante carga de archivo local (`<input type="file">`) con validación en cliente (formatos JPG, JPEG, PNG, máximo 5 MB). El frontend envía el archivo por `multipart/form-data` a `POST /api/v1/clients/me/profile/photo` o `POST /api/v1/professionals/me/profile/photo`. El backend valida el archivo (extensión, MIME, magic bytes), lo almacena en `/media/**` con `FileStorageService` y actualiza la URL de la foto en el perfil. La eliminación se realiza mediante `PATCH` con cadena vacía (`""`) para los campos `profile_photo_url` / `profile_image_url`. El `PATCH` del perfil ya no envía la URL de la foto.
5. **Validación de Especialidad vs Oficio**: El backend no valida aún que una especialidad enviada pertenezca a un oficio declarado del profesional.
6. **Visibilidad de Documentación de Credenciales**: Los documentos de credenciales pueden ser consultados por cualquier cliente autenticado siempre que el profesional esté activo (`active: true`).
7. **Discrepancia HTTP 403 vs 404 en Carga de Documentos**: El contrato YAML menciona 403 si la credencial no pertenece al profesional autenticado, mientras que la práctica del backend suele responder 404 para evitar inferencia de recursos ajenos. Se unificará el tratamiento como "credencial no disponible".
8. **Asimetría de Nombres de Campos (YAML vs Backend Real)**: Se registra como dato a confirmar con una petición real una vez desplegada la rama de backend:
   - Requests usan snake_case (`full_name`, `phone`, `profile_photo_url`, `location_zone`, `profile_image_url`, `active`, `specialty_ids`), con excepción de `CreateCredentialRequest` que utiliza camelCase (`licenseNumber`).
   - Responses devuelven camelCase (`avatarUrl`, `approximateZone`, `licenseNumber`, etc.).
9. **Inconsistencias de Documentación Registradas sin Modificar**:
   - (a) La constitución del proyecto y las especificaciones 01 y 02 mencionan `docs/ui-reference/base.html` (archivo inexistente). La referencia visual real es `docs/ui-reference/AlToque_flujo_completo_v2.html` y opera como referencia base de diseño.
   - (b) `rules.md` cita React 18, pero el repositorio y la constitución v1.2.0 utilizan React 19.
10. **Seguridad de Token en LocalStorage**: El token JWT se almacena actualmente en `localStorage` (claves `al_toque_session` y `authToken`). Esta condición es un riesgo técnico conocido y queda fuera del alcance de la presente historia.

---

## Discrepancias entre Prototipo Visual y Contrato de Backend

| Elemento | Prototipo Visual (`AlToque_flujo_completo_v2.html`) | Contrato Backend Real (`backend-profile-api.yaml`) | Resolución en Spec (Gana el Contrato) |
| :--- | :--- | :--- | :--- |
| **Especialidades** | Campo de texto libre (`f_esp`). | Lista de identificadores UUID (`specialty_ids`). | Se ajusta al contrato backend (`specialty_ids`). |
| **Disponibilidad** | Campo de texto libre (`f_disp`, ej: "Lun a Vie 8 a 18"). | Booleano operativo (`active: true / false`). | Se modela como interruptor / booleano operativo de disponibilidad. |
| **Matrícula y Credenciales** | Campo de texto simple (`f_mat`) con selector directo de archivo (`f_doc`). | Entidad estructurada (`type`, `title`, `issuer`, `licenseNumber`) y subida documental separada en `POST /credentials/{id}/document`. | Se adopta el modelo estructurado del contrato con creación de credencial y posterior subida documental. |
| **Foto de Perfil** | Selector de archivo local `<input type="file" accept="image/*">`. | Endpoint multipart `POST /api/v1/clients/me/profile/photo` y `POST /api/v1/professionals/me/profile/photo` (archivos JPG, JPEG, PNG, máx. 5 MB). Eliminación vía `PATCH` con `""`. | Implementado: subida de archivo, validación cliente/backend, almacenamiento en `/media/**`, actualización de la URL del perfil. El `PATCH` ya no envía la foto. |

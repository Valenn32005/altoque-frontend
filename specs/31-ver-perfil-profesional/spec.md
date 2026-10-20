# Feature Specification: Visualización del Perfil del Profesional (US 31)

**Feature Branch**: `feature/us-31-ver-perfil-profesional`

**Created**: 2026-10-19

**Status**: Ready for Planning

**Input**: User description: "Permitir que los clientes consulten el perfil público completo de un profesional antes de contratar un servicio o aceptar una cotización, consolidando su información personal, credenciales, reputación y trabajos anteriores. Puntos de entrada desde búsqueda, cotizaciones y favoritos. Información principal e identidad, validación de credenciales y confianza, reputación y reseñas públicas, galería de portfolio de trabajos previos, y estados de carga y error."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consulta integral del perfil público de un Profesional (Priority: P1)

Como Cliente de AlToque, quiero acceder a la vista pública de un Profesional para revisar de manera consolidada su identidad, oficios, especialidades, credenciales de validación, calificación general y reseñas de otros usuarios, de modo que pueda evaluar su idoneidad y generar confianza antes de avanzar con una cotización o contratación.

**Why this priority**: Es la funcionalidad nuclear de la historia de usuario US 31. Permite transparentar la oferta de servicios, reducir la asimetría informativa y facilitar la toma de decisiones por parte de los clientes.

**Independent Test**: Navegar a la ruta del perfil de un profesional (`/profesionales/:id`) con un identificador válido y verificar que se renderice la cabecera con avatar, nombre completo, badges de oficios y especialidades, estado de verificación, resumen de puntuación con estrellas, sección de opiniones y galería de fotos.

**Acceptance Scenarios**:

1. **Given** un profesional activo con perfil completo, **When** el cliente ingresa a su perfil, **Then** visualiza su foto de perfil, nombre, lista de oficios y especialidades, credenciales declaradas (matrícula y declaración jurada con emisor y número), promedio de calificación con cantidad de opiniones, lista de reseñas recientes y galería fotográfica.
2. **Given** un profesional verificado con matrícula oficial, **When** el cliente examina la sección de credenciales, **Then** se muestra un distintivo visual de verificación oficial destacando el emisor y número de matrícula correspondiente.
3. **Given** un profesional que solo cuenta con declaración jurada de experiencia, **When** el cliente consulta sus credenciales, **Then** se exhibe el distintivo correspondiente a declaración jurada de experiencia sin atribuir matrícula oficial.

---

### User Story 2 - Navegación fluida y puntos de acceso al Perfil (Priority: P2)

Como Cliente, quiero poder hacer clic sobre el nombre, tarjeta o avatar de un profesional desde distintas secciones de la aplicación (resultados de búsqueda, cotizaciones recibidas y lista de favoritos), para acceder directamente a su perfil sin perder el contexto de navegación.

**Why this priority**: Conecta la experiencia del cliente a través del embudo de contratación y descubrimiento de prestadores.

**Independent Test**: Simular clics en tarjetas de profesionales desde el listado de cotizaciones recibidas o resultados de búsqueda, y verificar la redirección a la ruta correspondiente preservando el historial de navegación para poder regresar.

**Acceptance Scenarios**:

1. **Given** el cliente en la vista de cotizaciones recibidas, **When** hace clic en la tarjeta o nombre del profesional postulante, **Then** la aplicación navega hacia `/profesionales/:id` del profesional seleccionado.
2. **Given** el cliente en el perfil del profesional, **When** presiona el botón o acción de regreso, **Then** vuelve a la vista de origen donde se originó la navegación.

---

### User Story 3 - Manejo de estados sin contenido (Empty States) y Casos Borde (Priority: P2)

Como Cliente, quiero que la interfaz me comunique claramente cuando un profesional aún no posea calificaciones o imágenes en su portfolio, para comprender el estado de su actividad sin experimentar errores visuales ni bloques vacíos o rotos.

**Why this priority**: Evita la degradación visual de la interfaz y transmite claridad en los datos mostrados.

**Independent Test**: Consultar perfiles de profesionales nuevos (sin calificaciones o sin portfolio) y verificar que se exhiban los estados vacíos diseñados específicamente.

**Acceptance Scenarios**:

1. **Given** un profesional sin calificaciones registradas, **When** el cliente consulta su perfil, **Then** la sección de reputación muestra el mensaje "Profesional sin calificaciones registradas" y no se computa promedio ni estrellas.
2. **Given** un profesional sin fotos de trabajos previos, **When** el cliente visualiza el perfil, **Then** la sección de portfolio se omite elegantemente o muestra un mensaje contextual amigable indicando que no hay proyectos cargados.
3. **Given** el perfil de cualquier profesional, **When** se evalúa la sección de credenciales, **Then** las credenciales se presentan como declaradas por el propio profesional, sin insignias ni textos que afirmen que AlToque las verificó o validó.

---

### User Story 4 - Resiliencia ante fallos de red y perfiles inexistentes (Priority: P3)

Como Cliente, quiero recibir retroalimentación visual clara durante la carga de los datos o en caso de errores de red o identificadores no encontrados (404), para comprender lo que ocurre y tener la opción de reintentar la consulta.

**Why this priority**: Asegura una experiencia de usuario sólida y predecible ante condiciones adversas de red o enlaces desactualizados.

**Independent Test**: Simular latencia de red para validar skeletons de carga; consultar un ID de profesional inexistente y validar pantalla de 404 con botón de volver; desconectar la red y validar mensaje de error con botón de reintento.

**Acceptance Scenarios**:

1. **Given** una solicitud en curso para cargar un perfil, **When** la respuesta tarda en responder, **Then** se muestran esqueletos de carga (skeleton loaders) conservando el layout de la página.
2. **Given** un identificador de profesional inexistente o inactivo, **When** el cliente navega a dicha URL, **Then** se presenta una pantalla informativa de "Profesional no encontrado" con opción para retornar a la búsqueda.
3. **Given** una interrupción de conexión a internet o error en el servidor, **When** falla la carga del perfil, **Then** se muestra un mensaje de error amigable con un botón para "Reintentar".

---

## Edge Cases

- **Identificador de profesional con formato inválido**: Si la URL contiene un ID que no cumple con el formato UUID, el sistema debe derivar inmediatamente a la vista de no encontrado (404) sin emitir solicitudes innecesarias.
- **Reseñas muy extensas**: Reseñas con comentarios de más de 300 caracteres deben contar con un truncado visual inicial y opción de "ver más / ver menos" o ajuste de texto fluido.
- **Imágenes de portfolio con fallos de carga**: Si una imagen del portfolio o avatar falla al cargarse por URL externa inaccesible, se debe mostrar un placeholder genérico sin romper el diseño de la galería.
- **Visualización responsiva en dispositivos móviles**: La disposición de las columnas (credenciales, reputación, portfolio) debe adaptarse fluidamente a pantallas angostas (apilamiento vertical ordenado).

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE exponer una ruta accesible de perfil público `/profesionales/:id`.
- **FR-002**: El sistema DEBE mostrar los datos de identidad pública del profesional: nombre completo, fotografía de perfil (o iniciales/placeholder en su defecto), oficios asociados con sus respectivos íconos si están disponibles, y lista de especialidades.
- **FR-003**: El sistema DEBE reflejar las credenciales del profesional distinguiendo claramente entre matrículas oficiales (con organismo emisor y número) y declaraciones juradas de experiencia, presentándolas siempre como datos declarados por el propio profesional, sin afirmar que AlToque las validó ni verificó.
- **FR-004**: El sistema DEBE calcular y mostrar el promedio general de satisfacción (escala 1 a 5 estrellas) y el total de evaluaciones recibidas cuando existan.
- **FR-005**: El sistema DEBE desplegar el listado cronológico de reseñas públicas recientes con nombre del cliente, puntaje otorgado, comentario y contexto/fecha del trabajo.
- **FR-006**: El sistema DEBE desplegar la galería de proyectos y trabajos anteriores cuando el profesional posea fotografías asociadas, permitiendo visualizar la imagen ampliada o con su título/descripción.
- **FR-007**: El sistema DEBE presentar estados vacíos ilustrativos cuando el profesional no posea reseñas o cuando no haya subido fotos de portfolio.
- **FR-008**: El sistema DEBE proporcionar estados de carga progresivos (skeletons) mientras se obtienen los datos del perfil.
- **FR-009**: El sistema DEBE capturar respuestas 404 (no encontrado) y errores 5xx/red, ofreciendo mensajes comprensibles y acciones de navegación o reintento.
- **FR-010**: El sistema DEBE omitir estrictamente la exposición de datos personales sensibles (DNI, correo electrónico, teléfono, dirección postal exacta).

### Key Entities

- **ProfessionalProfile**: Entidad principal que consolida la ficha pública del profesional (identificador, nombre completo, url de avatar, oficios, especialidades, credenciales, resumen de reputación, reseñas y fotos).
- **Trade**: Oficio o disciplina principal del profesional (identificador, nombre, icono).
- **Specialty**: Sub-área o servicio técnico específico dentro de un oficio.
- **Credential**: Certificación o declaración de competencia (identificador, tipo ['OFFICIAL_LICENSE', 'SWORN_STATEMENT'], título, emisor, número de matrícula opcional, indicador de verificación).
- **Review**: Opinión y valoración otorgada por un cliente tras un servicio (identificador, nombre de cliente, puntaje 1-5, comentario, contexto/servicio, fecha de publicación).
- **PortfolioItem**: Proyecto anterior documentado (identificador, título, descripción opcional, url de imagen, fecha de subida).

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los clientes pueden consultar la totalidad de la información relevante de un profesional (credenciales, especialidades y calificaciones) en un tiempo de carga percibido inferior a 1.5 segundos en condiciones normales de red.
- **SC-002**: El 100% de los estados vacíos (sin reseñas, sin portfolio, sin matrícula) se muestran de manera consistente sin anomalías visuales ni desbordes en resoluciones móviles (desde 360px de ancho) y desktop.
- **SC-003**: En caso de fallas de red o perfiles inexistentes, el 100% de los usuarios reciben un mensaje claro y una vía de recuperación (reintento o vuelta atrás) sin registrar errores no capturados en consola.
- **SC-004**: Cumplimiento del 100% de los criterios de privacidad: ningún dato personal de contacto sensible es visible en la ficha pública.

---

## Assumptions

- La API pública del backend de AlToque provee el endpoint `GET /api/professionals/:id` con la estructura DTO definida en el contrato `ProfessionalProfileResponse`.
- No se requiere autenticación obligatoria para visualizar el perfil público de un profesional (accesible tanto para usuarios anónimos como clientes autenticados).
- Las acciones de contratación directa o solicitud de presupuesto desde el perfil dependen de los módulos de cotizaciones o solicitudes y se integrarán como botones de acción principal en futuras historias o como navegación contextual.

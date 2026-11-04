# Feature Specification: US 08 — Comparar Cotizaciones Recibidas por Solicitud (Frontend)

**Feature Branch**: `08-comparar-cotizaciones`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "Como Cliente quiero ver todas las cotizaciones recibidas de mi solicitud para poder elegir la mejor opción. Basate en las imagenes 8.0, 8.1, 8.2 y 8.3 del ui-reference para las visuales."

## UI Reference Visual Alignment

Esta especificación se basa directamente en las pantallas de referencia de diseño (`docs/ui-reference/`):
- **8.0 (`docs/ui-reference/8.0.png`)**: Pantalla principal del Cliente con tarjeta resumen de solicitud (`#ID · Activa`, contador `3 cotizaciones`, iconos de categoría, zona y fecha/turno) y tarjetas de cotizaciones recibidas con avatar, nombre, calificación ⭐, cantidad de trabajos, precio destacado, plazo en días, mensaje explicativo, y botones de acción ("Ver perfil completo" y "Aceptar cotización").
- **8.1 (`docs/ui-reference/8.1.png`)**: Notificación en campana superior ("Nueva cotización recibida: [Profesional] cotizó tu solicitud de [Título]. Hace X min.").
- **8.2 (`docs/ui-reference/8.2.png`)**: Vista de detalle individual con navegación "← Volver a las cotizaciones" y layout en 2 columnas:
  - Ficha izquierda: profesional, avatar, calificación/trabajos completados, bio/experiencia, zonas de trabajo y reseñas recientes.
  - Ficha derecha ("Su cotización"): importe grande, plazo, detalle de propuesta/garantía y botón de acción "Aceptar cotización".
- **8.3 (`docs/ui-reference/8.3.png`)**: Estado vacío con tarjeta de solicitud con badge `0 cotizaciones` y contenedor central con icono de reloj de arena, título "Todavía no recibiste cotizaciones" y mensaje "Te avisamos apenas un profesional cotice tu solicitud."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Listar Cotizaciones Recibidas con Contexto de Solicitud (Priority: P1)

Como Cliente autenticado propietario de una solicitud de servicio, quiero acceder a la vista de cotizaciones de mi solicitud para consultar todas las propuestas recibidas junto con la información contextual de mi pedido, permitiéndome evaluar los montos presupuestados, tiempos de trabajo, distancia y antecedentes de cada profesional postulado (alineado con la pantalla **8.0**).

**Why this priority**: Constituye la funcionalidad esencial de la historia. Sin una visualización consolidada de las propuestas recibidas vinculadas a la solicitud, el cliente no tiene manera de conocer ni ponderar las opciones para su necesidad.

**Independent Test**:
- Puede probarse de forma independiente iniciando sesión como Cliente dueño de una solicitud con cotizaciones recibidas y navegando a su vista de presupuestos. Se valida que se renderice:
  1. Enlace superior "← Mis solicitudes".
  2. Tarjeta resumen de la solicitud con ID, estado ("Activa"), badge verde con contador de cotizaciones (ej. "3 cotizaciones"), título, descripción, y metadatos con iconos (herramienta/oficio, ubicación/zona, y fecha/turno preferido).
  3. Sección "Cotizaciones recibidas" con tarjetas que exhiben avatar circular con iniciales/foto, nombre del profesional, calificación en estrellas (ej. "⭐ 4.9 · 62 trabajos"), importe monetario destacado a la derecha, plazo de trabajo (ej. "Plazo: 2 días"), mensaje explicativo de la propuesta, botón "Ver perfil completo" y botón "Aceptar cotización".

**Acceptance Scenarios**:

1. **Given** un cliente autenticado dueño de una solicitud activa con cotizaciones recibidas, **When** accede a la pantalla de cotizaciones de dicha solicitud, **Then** visualiza la cabecera con el resumen contextual de su solicitud (`Solicitud #ID · Activa`, contador `N cotizaciones`, datos y metadatos con iconos) y la lista de cotizaciones recibidas formateada según el diseño de la referencia visual **8.0**.
2. **Given** cada tarjeta de cotización, **When** el cliente la visualiza, **Then** encuentra el avatar, nombre del profesional, ⭐ promedio y total de trabajos, precio formateado (ej. `$ 178.000`), plazo en días, mensaje de alcance/materiales, botón "Ver perfil completo" y botón "Aceptar cotización".
3. **Given** un cliente autenticado dueño de una solicitud que aún no ha recibido cotizaciones, **When** visita la pantalla de cotizaciones, **Then** el sistema presenta el estado vacío exacto de la referencia visual **8.3**: tarjeta de solicitud con badge `0 cotizaciones`, icono central de reloj de arena, título "Todavía no recibiste cotizaciones" y texto descriptivo "Te avisamos apenas un profesional cotice tu solicitud."
4. **Given** un cliente autenticado, **When** intenta ingresar a las cotizaciones de una solicitud que no le pertenece o inexistente, **Then** el sistema bloquea el acceso mostrando un mensaje de error o redirección segura sin filtrar datos ajenos.
5. **Given** un usuario no autenticado, **When** intenta acceder a la ruta de cotizaciones, **Then** el sistema lo redirige a la pantalla de inicio de sesión.

---

### User Story 2 - Consultar Detalle y Reseñas de una Cotización (Priority: P2)

Como Cliente autenticado, quiero poder abrir la vista detallada de una cotización específica para inspeccionar en profundidad la propuesta, antecedentes del profesional, zonas de trabajo y reseñas recientes de otros clientes, facilitando una elección confiable (alineado con la pantalla **8.2**).

**Why this priority**: La decisión de contratación requiere validar la reputación y las condiciones del profesional antes de comprometerse. La vista de 2 columnas brinda el nivel de profundidad necesario.

**Independent Test**:
- Puede probarse haciendo clic en "Ver perfil completo" o seleccionando una cotización: el cliente accede a la vista de detalle (**8.2**) que cuenta con el botón de retroceso "← Volver a las cotizaciones", una columna con la bio, zonas y reseñas del profesional, y otra columna con el resumen comercial de la cotización y el botón "Aceptar cotización".

**Acceptance Scenarios**:

1. **Given** una tarjeta de cotización en la lista principal (**8.0**), **When** el cliente presiona "Ver perfil completo", **Then** el sistema navega a la vista de detalle (**8.2**) mostrando el enlace "← Volver a las cotizaciones".
2. **Given** la vista de detalle (**8.2**), **When** el cliente examina la columna izquierda, **Then** observa el avatar, nombre, puntuación de estrellas y trabajos completados, bio/experiencia, lista de zonas de trabajo cubiertas, y el bloque de reseñas recientes con comentarios textuales de clientes previos.
3. **Given** la vista de detalle (**8.2**), **When** el cliente examina la columna derecha ("Su cotización"), **Then** observa el monto en tamaño destacado, el plazo en días, la descripción de servicios incluidos/garantía y el botón principal "Aceptar cotización".
4. **Given** el cliente en la vista de detalle (**8.2**), **When** hace clic en "← Volver a las cotizaciones", **Then** regresa a la vista de listado de cotizaciones de la solicitud conservando el contexto.

---

### User Story 3 - Ordenar, Filtrar y Notificaciones de Nuevas Cotizaciones (Priority: P3)

Como Cliente autenticado, quiero recibir alertas cuando ingrese una nueva cotización y poder ordenar o filtrar las propuestas recibidas para encontrar rápidamente la mejor opción (alineado con la pantalla **8.1**).

**Why this priority**: Mantiene informado al cliente en tiempo real y optimiza su tiempo al comparar múltiples propuestas en solicitudes con alta concurrencia de postulantes.

**Independent Test**:
- Simular la llegada o existencia de una notificación de nueva cotización en la campana superior (vista **8.1**), verificando el badge y el texto "Nueva cotización recibida: [Profesional] cotizó tu solicitud de [Título]. Hace X min."; y probar la aplicación de ordenamientos por menor precio o mejor calificación.

**Acceptance Scenarios**:

1. **Given** un profesional que envía una cotización a la solicitud del cliente, **When** el cliente tiene abierta la aplicación o consulta la campana de notificaciones (**8.1**), **Then** se muestra el indicador visual de notificación no leída y el mensaje "Nueva cotización recibida: [Nombre] cotizó tu solicitud de [Título]. Hace X min." con enlace directo a la vista de cotizaciones.
2. **Given** múltiples cotizaciones recibidas, **When** el cliente ordena por menor precio, **Then** la lista presenta primero la propuesta más económica.
3. **Given** múltiples cotizaciones recibidas, **When** el cliente ordena por mejor calificación, **Then** se priorizan los profesionales con mayor puntaje promedio de estrellas.

---

### Edge Cases

- **Solicitud sin cotizaciones (Pantalla 8.3)**: Renderiza el contenedor de solicitud con `0 cotizaciones` y el bloque central con icono de reloj de arena, título y texto de aviso.
- **Solicitud cerrada, cancelada o contratada**: Si la solicitud ya no está activa, las cotizaciones se exhiben en modo lectura con el botón "Aceptar cotización" deshabilitado u oculto para evitar contrataciones dobles.
- **Cotización cancelada por el profesional**: La propuesta se muestra con badge de cancelación y no permite aceptación.
- **Profesional sin valoraciones previas**: Se muestra como profesional nuevo o sin reseñas registradas sin romper el diseño de estrellas ni la lista de reseñas.
- **Error de conexión**: Mensaje de error visible con opción explícita de "Reintentar".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE renderizar en la cabecera de la página la tarjeta de resumen de la solicitud según la referencia **8.0**: código de solicitud y estado (`Solicitud #ID · Activa`), badge con contador (`X cotizaciones`), título, descripción de requerimientos, e iconos para oficio/categoría, ubicación geográfica y turno/fecha preferida.
- **FR-002**: El sistema DEBE proveer un enlace de navegación superior "← Mis solicitudes" que retorne al panel de solicitudes del cliente.
- **FR-003**: En la lista de cotizaciones recibidas (**8.0**), cada tarjeta DEBE incluir: avatar circular con iniciales o foto, nombre del profesional, promedio de calificación en estrellas con cantidad de trabajos (ej. `⭐ 4.9 · 62 trabajos`), monto destacado en moneda local, plazo de ejecución (`Plazo: X días`), texto explicativo de la cotización, botón "Ver perfil completo" y botón "Aceptar cotización".
- **FR-004**: En la vista de detalle de cotización (**8.2**), el sistema DEBE estructurar la información en dos columnas:
  - Columna izquierda con información del profesional: avatar, nombre, calificación, experiencia/bio, lista de zonas de trabajo y reseñas recientes.
  - Columna derecha con resumen de la propuesta ("Su cotización"): importe presupuestado, plazo estimado, alcance/garantía y botón "Aceptar cotización".
- **FR-005**: La vista de detalle (**8.2**) DEBE incluir el enlace "← Volver a las cotizaciones" para retornar al listado de propuestas de la solicitud.
- **FR-006**: Cuando la solicitud no tenga cotizaciones recibidas, el sistema DEBE mostrar el estado vacío de la referencia **8.3**: icono de reloj de arena, título "Todavía no recibiste cotizaciones" y texto descriptivo "Te avisamos apenas un profesional cotice tu solicitud."
- **FR-007**: El sistema DEBE contemplar el indicador de notificación en la campana superior (**8.1**) informando la llegada de nuevas cotizaciones con el nombre del profesional y solicitud cotizada.
- **FR-008**: El sistema DEBE validar que únicamente el cliente propietario pueda acceder a las cotizaciones de su solicitud; accesos no autorizados DEBEN ser denegados con error 404/403.
- **FR-009**: Al presionar "Aceptar cotización", el sistema DEBE desplegar el diálogo modal de confirmación advirtiendo sobre el rechazo del resto de las propuestas antes de formalizar la contratación.
- **FR-010**: El sistema NO DEBE exhibir datos personales de contacto directo (número telefónico, email privado) en las cotizaciones para preservar las políticas de intermediación de la plataforma.
- **FR-011**: Los estilos visuales, paleta de colores (verde cliente, blanco, bordes neutros), tipografías e iconos DEBEN alinearse estrictamente con los diseños de referencia **8.0, 8.1, 8.2 y 8.3** y la Constitución de AlToque.

### Key Entities *(include if feature involves data)*

- **Solicitud de Servicio (ServiceRequest)**: Datos de la solicitud del cliente. Atributos: id, título, descripción, oficio/categoría, zona/ubicación, turno preferido, estado (`OPEN`, `IN_QUOTATION`, `HIRED`, `CANCELLED`).
- **Cotización (Quotation)**: Propuesta enviada por un profesional. Atributos: id, solicitudId, profesional, monto, plazo en días, mensaje explicativo, fecha, estado (`SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`), distancia congelada en km.
- **Perfil Profesional y Reseñas (ProfessionalProfile & Reviews)**: Datos públicos y trayectoria del profesional. Atributos: id, nombre, avatar/foto, calificación promedio, total de trabajos realizados, bio/experiencia, zonas de trabajo atendidas, listado de reseñas de clientes previos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Fidelidad visual del 100% con los componentes, estructura y textos de las referencias **8.0, 8.1, 8.2 y 8.3** de `docs/ui-reference/`.
- **SC-002**: Tiempo de carga y renderizado inicial de la lista de cotizaciones inferior a 1 segundo bajo condiciones estándar de red.
- **SC-003**: Transición inmediata (inferior a 150 ms) entre la vista de listado (**8.0**) y la vista de detalle ampliado (**8.2**).
- **SC-004**: Cobertura del 100% de los estados de interfaz: carga, listado con cotizaciones, vista de detalle con reseñas, estado vacío con reloj de arena y manejo de errores con reintento.

## Assumptions

- El cliente interactúa autenticado en la plataforma con credenciales y sesión válidas.
- Los endpoints del backend proveen los datos requeridos de la solicitud, la lista de cotizaciones recibidas y la ficha pública del profesional con sus reseñas recientes y zonas de trabajo.
- La aceptación de cotizaciones delega en el flujo de contratación y confirmación (US 09).
- Los iconos utilizados corresponden a la librería `lucide-react` (ej. `Wrench`, `MapPin`, `Calendar`, `Star`, `User`, `Hourglass`, `Bell`).

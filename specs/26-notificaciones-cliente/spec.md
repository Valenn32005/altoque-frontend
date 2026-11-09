# Feature Specification: Notificaciones dentro de la app para Cliente

**Feature Branch**: `26-notificaciones-cliente`

**Created**: 2026-11-09

**Status**: Draft

**Input**: User description: "Como Cliente quiero recibir notificaciones dentro de la app para enterarme de los cambios y/o novedades en mis solicitudes. (Es necesario seguir el design que esta en docs/ui-reference/Us-26.png)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Indicador y visualización del panel flotante de notificaciones (Priority: P1)

Como Cliente registrado y autenticado en la plataforma,
quiero ver un indicador de notificaciones con contador de novedades no leídas en la barra superior (y en la barra lateral de navegación) y desplegar un panel flotante al interactuar con la campana,
para consultar de inmediato las actualizaciones y novedades sobre mis solicitudes activas, cotizaciones recibidas, mensajes de chat y estados del servicio.

**Why this priority**: Es el punto de entrada principal y el núcleo de la experiencia de notificaciones dentro de la aplicación definida en la interfaz de referencia US-26. Sin este panel e indicador, el usuario no puede acceder a sus notificaciones.

**Independent Test**: Puede probarse de forma independiente ingresando a la vista del cliente con notificaciones existentes (o simuladas en modo demostración), verificando que el icono de campana muestre la insignia numérica con las no leídas y que al hacer clic se abra el desplegable flotante con el listado detallado de notificaciones.

**Acceptance Scenarios**:

1. **Given** que el cliente tiene 2 notificaciones no leídas, **When** visualiza cualquier pantalla con la barra superior de cliente, **Then** el icono de campana muestra un badge rojo con el número "2" (al igual que el icono de campana en la barra lateral de navegación).
2. **Given** que el panel de notificaciones está cerrado, **When** el cliente hace clic en el icono de campana, **Then** se abre el menú/tarjeta flotante de "Notificaciones" anclado al área superior derecha, mostrando el encabezado con la opción "Marcar todas como leídas", los filtros de categorías y la lista de notificaciones.
3. **Given** que el panel flotante está abierto, **When** el cliente hace clic fuera del panel o vuelve a pulsar la campana, **Then** el panel se cierra.

---

### User Story 2 - Filtrado por categorías de notificaciones (Priority: P2)

Como Cliente,
quiero filtrar mis notificaciones por tipo (Todas, Mensajes, Cotizaciones, Estado de solicitudes, Pagos),
para enfocarme rápidamente en la información que más me interesa en ese momento.

**Why this priority**: Facilita la navegación y gestión cuando el volumen de avisos crece, permitiendo separar mensajes de conversación de presupuestos recibidos o cambios de estado técnico/pagos.

**Independent Test**: Puede probarse de forma independiente abriendo el panel flotante y pulsando cada una de las píldoras/chips de filtro ("Todas", "Mensajes", "Cotizaciones", "Estado de solicitudes", "Pagos"), verificando que el listado se actualice inmediatamente mostrando únicamente los elementos correspondientes y respetando los contadores asociados en cada chip.

**Acceptance Scenarios**:

1. **Given** que el panel de notificaciones muestra la vista por defecto, **When** se visualiza la fila de filtros, **Then** el chip "Todas" aparece seleccionado activamente con su contador total de no leídas, y los demás chips ("Mensajes", "Cotizaciones", "Estado de solicitudes", "Pagos") muestran sus respectivos contadores si tienen elementos no leídos.
2. **Given** que existen notificaciones de diferentes tipos, **When** el cliente hace clic en el filtro "Cotizaciones", **Then** el listado muestra exclusivamente las notificaciones asociadas a presupuestos y cotizaciones de profesionales.
3. **Given** que no existen notificaciones en una categoría seleccionada (por ejemplo, "Pagos"), **When** el cliente selecciona dicha categoría, **Then** se muestra un estado amigable indicando que no hay notificaciones para ese filtro.

---

### User Story 3 - Marcar notificaciones como leídas y navegación al detalle (Priority: P3)

Como Cliente,
quiero poder marcar una notificación individual o todas las notificaciones como leídas, e interactuar con una notificación para navegar directamente a la solicitud o conversación asociada,
para mantener mi bandeja organizada y actuar de inmediato sobre la novedad.

**Why this priority**: Cierra el ciclo de vida de la notificación, permitiendo al usuario despejar su bandeja de entrada y acceder al contexto relevante (ej. ver presupuesto, abrir chat o ver trabajo finalizado).

**Independent Test**: Puede probarse haciendo clic en "Marcar todas como leídas" y verificando que los badges numéricos y los puntos verdes indicadores de "no leída" desaparezcan. Asimismo, al hacer clic sobre una notificación individual, se marca como leída y se redirige al recurso correspondiente.

**Acceptance Scenarios**:

1. **Given** que hay notificaciones marcadas con estado "No leída" (con fondo resaltado verde suave y punto indicador verde), **When** el cliente hace clic en "Marcar todas como leídas", **Then** todas las notificaciones cambian su estado visual a "Leída", desaparecen los puntos verdes y los badges contadores de la campana y los filtros pasan a cero o se ocultan.
2. **Given** una notificación no leída (por ejemplo, "Paula B. te envió una cotización de $80.000"), **When** el cliente hace clic sobre el elemento, **Then** dicha notificación se marca como leída y la aplicación conduce al cliente a la vista de cotizaciones de la solicitud correspondiente ("Cerradura rota").
3. **Given** una notificación de mensaje de chat ("Paula B.: ¿Puedo pasar mañana a la mañana?"), **When** el cliente interactúa con ella, **Then** se abre el chat directo con dicho profesional en la solicitud referenciada.
4. **Given** una notificación de estado ("Paula B. marcó el trabajo como finalizado"), **When** el cliente interactúa con ella, **Then** se redirige a la vista de confirmación y calificación del trabajo.

---

### User Story 4 - Vista ampliada de historial y simulador interactivo de eventos (Priority: P4)

Como Cliente (o evaluador/diseñador durante pruebas),
quiero tener un enlace para "Ver todas las notificaciones" hacia una vista de historial completo y una barra interactiva de demostración para simular eventos entrantes (Nueva cotización, Trabajo finalizado, Mensaje de chat, Pago liberado, Reiniciar),
para validar el comportamiento en tiempo real del sistema de notificaciones y poder revisar el histórico completo sin restricciones de tamaño del desplegable.

**Why this priority**: La barra de simulación interactiva está especificada de forma explícita en el prototipo de referencia `docs/ui-reference/Us-26.png` para garantizar la verificabilidad del flujo en el frontend tanto en modo mock/demo como integrado, y el botón inferior permite el acceso al historial general.

**Independent Test**: Puede probarse haciendo clic en los botones de simulación ("Nueva cotización", "Trabajo finalizado", "Mensaje de chat", "Pago liberado", "Reiniciar") en la barra de demostración inferior y observando cómo se incrementan los contadores y se agregan las tarjetas de notificación en el panel en tiempo real.

**Acceptance Scenarios**:

1. **Given** que el cliente se encuentra en la pantalla con la barra demo, **When** hace clic en "Nueva cotización", **Then** se añade una nueva notificación de tipo cotización, se incrementa el contador de la campana y del filtro "Cotizaciones" y se muestra como no leída.
2. **Given** que se han agregado o modificado notificaciones, **When** el usuario hace clic en "Reiniciar", **Then** el estado de las notificaciones vuelve a su configuración inicial por defecto del prototipo.
3. **Given** que el panel flotante está abierto, **When** el cliente hace clic en "Ver todas las notificaciones", **Then** el panel se cierra y se navega a la página dedicada de historial de notificaciones.

---

### Edge Cases

- **Ausencia total de notificaciones**: Si el usuario no tiene ninguna notificación registrada, al abrir el panel se muestra un mensaje vacío amigable ("No tienes notificaciones en este momento").
- **Conectividad o error de red al sincronizar notificaciones**: Si la API falla al obtener o actualizar el estado de lectura de una notificación, la interfaz mantiene un estado resiliente, muestra una alerta discreta y permite reintentar sin romper la vista del usuario.
- **Títulos o descripciones extensas de solicitudes**: Si el nombre de la solicitud o el mensaje del profesional es muy extenso, el texto se trunca adecuadamente con puntos suspensivos sin desbordar el contenedor flotante.
- **Multiplicidad de notificaciones**: Si el usuario acumula decenas de notificaciones, el panel flotante cuenta con un límite de altura máxima con scroll vertical suave para no desbordar la ventana gráfica del navegador.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar un icono de campana de notificaciones en la barra de navegación superior (Header) y en la barra lateral (Sidebar) accesible para usuarios con rol Cliente.
- **FR-002**: El icono de campana DEBE mostrar un badge numérico resaltado en rojo con la cantidad total de notificaciones no leídas activas.
- **FR-003**: Al hacer clic en el icono de campana, el sistema DEBE desplegar un menú emergente/tarjeta flotante (popover o dropdown) con diseño idéntico al prototipo de referencia US-26.
- **FR-004**: El panel flotante DEBE incluir un encabezado con el título "Notificaciones" y un botón/enlace de acción "Marcar todas como leídas".
- **FR-005**: El panel flotante DEBE disponer de una barra horizontal de filtros categorizados: "Todas", "Mensajes", "Cotizaciones", "Estado de solicitudes" y "Pagos".
- **FR-006**: Los filtros que posean notificaciones no leídas DEBEN exhibir un badge numérico con la cantidad correspondiente a esa categoría (ej. "Todas (2)", "Mensajes (1)", "Cotizaciones (1)").
- **FR-007**: Cada tarjeta de notificación DEBE mostrar:
  - Icono identificatorio según el tipo de novedad (ej. documento para cotizaciones, bocadillo de chat para mensajes, círculo con tilde para finalización de trabajo/estados).
  - Título o mensaje descriptivo de la acción (ej. "Paula B. te envió una cotización de $80.000").
  - Identificador de contexto: Nombre de la solicitud asociada (ej. "Solicitud: Cerradura rota").
  - Información de tiempo relativo transcurrido (ej. "hace 17 min", "hace 2 h", "hace 1 d").
  - Etiqueta de categoría y estado de lectura (ej. "Cotizaciones · No leída", "Estado de solicitudes · Leída").
  - Indicador visual destacado de estado no leído (fondo verde menta suave y punto circular verde en el lateral derecho).
- **FR-008**: Al hacer clic en una notificación específica, el sistema DEBE marcarla automáticamente como leída y redirigir al usuario al recurso o pantalla relevante (chat, detalle de solicitud o cotizaciones).
- **FR-009**: Al hacer clic en "Marcar todas como leídas", el sistema DEBE actualizar el estado de todas las notificaciones a leídas y poner los contadores en cero.
- **FR-010**: El pie del panel flotante DEBE incluir un botón de contorno "Ver todas las notificaciones" que conduzca a la página o vista completa de notificaciones.
- **FR-011**: La interfaz DEBE incorporar una barra interactiva de demostración ("Demo (solo prototipo)") con botones para simular: "Nueva cotización", "Trabajo finalizado", "Mensaje de chat", "Pago liberado" y "Reiniciar".
- **FR-012**: Toda la estética, colores, tipografía, bordes redondeados y espaciados DEBEN cumplir estrictamente con la guía visual establecida en `docs/ui-reference/Us-26.png` y la constitución del proyecto (`docs/ui-reference/base.html`).

### Key Entities

- **Notificación (Notification)**:
  - `id`: Identificador único de la notificación.
  - `userId`: Identificador del cliente destinatario.
  - `type`: Tipo de notificación (`COTIZACION`, `MENSAJE`, `ESTADO_SOLICITUD`, `PAGO`).
  - `title`: Mensaje principal o resumen de la novedad.
  - `requestId`: Identificador de la solicitud de servicio vinculada.
  - `requestTitle`: Título visible de la solicitud (ej. "Cerradura rota").
  - `professionalName`: Nombre del profesional asociado (ej. "Paula B.").
  - `createdAt`: Fecha y hora de emisión del evento.
  - `isRead`: Indicador booleano de lectura (`true` para leída, `false` para no leída).
  - `metadata`: Atributos adicionales opcionales (monto de cotización, id de conversación de chat, etc.).
- **Filtro de Notificaciones (NotificationFilter)**:
  - Categorías disponibles: `ALL`, `MESSAGES`, `QUOTES`, `REQUEST_STATUS`, `PAYMENTS`.
  - Recuento de elementos no leídos por cada categoría.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El usuario puede abrir el panel de notificaciones y consultar sus novedades en menos de 1 clic desde cualquier vista autenticada de cliente.
- **SC-002**: La actualización visual de los badges contadores y de los estados de lectura tras hacer clic en una notificación o en "Marcar todas como leídas" ocurre en menos de 200 ms.
- **SC-003**: El 100% de las notificaciones filtradas por categoría ("Mensajes", "Cotizaciones", "Estado de solicitudes", "Pagos") corresponden con precisión al tipo seleccionado sin mezclar eventos.
- **SC-004**: Los usuarios pueden probar y simular la llegada de eventos usando la barra de demo interactiva reflejándose los cambios de manera instantánea en la interfaz.
- **SC-005**: Fidelidad visual del 100% con respecto al diseño de referencia `docs/ui-reference/Us-26.png`, incluyendo paleta de colores, tipografía, badges, iconos y estados interactivos.

## Assumptions

- Se asume que el cliente ya dispone de una sesión activa autenticada para acceder al centro de notificaciones.
- En una primera fase o entorno de desarrollo sin WebSockets obligatorios, las notificaciones pueden alimentarse mediante endpoints REST y/o el simulador interactivo mock incluido en el prototipo US-26.
- El diseño responsivo mantendrá la tarjeta de notificaciones adaptada a pantallas móviles cerrándose al seleccionar una notificación o pulsar fuera de ella.
- Las solicitudes referenciadas existen en el contexto del cliente (ej. vista de "Trabajos activos", "Cotizaciones recibidas" y "Chat").

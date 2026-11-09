# Feature Specification: Notificaciones dentro de la app para Profesional

**Feature Branch**: `27-notificaciones-profesional`

**Created**: 2026-11-09

**Status**: Draft

**Input**: User description: "Como Profesional quiero recibir notificaciones dentro de la app sobre novedades de mis trabajos y avisos urgentes para no perder oportunidades ni descuidar mis servicios acordados. (Basate en la imagen que esta en docs/ui-reference/us27.png)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Indicador y visualización del panel flotante de notificaciones para Profesional (Priority: P1)

Como Profesional registrado y autenticado en la plataforma,
quiero ver un indicador de notificaciones con contador de novedades no leídas en la barra superior (Header) y en la barra de navegación lateral (Sidebar), y desplegar un panel flotante al pulsar sobre la campana,
para enterarme de manera inmediata de avisos urgentes, cotizaciones aceptadas, liberación de pagos y cambios de estado en mis trabajos sin abandonar mi pantalla actual.

**Why this priority**: Es el punto de entrada crítico y central del sistema de notificaciones. Permite que el profesional identifique inmediatamente si tiene avisos pendientes que requieran su atención prioritaria.

**Independent Test**: Puede probarse de forma independiente ingresando a la vista del profesional con notificaciones activas, verificando que la campana muestre la insignia numérica con el conteo de no leídas y que al interactuar con ella se despliegue el panel flotante con la estructura visual detallada en la referencia `docs/ui-reference/Us27.png`.

**Acceptance Scenarios**:

1. **Given** que el profesional tiene 2 notificaciones no leídas, **When** navega por cualquier pantalla del dashboard de profesional, **Then** el icono de campana en la barra superior muestra un badge rojo con el número "2" (al igual que el icono de campana en el menú lateral).
2. **Given** que el panel de notificaciones está cerrado, **When** el profesional hace clic en el icono de campana, **Then** se abre el menú desplegable flotante de "Notificaciones" alineado en la parte superior derecha, mostrando el encabezado con el enlace "Marcar todas como leídas", los filtros por categoría y el listado de notificaciones.
3. **Given** que el panel flotante está abierto, **When** el profesional hace clic fuera del contenedor o vuelve a pulsar sobre la campana, **Then** el panel se cierra suavemente.

---

### User Story 2 - Notificaciones prioritarias de avisos urgentes y estado visual diferenciado (Priority: P2)

Como Profesional,
quiero que las notificaciones de avisos urgentes (ej. personas bloqueadas fuera de su casa, servicios críticos en mi zona de cobertura) se destaquen visualmente con estilo de alerta urgente,
para reaccionar rápidamente y no perder oportunidades laborales de alta prioridad.

**Why this priority**: En servicios de asistencia de urgencia (cerrajería, plomería de emergencia, gas), el tiempo de respuesta es decisivo. Diferenciar visualmente estas alertas permite al profesional actuar de forma expedita.

**Independent Test**: Puede probarse verificando que una notificación marcada como urgente se renderice con fondo rojizo suave, icono de advertencia/triángulo de alerta, etiqueta distintiva `URGENTE` en tono rojizo/coral y punto indicador de no leída en rojo, diferenciándose claramente de las notificaciones habituales de cotizaciones o pagos.

**Acceptance Scenarios**:

1. **Given** una notificación de tipo urgente no leída ("Urgencia: persona bloqueada fuera de su casa, a 2 km" para "Solicitud: Apertura de puerta"), **When** el profesional visualiza el panel flotante, **Then** la tarjeta se muestra destacada con fondo rosa/rojo suave, icono de alerta circular rojo (`!`), etiqueta `URGENTE`, descripción del evento, tiempo relativo transcurrido ("hace 7 min"), estado ("Estado de solicitudes · No leída") y punto circular indicador rojo en el margen derecho.
2. **Given** una notificación estándar no leída de cotización aceptada ("José Carlos S. aceptó tu cotización de $80.000"), **When** el profesional visualiza el panel, **Then** se muestra con fondo azul claro suave, icono circular de confirmación/check (`✓`), enlace a "Solicitud: Cerradura rota", tiempo ("hace 2 h"), estado ("Cotizaciones · No leída") y punto circular indicador azul.
3. **Given** una notificación de pago liberado leída ("Se liberó tu pago de $45.000"), **When** el profesional visualiza el panel, **Then** se muestra con fondo blanco neutro, icono de moneda/pago (`$`), texto contextual "Solicitud: Cambio de cerradura", tiempo transcurrido ("hace 1 d") y estado ("Pagos · Leída") sin punto de novedad.

---

### User Story 3 - Filtrado por categorías de notificaciones de Profesional (Priority: P3)

Como Profesional,
quiero filtrar mis notificaciones por categoría ("Todas", "Cotizaciones", "Estado de solicitudes", "Pagos"),
para segmentar rápidamente los avisos según el área de mi gestión operativa (presupuestos, seguimiento de solicitudes o liquidaciones de dinero).

**Why this priority**: Permite al profesional ordenar su bandeja de entrada cuando maneja múltiples presupuestos simultáneos y cobros pendientes, localizando con facilidad la información relevante.

**Independent Test**: Puede probarse abriendo el panel flotante y seleccionando sucesivamente cada filtro tipo píldora/chip ("Todas", "Cotizaciones", "Estado de solicitudes", "Pagos"), verificando que el listado responda instantáneamente mostrando solo los elementos de dicha categoría y reflejando las cantidades no leídas en sus badges numéricos.

**Acceptance Scenarios**:

1. **Given** que el panel está abierto, **When** el usuario visualiza los chips de filtro, **Then** el chip "Todas" muestra badge con el total no leído (ej. "2"), "Cotizaciones" muestra "1", "Estado de solicitudes" muestra "1", y "Pagos" se muestra sin badge si no tiene pendientes.
2. **Given** que el profesional hace clic en el filtro "Cotizaciones", **When** se actualiza la vista, **Then** únicamente se muestran las notificaciones de cotizaciones enviadas, aceptadas o rechazadas.
3. **Given** que se selecciona el filtro "Estado de solicitudes", **When** se actualiza la vista, **Then** se muestran los avisos urgentes y actualizaciones de servicio correspondientes.
4. **Given** que no existen notificaciones en la categoría seleccionada, **When** el profesional aplica dicho filtro, **Then** se presenta un mensaje claro de estado vacío indicando la ausencia de avisos en esa sección.

---

### User Story 4 - Gestión de lectura y navegación al detalle del trabajo (Priority: P4)

Como Profesional,
quiero poder marcar notificaciones como leídas (individualmente o todas a la vez) y hacer clic sobre una notificación para ir directo al detalle del trabajo o presupuesto,
para gestionar eficientemente mi flujo diario y responder al cliente de inmediato.

**Why this priority**: Garantiza la operatividad completa del ciclo de notificaciones, limpiando las alertas atendidas y permitiendo que la notificación sea un atajo directo a la acción requerida.

**Independent Test**: Puede probarse haciendo clic en "Marcar todas como leídas" y comprobando que todos los indicadores de no leído (badges y puntos de colores) se apaguen, y al hacer clic sobre una notificación específica verificar la navegación a la solicitud o cotización correspondiente.

**Acceptance Scenarios**:

1. **Given** que hay notificaciones no leídas en el panel, **When** el profesional hace clic en "Marcar todas como leídas", **Then** todas las notificaciones cambian su estado a "Leída", los puntos indicadores desaparecen y los contadores en la campana y los filtros se actualizan a cero.
2. **Given** una notificación no leída de cotización aceptada ("José Carlos S. aceptó tu cotización de $80.000"), **When** el profesional hace clic en dicha tarjeta, **Then** la notificación se marca como leída y la aplicación redirige al detalle de la solicitud/cotización para iniciar la coordinación del servicio.
3. **Given** una notificación de aviso urgente ("Urgencia: persona bloqueada fuera de su casa"), **When** el profesional hace clic sobre ella, **Then** se marca como leída y abre la pantalla de postulación/aceptación inmediata del trabajo urgente.
4. **Given** el pie del panel flotante, **When** el profesional pulsa el botón "Ver todas las notificaciones", **Then** el desplegable se cierra y se navega a la vista de historial completo de notificaciones del profesional.

---

### Edge Cases

- **Ausencia total de notificaciones**: Si el profesional no registra notificaciones previas ni actuales, al abrir el panel se muestra un mensaje informativo amigable ("No tienes notificaciones en este momento").
- **Solicitud de urgencia tomada por otro profesional o cancelada**: Si el profesional hace clic en una notificación urgente pero la solicitud ya fue cubierta por otro colega o cancelada por el cliente, la aplicación muestra una alerta no bloqueante informando el estado actual de la solicitud.
- **Textos largos en el motivo o dirección de la solicitud**: Si la descripción del trabajo o el título de la solicitud es prolongado, el texto se ajusta con puntos suspensivos sin romper la estructura de la tarjeta.
- **Volumen alto de notificaciones**: El panel flotante restringe su altura máxima e incorpora scroll vertical suave para asegurar una navegación limpia sin distorsionar la ventana del navegador.
- **Fallas de conexión o red**: Si la sincronización del estado de lectura falla en el servidor, la interfaz conserva coherencia visual y permite reintentar la acción sin congelar la pantalla.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar el icono de campana de notificaciones con badge de novedades no leídas en la barra de navegación superior (Header) y en la barra de navegación lateral (Sidebar) accesible para el rol Profesional.
- **FR-002**: El icono de campana DEBE reflejar mediante un badge numérico rojo la cantidad total de notificaciones no leídas activas del profesional.
- **FR-003**: Al presionar la campana de notificaciones, el sistema DEBE desplegar un panel flotante anclado a la esquina superior derecha, respetando fielmente el diseño de la referencia `docs/ui-reference/Us27.png`.
- **FR-004**: El panel flotante DEBE incluir un encabezado con el título "Notificaciones" y la acción interactiva "Marcar todas como leídas".
- **FR-005**: El panel flotante DEBE proporcionar una botonera de filtros con pestañas/píldoras para: "Todas", "Cotizaciones", "Estado de solicitudes" y "Pagos".
- **FR-006**: Cada filtro DEBE exhibir un badge con el conteo de elementos no leídos correspondientes a esa categoría cuando dicho recuento sea mayor a cero.
- **FR-007**: El sistema DEBE soportar tarjetas de notificación diferenciadas por tipo y criticidad:
  - **Aviso Urgente**: Contenedor con fondo suave de alerta (rosado/rojo claro), icono de alerta `AlertTriangle` en círculo rojo, badge de etiqueta `URGENTE`, título del evento, enlace contextual de la solicitud ("Solicitud: Apertura de puerta"), tiempo relativo transcurrido, categoría ("Estado de solicitudes · No leída") y punto indicador rojo en el extremo derecho.
  - **Cotización Aceptada / Novedad de Presupuesto**: Contenedor con fondo azul suave, icono de confirmación circular azul (`CheckCircle2`), texto descriptivo con monto y cliente ("José Carlos S. aceptó tu cotización de $80.000"), contexto de solicitud ("Solicitud: Cerradura rota"), tiempo transcurrido, categoría ("Cotizaciones · No leída") y punto indicador azul en el extremo derecho.
  - **Liberación de Pago**: Contenedor con fondo neutro/blanco, icono financiero (`CircleDollarSign`), texto del pago recibido ("Se liberó tu pago de $45.000"), contexto de solicitud ("Solicitud: Cambio de cerradura"), tiempo transcurrido y estado ("Pagos · Leída").
- **FR-008**: Al hacer clic en cualquier notificación, el sistema DEBE cambiar su estado a leída y redirigir al profesional a la pantalla contextual pertinente (detalle de cotización, panel de urgencia o comprobante de pago).
- **FR-009**: Al pulsar "Marcar todas como leídas", el sistema DEBE actualizar todas las notificaciones del profesional a estado leído y reiniciar los contadores a cero.
- **FR-010**: El pie del panel flotante DEBE contener el botón de contorno "Ver todas las notificaciones" para dirigir al historial extendido.
- **FR-011**: Toda la maquetación visual, paleta de colores, tipografías (`Poppins` y `Figtree`), bordes redondeados y microinteracciones DEBEN ceñirse con precisión al prototipo visual `docs/ui-reference/Us27.png` y a la constitución del proyecto.

### Key Entities

- **Notificación Profesional (ProfessionalNotification)**:
  - `id`: Identificador único de la notificación.
  - `professionalId`: Identificador del profesional destinatario.
  - `type`: Categoría de la notificación (`URGENT_NOTICE`, `QUOTE_ACCEPTED`, `QUOTE_REJECTED`, `REQUEST_STATUS`, `PAYMENT_RELEASED`).
  - `isUrgent`: Indicador booleano que determina si la notificación es de atención urgente.
  - `title`: Encabezado descriptivo de la novedad (ej. "Urgencia: persona bloqueada fuera de su casa, a 2 km", "José Carlos S. aceptó tu cotización de $80.000").
  - `requestId`: Identificador de la solicitud vinculada.
  - `requestTitle`: Nombre representativo del trabajo (ej. "Apertura de puerta", "Cerradura rota").
  - `clientName`: Nombre del cliente relacionado si aplica (ej. "José Carlos S.").
  - `amount`: Monto involucrado en formato numérico/moneda si aplica (ej. 80000, 45000).
  - `createdAt`: Marca temporal de creación para cálculo de tiempo relativo ("hace 7 min", "hace 2 h").
  - `isRead`: Indicador booleano de lectura (`true` o `false`).
  - `targetUrl`: Ruta de redirección dentro de la app para resolver o atender la notificación.
- **Filtro de Notificaciones Profesional (ProfessionalNotificationFilter)**:
  - Categorías disponibles: `ALL`, `QUOTES`, `REQUEST_STATUS`, `PAYMENTS`.
  - Recuento dinámico de notificaciones no leídas por cada categoría.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El profesional puede acceder al panel de notificaciones desde cualquier sección de su espacio de trabajo en 1 solo clic.
- **SC-002**: Las notificaciones de urgencias se distinguen inmediatamente en el listado gracias a su identidad cromática e iconográfica de alta visibilidad, permitiendo al profesional identificarlas en menos de 2 segundos.
- **SC-003**: El cambio de estado a "leído" (individual o masivo) y la actualización de los contadores en la campana y los filtros se refleja en la interfaz en menos de 200 ms.
- **SC-004**: El filtrado por categorías ("Todas", "Cotizaciones", "Estado de solicitudes", "Pagos") actualiza la lista al instante sin recargas de página y con 100% de precisión en los datos segmentados.
- **SC-005**: 100% de fidelidad visual respecto al diseño del prototipo en `docs/ui-reference/Us27.png`.

## Assumptions

- Se asume que el usuario ha iniciado sesión con rol Profesional y tiene definida su zona de cobertura / oficios activos para la recepción de solicitudes y urgencias.
- Las notificaciones pueden ser abastecidas tanto por servicios de API REST / WebSockets en producción como por mocks locales enriquecidos durante desarrollo y pruebas.
- El panel desplegable está optimizado tanto para escritorio (anclado a la campana) como para dispositivos móviles (desplegable adaptado a pantalla completa o modal según espacio).

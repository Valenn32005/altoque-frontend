# Feature Specification: US 23 — Ver Mis Cotizaciones (Frontend)

**Feature Branch**: `23-ver-mis-cotizaciones`

**Created**: 2026-10-31

**Status**: Draft

**Input**: User description: "quiero implementar el frontend para la us-23-ver-mis-cotizaciones nueva que acabo de agregar en el backend"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Listar Mis Cotizaciones y Filtrar por Estado (Priority: P1)

Como Profesional autenticado, quiero ingresar a mi sección de cotizaciones enviadas para ver el listado de todas las propuestas que he realizado a solicitudes de clientes, pudiendo filtrarlas por su estado comercial (todas, enviadas, aceptadas, rechazadas, canceladas), para dar seguimiento oportuno a mis oportunidades de trabajo.

**Why this priority**: Es el núcleo funcional de la experiencia. Brinda al profesional visibilidad inmediata del estado de sus cotizaciones, el cliente correspondiente, el importe presupuestado y la solicitud vinculada.

**Independent Test**:
- Puede probarse de manera independiente navegando a la ruta de mis cotizaciones con una sesión de profesional activa, verificando que se listan sus cotizaciones con sus badges de estado, montos formateados, datos del cliente y botones de acción; y confirmando que al interactuar con los filtros por estado la lista se actualiza correctamente.

**Acceptance Scenarios**:

1. **Given** un profesional autenticado con cotizaciones registradas en la plataforma, **When** accede a la sección "Mis Cotizaciones", **Then** el sistema presenta un listado de tarjetas/filas ordenadas cronológicamente (las más recientes primero), exhibiendo para cada una: identificador o código de cotización, monto presupuestado, tiempo estimado de trabajo, badge visual con estado (`Enviada`, `Aceptada`, `Rechazada`, `Cancelada`), fecha de envío, título o descripción resumida de la solicitud vinculada, y nombre del cliente.
2. **Given** un profesional en la pantalla de "Mis Cotizaciones", **When** selecciona un filtro de estado específico (por ejemplo, "Aceptadas"), **Then** el listado se actualiza inmediatamente mostrando únicamente las cotizaciones que coinciden con dicho estado.
3. **Given** un profesional que no ha realizado ninguna cotización (o no tiene cotizaciones bajo el filtro seleccionado), **When** visualiza la sección, **Then** el sistema presenta un estado vacío informativo y amigable con mensaje explicativo (y en caso de no tener ninguna cotización, un enlace directo para explorar solicitudes abiertas).
4. **Given** un usuario autenticado únicamente con rol Cliente o un visitante no autenticado, **When** intenta acceder a la ruta de mis cotizaciones, **Then** el sistema bloquea el acceso redirigiendo a la pantalla correspondiente (login o panel de cliente) según las reglas de control de acceso.

---

### User Story 2 - Consultar Detalle Completo de una Cotización (Priority: P2)

Como Profesional autenticado, quiero abrir el detalle individual de una cotización para inspeccionar la propuesta completa enviada (desglose del monto, plazo estimado, notas aclaratorias redactadas, distancia calculada y fechas de actualización).

**Why this priority**: Permite al profesional recordar qué condiciones o aclaraciones específicas pactó con el cliente sin necesidad de buscar notas externas.

**Independent Test**:
- Puede probarse seleccionando una cotización del listado para abrir su diálogo modal de detalle completo y comprobando que se renderizan todos los campos extendidos (nota explicativa, tiempo estimado, distancia y trazabilidad temporal).

**Acceptance Scenarios**:

1. **Given** un profesional en el listado de cotizaciones, **When** hace clic en "Ver Detalle" de una cotización específica, **Then** se despliega el diálogo modal con el detalle completo exhibiendo: monto presupuestado, tiempo de trabajo estimado, nota o comentarios adicionales enviados al cliente, distancia estimada en kilómetros, estado comercial actual, fecha de creación y última actualización, y resumen de la solicitud vinculada.
2. **Given** un profesional visualizando el modal de detalle de una cotización, **When** decide regresar al listado general, **Then** puede cerrar el diálogo modal (botón de cierre o tecla Escape) conservando intacto el estado del listado y los filtros previamente seleccionados.

---

### User Story 3 - Navegar a la Solicitud de Servicio Asociada (Priority: P3)

Como Profesional autenticado, quiero poder acceder a la solicitud de servicio original vinculada a mi cotización para revisar los requerimientos del cliente, dirección/zona y fotos del trabajo.

**Why this priority**: Facilita el contexto operativo para cuando el trabajo ha sido aceptado o para repasar los requisitos técnicos de la tarea presupuestada.

**Independent Test**:
- Puede probarse haciendo clic en el enlace o botón de "Ver solicitud" dentro de la tarjeta o del detalle de una cotización, verificando que redirige correctamente a la pantalla de detalle de solicitud del profesional (`/solicitudes/:id`).

**Acceptance Scenarios**:

1. **Given** un profesional en el listado o en el detalle de una cotización propia, **When** hace clic en el enlace o botón de la solicitud asociada, **Then** el sistema lo redirige a la vista de detalle de dicha solicitud (`/solicitudes/:id`), manteniendo visible la información del trabajo y su estado actual.

---

### Edge Cases

- **Error de red o caída del servicio al consultar cotizaciones**: Se debe mostrar un mensaje amigable de error con opción clara de "Reintentar" la carga de datos sin que la interfaz quede bloqueada ni rompa el árbol de renderizado.
- **Acceso directo a una cotización que no pertenece al profesional o inexistente**: La interfaz debe mostrar un estado de error 404/403 controlado indicando que la cotización no fue encontrada o no se tienen permisos para consultarla, con un botón para regresar al listado.
- **Solicitud asociada cancelada por el cliente**: La cotización del profesional debe mostrarse claramente con la indicación del estado actual de la solicitud asociada (ej. badge "Solicitud Cancelada" o estado finalizado), preservando la lectura histórica del presupuesto.
- **Cambio de roles o sesión expirada**: Si el token expira mientras el usuario navega sus cotizaciones, el sistema debe gestionar la respuesta 401 cerrando la sesión de manera segura y redirigiendo a login conservando el origen.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE proveer una vista accesible para usuarios con rol Profesional autenticados que permita consultar la lista de sus cotizaciones realizadas.
- **FR-002**: El listado DEBE presentar para cada cotización: código/identificador, monto presupuestado con formato de moneda local, tiempo estimado de trabajo, badge con el estado (`SENT` / Enviada, `ACCEPTED` / Aceptada, `REJECTED` / Rechazada, `CANCELLED` / Cancelada), fecha y hora de creación/envío, título/categoría de la solicitud asociada y nombre del cliente solicitante.
- **FR-003**: El sistema DEBE ofrecer un mecanismo de filtrado por estado de cotización (Todas, Enviadas, Aceptadas, Rechazadas, Canceladas).
- **FR-004**: El sistema DEBE permitir ordenar y presentar las cotizaciones por fecha descendente de manera predeterminada.
- **FR-005**: El sistema DEBE incluir un enlace o acceso directo desde la barra de navegación / menú del profesional hacia la sección "Mis Cotizaciones" (o dentro del panel del profesional).
- **FR-006**: El sistema DEBE permitir consultar el detalle extendido de una cotización seleccionada, mostrando: monto, tiempo estimado (en minutos u horas), notas/comentarios del profesional, distancia calculada en kilómetros, estado actual, fechas de creación/actualización y resumen de la solicitud asociada.
- **FR-007**: El sistema DEBE permitir la navegación hacia la pantalla de detalle de la solicitud vinculada (`/solicitudes/:id`).
- **FR-008**: El sistema DEBE mostrar estados visuales claros para: estado de carga (skeletons / loaders), estado vacío (sin cotizaciones o sin coincidencias de filtro), y estado de error con acción de reintento.
- **FR-009**: El sistema DEBE respetar el desacoplamiento estricto de la arquitectura: componentes UI en `src/components/` o `src/pages/`, llamadas HTTP exclusivas en `src/services/`, hooks en `src/hooks/` y DTOs tipados en `src/types/`.
- **FR-010**: El sistema DEBE proveer soporte de datos simulados (mock en memoria) cuando la variable `VITE_ENABLE_MOCK_API` esté activa, permitiendo pruebas manuales y desarrollo desacoplado del backend.

### Key Entities

- **Cotización del Profesional (QuotationListItem / QuotationDetail)**: Entidad que representa la propuesta enviada por el profesional. Atributos: `id`, `serviceRequestId`, `serviceRequestTitle`, `serviceRequestStatus`, `clientName`, `amount`, `estimatedMinutes`, `note`, `distanceKm`, `status`, `createdAt`, `updatedAt`.
- **Filtro de Estado de Cotización**: Criterio de selección que restringe las cotizaciones visualizadas (`ALL`, `SENT`, `ACCEPTED`, `REJECTED`, `CANCELLED`).
- **Solicitud de Servicio Resumida (ServiceRequestSummary)**: Datos de contexto del trabajo (`id`, `title`, `status`, `client`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El profesional puede visualizar el listado completo de sus cotizaciones con sus estados y montos en un tiempo de renderizado menor a 1 segundo desde la recepción de los datos.
- **SC-002**: El filtrado por estado de cotización actualiza la vista de forma inmediata (feedback instantáneo) sin recarga completa de la página.
- **SC-003**: El 100% de los elementos visuales siguen estrictamente la paleta de colores, tipografías y componentes del sistema de diseño AlToque (`brand-*`, `DashboardLayout`, tokens de estado).
- **SC-004**: Los usuarios no autorizados o con rol Cliente tienen un 0% de posibilidad de acceder a la vista de cotizaciones del profesional sin ser redirigidos.
- **SC-005**: Cobertura de pruebas unitarias y de integración de componentes/hooks para los flujos principales (listado, filtrado, estado vacío, visualización de detalle y navegación a solicitud) con resultado exitoso.

## Assumptions

- El backend expone los endpoints correspondientes a la US 23 (`GET /api/v1/professionals/me/quotations` o equivalente REST para listado con parámetro de estado opcional, y `GET /api/v1/quotations/:id` o `/api/v1/professionals/me/quotations/:id` para el detalle).
- La sesión del profesional y los tokens JWT vigentes contienen la información de autenticación y rol requerida.
- La pantalla de detalle de solicitud (`/solicitudes/:id`) desarrollada en US 4A/4B ya existe y está disponible para navegación contextual.
- No se requiere geolocalización activa desde el navegador en el frontend, ya que las distancias son calculadas por el backend.

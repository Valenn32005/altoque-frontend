# Feature Specification: Panel de solicitudes para el profesional (US-4A)

**Feature Branch**: `feature/us-4A-ver-solicitudes`

**Created**: 2026-10-25

**Status**: Draft

**Input**: User description: "US-4A-UI: Panel de solicitudes para el profesional. Como Profesional quiero ver el listado de solicitudes de trabajo compatibles con mi perfil y abrir el detalle de una para decidir si me interesa cotizar. Rutas: listado en `/solicitudes` y detalle en `/solicitudes/:id` (id numérico); reutilizar la pantalla de login y el panel/layout del profesional existentes. Los prototipos de `docs/prototypes/us-4a/` son la referencia visual; el contrato del backend es la referencia de datos y comportamiento. Agregar una sección de diferencias entre prototipo y contrato. Listado con tarjetas, paginación, estados de carga, vacío, página fuera de rango, error y éxito. Detalle con descripción, oficio, zona, disponibilidad, estado, distancia, fecha, galería tolerante a vacío y errores, y vuelta al listado. No mostrar contacto del cliente, coordenadas ni `clientId`; no incluir cotización. Desarrollo contra mock en memoria con `VITE_ENABLE_MOCK_API` y escenarios de varias páginas, vacío, error de red, 403, 409, sesión vencida (401) y detalle no disponible."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver solicitudes compatibles en mi zona (Priority: P1)

Como profesional autenticado y habilitado, quiero entrar a `/solicitudes` y ver las solicitudes de trabajo que el backend considera compatibles con mi perfil, para evaluar rápidamente cuáles me interesan antes de abrir una.

**Why this priority**: Es el punto de entrada del panel y el valor principal de la historia: sin el listado el profesional no puede descubrir solicitudes. Entrega un MVP útil por sí solo.

**Independent Test**: Ingresar a `/solicitudes` con una sesión profesional y datos de prueba; comprobar que se muestran las tarjetas con oficio, título, descripción breve, zona, distancia, fecha y estado, en el orden devuelto por el backend, dentro del layout profesional existente.

**Acceptance Scenarios**:

1. **Given** un profesional autenticado con solicitudes compatibles, **When** abre `/solicitudes`, **Then** ve una lista de tarjetas con oficio, título, descripción breve, zona, distancia aproximada, fecha de publicación local y estado legible, sin reordenarlas en el cliente.
2. **Given** una solicitud con estado `OPEN`, **When** se renderiza su tarjeta, **Then** el estado se muestra como “Abierta”; si el estado es `IN_QUOTATION`, se muestra “En cotización”.
3. **Given** una solicitud con `distanceKm` igual a `2.4` o a `3`, **When** se muestra en la tarjeta, **Then** la distancia se lee “2,4 km” o “3,0 km” respectivamente (siempre un decimal, con coma decimal y sin depender del separador del navegador).
4. **Given** una solicitud con `createdAt` en ISO-8601, **When** se muestra la fecha, **Then** se presenta como fecha absoluta local en formato es-AR (por ejemplo, `24/10/2026`), nunca como “Hoy”, “Ayer” o “Hace 3 días”.
5. **Given** una solicitud con descripción extensa, **When** se muestra en la tarjeta, **Then** se presenta una versión breve de hasta dos líneas, sin modificar el dato original que se usa en el detalle.
6. **Given** el listado cargado, **When** el profesional observa las tarjetas, **Then** no se muestran nombre, foto, teléfono, correo, dirección exacta, coordenadas ni `clientId` del cliente.

---

### User Story 2 - Abrir el detalle de una solicitud (Priority: P1)

Como profesional, quiero abrir `/solicitudes/:id` desde una tarjeta para leer la descripción completa, conocer la zona, la disponibilidad, la distancia, la fecha, el estado y las fotos adjuntas, y decidir si me interesa cotizar más adelante.

**Why this priority**: El detalle es la pantalla donde el profesional obtiene la información necesaria para evaluar el trabajo. Sin él, el listado no alcanza para tomar una decisión.

**Independent Test**: Desde una tarjeta, abrir su detalle con un id numérico válido; comprobar que se muestran todos los campos contratados, la galería (o su estado vacío), el enlace “Volver al listado” y que no aparece información de contacto ni el `clientId`.

**Acceptance Scenarios**:

1. **Given** una solicitud visible en el listado, **When** el profesional activa “Ver detalle”, **Then** navega a `/solicitudes/{id}` y ve título, descripción completa, oficio, zona, disponibilidad, estado, distancia, fecha y galería.
2. **Given** un detalle con fotos, **When** se renderiza la galería, **Then** las imágenes respetan el orden indicado por `displayOrder`, tienen texto alternativo descriptivo y no muestran datos del cliente.
3. **Given** un detalle sin fotos (`photos` vacío), **When** se renderiza la galería, **Then** se muestra un mensaje claro de que la solicitud no tiene fotos, sin romper el layout.
4. **Given** una foto cuya URL falla al cargar, **When** se renderiza, **Then** se muestra un reemplazo accesible (por ejemplo, “No se pudo cargar la imagen”) en lugar de un ícono de imagen rota, sin afectar al resto de la galería.
5. **Given** el detalle abierto, **When** el profesional activa “Volver al listado”, **Then** regresa a `/solicitudes`.
6. **Given** el detalle de una solicitud, **When** el profesional recorre la pantalla, **Then** no ve botón ni flujo de cotización, ni precio, urgencia, mapa, contacto del cliente o `clientId`.
7. **Given** una carga de detalle en curso, **When** la pantalla aún no tiene datos, **Then** se muestra un skeleton con `aria-busy` y un anuncio accesible de “Cargando solicitud”.
8. **Given** un 404 de detalle, **When** se procesa, **Then** se muestra que la solicitud ya no está disponible con el enlace “Volver al listado”; ante 500 o error de red se muestra el mensaje y “Reintentar”.

---

### User Story 3 - Navegar entre páginas del listado (Priority: P2)

Como profesional, quiero avanzar y retroceder entre páginas de solicitudes, sabiendo en qué página estoy y cuántas solicitudes hay en total, para revisar todas las oportunidades disponibles sin perder el contexto.

**Why this priority**: El backend pagina por defecto y puede haber más solicitudes que las visibles en una pantalla. Sin paginación, el profesional no puede acceder al resto de los resultados.

**Independent Test**: Con datos de al menos dos páginas, usar “Página siguiente” y “Página anterior”; comprobar que se solicita la página correcta (`page` desde 0), que el indicador y el total se actualizan y que la vista vuelve al inicio del listado.

**Acceptance Scenarios**:

1. **Given** un listado con varias páginas, **When** el profesional abre la primera página, **Then** ve “Página 1 de N”, el total de solicitudes y el control “Página anterior” deshabilitado.
2. **Given** el listado en una página intermedia, **When** activa “Página siguiente” o “Página anterior”, **Then** se solicita la página correspondiente y se actualizan las tarjetas, el indicador y el total.
3. **Given** la última página según `hasNext: false`, **When** se renderiza la paginación, **Then** “Página siguiente” queda deshabilitado.
4. **Given** un cambio de página exitoso, **When** se muestran los nuevos resultados, **Then** la vista se desplaza al inicio del listado y el foco queda en un punto equivalente (título o inicio de la lista).
5. **Given** una respuesta que llega fuera de orden por un cambio rápido de página, **When** finaliza la carga, **Then** solo se muestran los datos de la página solicitada más recientemente.

---

### User Story 4 - Entender los estados de carga, vacío, página sin resultados, error y éxito (Priority: P2)

Como profesional, quiero saber si el listado está cargando, si no hay solicitudes compatibles, si una página no tiene resultados, si ocurrió un error y qué puedo hacer, para no confundir una pantalla vacía con una falla ni quedar bloqueado.

**Why this priority**: La solicitud y el detalle dependen de la red y del backend. Una comunicación clara de estados evita frustración y reintentos innecesarios.

**Independent Test**: Simular carga lenta, respuesta vacía de zona, página fuera de rango, error de red, 403, 409, 401 y error de servidor; comprobar que cada estado tiene un mensaje claro y las acciones permitidas (reintentar, volver al listado, ir a la primera página, etc.).

**Acceptance Scenarios**:

1. **Given** una carga inicial o un cambio de página en curso, **When** la pantalla aún no tiene datos, **Then** se muestra un skeleton de tarjetas y la región se marca como ocupada (`aria-busy`), con un anuncio accesible de “Cargando solicitudes”.
2. **Given** una respuesta exitosa con `totalElements: 0` y `content: []`, **When** se renderiza el listado, **Then** se muestra un estado vacío con el mensaje “Por ahora no hay solicitudes en tu zona” y una explicación de que aparecerán cuando un cliente publique un pedido compatible.
3. **Given** un error de red o un 500 al cargar el listado, **When** se renderiza el error, **Then** se muestra un mensaje claro y un botón “Reintentar” que vuelve a solicitar la misma página.
4. **Given** un 403, **When** se procesa el error, **Then** se muestra el `message` devuelto por el backend (o un mensaje de respaldo si faltara) sin redirigir.
5. **Given** un 409 de cobertura no configurada, **When** se procesa el error, **Then** se muestra un mensaje accionable que indica configurar la zona y el radio de cobertura, sin inventar una pantalla ni un endpoint de cobertura.
6. **Given** un listado cargado correctamente, **When** el profesional lo recorre, **Then** ve el total de solicitudes y las tarjetas, sin mensajes de error residuales de intentos anteriores.
7. **Given** una respuesta con `content: []` y `totalElements > 0`, **When** se renderiza el listado, **Then** se muestra “No hay resultados en esta página” con el botón “Ir a la primera página”, y no se usa el mensaje de zona sin solicitudes.

---

### User Story 5 - Acceso coherente con la sesión y el rol (Priority: P2)

Como usuario, quiero que las rutas de solicitudes respeten mi sesión y mi rol, para que el cliente siga viendo su experiencia actual y el profesional acceda solo a su panel.

**Why this priority**: `/solicitudes` ya existe para clientes. La nueva pantalla profesional no debe romper esa ruta ni exponer el panel profesional a quien no corresponde.

**Independent Test**: Con sesión de cliente, abrir `/solicitudes` y comprobar que se mantiene “Mis solicitudes”; con sesión profesional, comprobar que se muestra el nuevo panel. Sin sesión, comprobar la redirección al login existente. Ante un 401, comprobar que se cierra la sesión local y se redirige una sola vez, sin bucle.

**Acceptance Scenarios**:

1. **Given** una sesión de cliente, **When** abre `/solicitudes`, **Then** sigue viendo la pantalla existente “Mis solicitudes” con sus acciones de cliente.
2. **Given** una sesión profesional habilitada, **When** abre `/solicitudes`, **Then** ve el nuevo panel dentro del layout profesional existente.
3. **Given** una sesión profesional, **When** abre `/solicitudes/{id}` con un id numérico, **Then** accede al detalle profesional.
4. **Given** una sesión de cliente, **When** intenta abrir `/solicitudes/{id}`, **Then** no accede al detalle profesional y recibe el estado de acceso no permitido del control de rutas por rol.
5. **Given** un usuario sin sesión, **When** abre `/solicitudes` o `/solicitudes/{id}`, **Then** es llevado a la pantalla de login existente.
6. **Given** una respuesta 401 durante una carga del listado o del detalle, **When** se procesa, **Then** se cierra la sesión local, se redirige al login existente una sola vez y no se produce un bucle de redirección.
7. **Given** una sesión profesional, **When** abre `/solicitudes/nueva` o `/solicitudes/{id}/editar`, **Then** esas rutas de cliente conservan su comportamiento actual y no son capturadas por el nuevo detalle.

---

### Edge Cases

- **Id no numérico en la ruta**: `/solicitudes/abc`, `/solicitudes/1.5`, `/solicitudes/-2` o `/solicitudes/0` deben mostrar el estado “Solicitud no encontrada” con enlace al listado, sin llamar al backend.
- **Id numérico inexistente o solicitud ya no disponible**: el backend responde 404; el detalle muestra el mensaje y el enlace al listado. No se reintenta automáticamente.
- **Respuesta 400 por parámetros inválidos**: se muestra el `message` del backend y el profesional puede reintentar.
- **Página fuera de rango** (`content: []` y `totalElements > 0`): se muestra “No hay resultados en esta página” con el botón “Ir a la primera página”, que solicita `page=0` y vuelve al inicio del listado. No se usa el mensaje de zona sin solicitudes, no se inventan solicitudes ni se reordena.
- **Respuesta de detalle con `photos: []`**: el detalle se muestra completo y la galería informa que no hay fotos.
- **Todas las fotos fallan al cargar**: se muestran los reemplazos accesibles; el resto del detalle sigue visible.
- **Descripción con saltos de línea**: el detalle conserva los saltos; el listado muestra una versión breve.
- **Descripción vacía**: la tarjeta y el detalle muestran un texto de respaldo (“Sin descripción”) en lugar de un espacio en blanco.
- **Oficio o zona vacíos**: se muestra un texto de respaldo (“Oficio no especificado”, “Zona no especificada”) sin romper la tarjeta ni el detalle.
- **Distancia con muchos decimales o valor entero**: se formatea siempre con un decimal y se reemplaza el punto por coma manualmente (`2,4 km`, `3,0 km`), sin depender de la configuración regional del navegador.
- **Fecha inválida o ausente**: se muestra un texto de respaldo (“Fecha no disponible”) sin romper la tarjeta ni el detalle.
- **Cambio rápido de página**: solo la última solicitud en curso puede actualizar la pantalla.
- **Reintento durante una carga**: el botón se deshabilita mientras la petición está en curso para evitar solicitudes duplicadas.
- **Error de red en el detalle**: se muestra el mensaje y “Reintentar”; el enlace al listado sigue disponible.
- **403 o 409 en el detalle**: se muestra el `message` del backend y el enlace al listado; no se ofrece cotizar.
- **Sesión vencida (401)**: se cierra la sesión local y se redirige al login una sola vez, sin un bucle de redirección; no se muestra un error genérico que invite a reintentar con el mismo token.
- **Layout en pantallas pequeñas**: las tarjetas, la paginación y la galería se apilan sin desbordamiento horizontal; los controles conservan áreas táctiles y foco visible.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El profesional autenticado DEBE poder acceder al listado de solicitudes compatibles en la ruta exacta `/solicitudes`.
- **FR-002**: El sistema DEBE reutilizar la pantalla de login existente y el layout/panel profesional existente; no se crea un login ni un layout nuevos.
- **FR-003**: La ruta `/solicitudes` DEBE resolver la experiencia según el rol de la sesión: `CLIENT` conserva la pantalla “Mis solicitudes” actual y `PROFESSIONAL` recibe el nuevo panel. Sin sesión, se redirige al login.
- **FR-004**: La ruta `/solicitudes/:id` DEBE corresponder al detalle profesional y aceptar únicamente ids numéricos positivos. Las rutas de cliente `/solicitudes/nueva` y `/solicitudes/:id/editar` DEBEN conservar su comportamiento actual.
- **FR-005**: Cada tarjeta del listado DEBE mostrar, como mínimo: nombre del oficio, título, descripción breve, zona publicada, distancia aproximada, fecha de publicación local y estado legible.
- **FR-006**: El estado DEBE mostrarse con etiquetas legibles: `OPEN` como “Abierta” e `IN_QUOTATION` como “En cotización”. No se muestran los códigos crudos del backend.
- **FR-007**: La distancia DEBE formatearse siempre con un decimal y el sufijo `km`, reemplazando el punto por coma manualmente (por ejemplo, `2,4 km` y `3,0 km` para un valor entero), a partir de `distanceKm` y sin depender de la configuración regional del navegador.
- **FR-008**: La fecha DEBE mostrarse como fecha absoluta local en formato es-AR (por ejemplo, `24/10/2026`), a partir de `createdAt`. No se usan fechas relativas.
- **FR-009**: El front NO DEBE reordenar las solicitudes. El orden es el devuelto por el backend (más cercanas primero) y se conserva tal cual; el texto “Más cercanas primero” describe ese orden y debe revisarse si el backend cambia el criterio.
- **FR-010**: El listado DEBE mostrar el total de solicitudes y una paginación con “Página anterior”, “Página siguiente” e indicador “Página X de Y”. `page` se envía desde 0; `X` se muestra desde 1 usando la página confirmada por la respuesta; el tamaño de página es 20. Si `totalPages` es 0 y `totalElements` es 0, se oculta la paginación y se muestra el estado vacío de zona.
- **FR-011**: Al cambiar de página, el sistema DEBE solicitar la nueva página, actualizar los datos y volver al inicio del listado; las respuestas obsoletas no deben reemplazar la página vigente.
- **FR-012**: La paginación DEBE deshabilitar “Página anterior” en `page = 0` y “Página siguiente” cuando `hasNext` sea `false`.
- **FR-013**: El listado DEBE implementar los estados de carga con skeleton y `aria-busy`, vacío de zona, página sin resultados, error con mensaje y opción de reintentar (excepto 401), y éxito.
- **FR-014**: Cuando `totalElements === 0`, el estado vacío DEBE mostrar “Por ahora no hay solicitudes en tu zona” y explicar que aparecerán cuando un cliente publique un pedido compatible, sin ofrecer filtros ni acciones no contratadas. Este mensaje no se usa cuando `totalElements > 0`.
- **FR-015**: Cada tarjeta DEBE ofrecer un enlace o botón “Ver detalle” accesible que navegue a `/solicitudes/{id}`; el nombre accesible debe incluir el título de la solicitud.
- **FR-016**: El detalle DEBE mostrar título, descripción completa, oficio, zona, disponibilidad, estado legible, distancia, fecha y galería de fotos, además del enlace “Volver al listado”.
- **FR-017**: La galería DEBE tolerar `photos: []` y URLs que fallen. Sin fotos, muestra un mensaje; con una imagen rota, muestra un reemplazo accesible y continúa con las demás.
- **FR-018**: El detalle NO DEBE mostrar nombre, foto, teléfono, correo ni dirección exacta del cliente, coordenadas, `clientId`, precio, urgencia, mapa, chat, notificaciones ni botón/flujo de cotización.
- **FR-019**: Ante un id de ruta no numérico o no positivo, el detalle DEBE mostrar “Solicitud no encontrada” con enlace al listado sin realizar la petición al backend.
- **FR-020**: Ante cualquier error del backend, la interfaz DEBE mostrar prioritariamente el campo `message` del cuerpo de error. Si falta o está vacío, se usa un mensaje de respaldo específico del código HTTP.
- **FR-021**: Ante 400, se muestra el mensaje del backend. Ante 401, se cierra la sesión local y se redirige al login existente una sola vez, sin bucle de redirección. Ante 403, se muestra el mensaje del backend sin redirigir. Ante 404 en el listado (por ejemplo, perfil inexistente), se muestra el mensaje del backend. Ante 404 en el detalle, se muestra que la solicitud ya no está disponible con enlace al listado. Ante 409, se muestra un mensaje accionable sobre la cobertura. Ante 500 o error de red, se muestra el mensaje y se ofrece reintentar.
- **FR-022**: El detalle DEBE ofrecer “Reintentar” para 500 o error de red, y mantener el enlace al listado en todos los estados de error.
- **FR-023**: La interfaz DEBE reutilizar los tokens `brand-*`, el componente `Button` de `components/ui/` y los íconos de `lucide-react`. No se copian medidas ni colores en píxeles del prototipo.
- **FR-024**: La interfaz DEBE respetar la identidad visual del panel profesional existente (variante `professional` del layout), aunque el prototipo use una barra verde. No se modifica el layout compartido para esta historia.
- **FR-025**: La interfaz DEBE cumplir accesibilidad básica: un `h1` por pantalla, encabezados jerárquicos, enlaces y botones con nombres accesibles, foco visible, `aria-busy` durante la carga, `role="alert"` para errores, textos alternativos descriptivos en las imágenes y estados que no dependan solo del color.
- **FR-026**: La interfaz DEBE ser responsive y mantener legibles las tarjetas, la paginación, el detalle y la galería en pantallas pequeñas.
- **FR-027**: El servicio DEBE usar el `apiClient` existente, cuyo interceptor lee el token mediante `getAuthToken`, y no debe realizar llamadas HTTP directas desde componentes de UI.
- **FR-028**: El desarrollo DEBE usar un mock en memoria activado con `VITE_ENABLE_MOCK_API`, con el mismo contrato que el servicio real, paginación real y escenarios seleccionables de varias páginas, vacío, página fuera de rango, error de red, 403, 409, sesión vencida (401) y detalle no disponible. El escenario “Sesión vencida” DEBE responder 401 con `message` tanto en el listado como en el detalle. El escenario “Página fuera de rango” DEBE ser determinista y no depender de contadores ni del número de invocaciones: la página 0 devuelve datos normales y toda página mayor o igual a 1 devuelve `content: []` con `totalElements: 25`, `totalPages: 2` y `hasNext: false`, de modo que “Ir a la primera página” solicita `page=0` y vuelve a mostrar datos aunque React.StrictMode ejecute los efectos dos veces.
- **FR-029**: El mock DEBE permitir cambiar de escenario mediante un selector visible solo en desarrollo, documentado, sin editar código ni reiniciar la aplicación y sin afectar la experiencia cuando el mock está desactivado. El selector DEBE incluir las opciones “Varias páginas”, “Vacío”, “Página fuera de rango”, “Error de red”, “403”, “409”, “Sesión vencida” y “Detalle no disponible”.
- **FR-030**: La implementación NO DEBE agregar dependencias nuevas, NO DEBE usar `any` (los casos dinámicos usan `unknown` con type guards) y DEBE usar imports relativos como el resto del código.
- **FR-031**: Los tests DEBEN estar colocados junto al código que prueban y usar Vitest con Testing Library, cubriendo servicio, mock, hook, listado, detalle, paginación, validación de id y errores principales. Los tests que dependan de fechas DEBEN usar horarios cercanos al mediodía UTC o fijar la zona horaria, para no depender de la máquina que los ejecuta.
- **FR-032**: La estructura visual, la jerarquía, los textos de interfaz y los estados DEBEN tomar como referencia los tres prototipos de `docs/prototypes/us-4a/`, adaptados al contrato y al sistema de diseño existente. Cuando el prototipo muestre un elemento sin respaldo en el contrato, prevalece el contrato y se documenta en la sección de diferencias.
- **FR-033**: Cuando el listado reciba `content: []` con `totalElements > 0`, DEBE mostrar “No hay resultados en esta página” y un botón “Ir a la primera página” que solicite `page=0` y vuelva al inicio del listado. En ese estado se oculta la paginación para no mostrar un indicador fuera de rango. No DEBE mostrar el mensaje “Por ahora no hay solicitudes en tu zona”, ni inventar solicitudes, ni reordenar.
- **FR-034**: Deben existir tests del 401 para el listado y para el detalle que verifiquen que se cierra la sesión local, que se redirige al login existente una sola vez y que no se produce un bucle de redirección.
- **FR-035**: El escenario “Sesión vencida” DEBE ser de un solo uso: inmediatamente después de emitir el 401, el mock DEBE restablecer el escenario a “Varias páginas” en `sessionStorage`, tanto en `list` como en `getById`, para que el desarrollador no quede bloqueado tras el cierre de sesión. DEBE existir un test que verifique el restablecimiento y que la invocación siguiente devuelva datos normales.

### Contract & Data Constraints

El contrato del backend es la fuente de verdad para los datos y el comportamiento. No se inventan campos ni endpoints para cubrir elementos del prototipo.

- **Listado**: `GET /api/v1/professionals/me/service-requests?page={page}&size={size}`
  - Requiere `Authorization: Bearer` y rol `PROFESSIONAL`.
  - `page` comienza en 0.
  - `size` acepta de 1 a 50; por defecto 20. En esta historia el front usa 20 y no expone un selector de tamaño.
  - Respuesta:
    ```json
    {
      "content": [
        {
          "id": 1,
          "title": "Pérdida de agua en la cocina",
          "description": "Descripción completa de la solicitud",
          "tradeCode": "PLOMERIA",
          "tradeName": "Plomería",
          "serviceLocation": "Caballito",
          "distanceKm": 2.4,
          "status": "OPEN",
          "createdAt": "2026-10-24T14:30:00Z"
        }
      ],
      "page": 0,
      "size": 20,
      "totalElements": 25,
      "totalPages": 2,
      "hasNext": true
    }
    ```
- **Detalle**: `GET /api/v1/professionals/me/service-requests/{id}`
  - Requiere `Authorization: Bearer` y rol `PROFESSIONAL`.
  - Devuelve los mismos campos del listado más:
    ```json
    {
      "clientId": 101,
      "availability": "Lunes a viernes, tarde",
      "photos": [
        {
          "id": "11111111-1111-4111-8111-aaaaaaaaaaaa",
          "imageUrl": "https://cdn.altoque.com/solicitudes/foto-1.jpg",
          "displayOrder": 0
        }
      ]
    }
    ```
  - `clientId` se incluye en el tipo de detalle como número, pero **no se muestra ni se usa en la interfaz**.
- **Errores**: todos los errores traen `{ timestamp, status, error, message, path }`. Se muestra `message`. Códigos relevantes:
  - `400`: parámetros inválidos.
  - `401`: sin sesión válida o cuenta no habilitada.
  - `403`: perfil profesional no habilitado o sin rol profesional.
  - `404`: perfil inexistente o solicitud no disponible.
  - `409`: cobertura no configurada.
  - `500`: error del servidor.

### Textos de interfaz de referencia

Los textos del prototipo se conservan cuando tienen respaldo en el contrato. Como referencia:

- **Listado**: título “Solicitudes en tu zona” y subtítulo “Solicitudes activas que coinciden con tus oficios y tu radio de cobertura.”
- **Conteo**: “N solicitudes”, usando `totalElements`; no se usa el conteo fijo del prototipo.
- **Tarjeta**: enlace “Ver detalle”, con nombre accesible “Ver detalle de {título}”.
- **Paginación**: “Página anterior”, “Página siguiente” y “Página X de Y”.
- **Estado vacío de zona** (solo con `totalElements === 0`): “Por ahora no hay solicitudes en tu zona” y “Cuando un Cliente publique un pedido compatible con tus oficios y tu radio, lo vas a ver acá.”
- **Página sin resultados** (`content: []` y `totalElements > 0`): “No hay resultados en esta página” y botón “Ir a la primera página”.
- **Detalle**: enlace “Volver al listado”; encabezados “Descripción del problema” y “Horarios y zona”; metadatos “Publicada: {fecha}” y estado legible. La zona y la disponibilidad se muestran una sola vez, dentro de “Horarios y zona”.
- **Galería sin fotos**: “Esta solicitud no incluye fotos.”
- **Texto alternativo de fotos**: “Foto {n} de la solicitud: {título}”.
- **Foto rota**: “No se pudo cargar la imagen.”
- **Acciones de error**: “Reintentar” y “Volver al listado”.

### Mock & Development Constraints

- **Servicio**: se sigue el patrón existente del portfolio: una interfaz de servicio, una implementación real sobre `apiClient` y una implementación mock en memoria.
- **Interfaz**: debe exponer al menos `list(page, size)` y `getById(id)`, con los mismos tipos de respuesta y error que la implementación real.
- **Paginación del mock**: debe aplicar realmente `page` y `size`, calcular `totalElements`, `totalPages` y `hasNext`, y devolver páginas coherentes. Debe validar `page >= 0` y `size` entre 1 y 50; valores inválidos responden 400 con `message`. Una `page` mayor o igual a `totalPages` debe devolver `content: []` conservando `totalElements`, para reproducir el estado de página fuera de rango. El escenario “Página fuera de rango” es la excepción controlada: fuerza ese estado en toda página mayor o igual a 1.
- **Datos del mock**: debe incluir suficientes solicitudes para al menos dos páginas, con estados `OPEN` e `IN_QUOTATION`, distintas zonas, distancias y fechas, y un detalle con fotos. Debe incluir además un detalle sin fotos y una foto con URL inválida para probar la tolerancia. Las fechas del mock deben usar horarios cercanos al mediodía UTC para que el día local no cambie según la zona horaria de la máquina.
- **Escenarios mínimos**:
  1. Varias páginas con datos (por defecto).
  2. Listado vacío de zona (`totalElements: 0`).
  3. Página fuera de rango: la página 0 devuelve datos normales y cualquier página mayor o igual a 1 devuelve `content: []` con `totalElements: 25`, `totalPages: 2` y `hasNext: false`. Es determinista y no depende de cuántas veces se invoque el servicio, para que React.StrictMode (que ejecuta los efectos dos veces en desarrollo) no altere el resultado.
  4. Error de red.
  5. 403 con mensaje del backend.
  6. 409 de cobertura no configurada.
  7. Detalle no disponible: `getById` responde 404 para cualquier id, mientras el listado conserva datos para poder abrir una tarjeta y comprobar el estado.
  8. Sesión vencida: `list` y `getById` responden 401 con `message` del backend, para comprobar el cierre de sesión local, la redirección única al login y la ausencia de bucle. Es de un solo uso: al emitir el 401, el mock restablece el escenario a “Varias páginas” en `sessionStorage` para no dejar al desarrollador bloqueado tras el cierre de sesión.
- **Selección de escenario**: selector visible solo cuando `VITE_ENABLE_MOCK_API === 'true'`, con las opciones “Varias páginas”, “Vacío”, “Página fuera de rango”, “Error de red”, “403”, “409”, “Sesión vencida” y “Detalle no disponible”. La selección se conserva al navegar entre listado y detalle (por ejemplo, en `sessionStorage`), no requiere reiniciar Vite y no se renderiza cuando el mock está desactivado.
- **Reset**: el mock debe poder restablecerse a su estado inicial para los tests.

### Key Entities

- **ProfessionalServiceRequestSummary**: solicitud tal como llega al listado.
  - `id` (número), `title`, `description`, `tradeCode`, `tradeName`, `serviceLocation`, `distanceKm` (número), `status` (`OPEN` o `IN_QUOTATION`), `createdAt` (ISO-8601).
- **ProfessionalServiceRequestDetail**: detalle de la solicitud.
  - Todos los campos del resumen más `clientId` (número), `availability` y `photos`.
  - `clientId` no se muestra en la interfaz.
- **ProfessionalServiceRequestPhoto** (DTO `ServiceRequestPhoto`): foto adjunta.
  - `id` (UUID), `imageUrl` (URL absoluta), `displayOrder`.
  - El nombre del tipo en el front evita el choque con `ServiceRequestPhoto` de `src/types/solicitud.ts`.
- **ServiceRequestPage**: página de resultados.
  - `content`, `page`, `size`, `totalElements`, `totalPages`, `hasNext`.
- **ApiError**: error del backend.
  - `timestamp`, `status`, `error`, `message`, `path`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de las tarjetas del listado muestra oficio, título, descripción breve, zona, distancia con un decimal y coma, fecha local es-AR y estado legible, sin reordenar los resultados.
- **SC-002**: El 100% de las solicitudes con estado `OPEN` o `IN_QUOTATION` se muestra con la etiqueta legible correspondiente y nunca con el código crudo.
- **SC-003**: Un profesional puede recorrer todas las páginas disponibles y volver al inicio del listado en cada cambio de página, sin perder el total ni el indicador “Página X de Y”.
- **SC-004**: El listado renderiza los estados de carga, vacío de zona, página sin resultados, error y éxito, y el detalle sus estados equivalentes; el 100% de las respuestas con `content: []` distingue correctamente entre `totalElements === 0` y `totalElements > 0`.
- **SC-005**: El 100% de los errores muestra el `message` del backend; un 401 cierra la sesión local y redirige al login una sola vez, sin bucle; un 404 de detalle ofrece volver al listado; un 409 explica cómo configurar la cobertura.
- **SC-006**: El 100% de los ids no numéricos en la ruta muestra “Solicitud no encontrada” sin generar una petición al backend.
- **SC-007**: El detalle no muestra en ningún caso nombre, foto, contacto, dirección exacta, coordenadas ni `clientId` del cliente, ni ofrece acciones de cotización.
- **SC-008**: La galería se mantiene usable con `photos: []`, con una o más imágenes rotas y con un número variable de fotos, sin romper el layout ni la accesibilidad.
- **SC-009**: Los escenarios de varias páginas, vacío, página fuera de rango, error de red, 403, 409, sesión vencida (401) y detalle no disponible pueden seleccionarse en desarrollo sin editar código ni reiniciar la aplicación; el escenario de página fuera de rango es determinista y el de sesión vencida se restablece solo a “Varias páginas” después del 401.
- **SC-010**: La funcionalidad se entrega sin dependencias nuevas y sin regresiones en la suite existente; la validación técnica del proyecto (tipos, tests y compilación) finaliza sin errores y no se usa `any`.

---

## Assumptions & External Dependencies

- **Backend y orden**: el backend ya filtra las solicitudes compatibles por oficio y cobertura, y las devuelve ordenadas de más cercanas a más lejanas. El front no replica ese filtro ni ese orden. El texto “Más cercanas primero” refleja el orden definido por el backend y debe revisarse si ese orden cambia.
- **Sesión y roles**: existen la pantalla de login (`/login`), el contexto de autenticación y el layout profesional (`DashboardLayout` con variante `professional`); se reutilizan sin rediseñarlos.
- **Rutas existentes**: `/solicitudes` ya pertenece al cliente y `/solicitudes/nueva` y `/solicitudes/:id/editar` son rutas de cliente. La nueva experiencia se resuelve por rol para no romperlas.
- **Login ante 401**: se usa la pantalla existente. No se implementa un nuevo flujo de autenticación ni se conserva una URL de retorno en esta historia.
- **Cobertura**: el backend expone un 409 cuando la cobertura no está configurada. El front muestra un mensaje accionable, pero no existe hoy una pantalla dedicada de cobertura con radio; por lo tanto no se enlaza a una ruta inventada.
- **Fotos**: `imageUrl` es una URL absoluta provista por el backend. Las fotos pueden faltar o fallar; la UI debe tolerarlo.
- **Formato de fecha**: se usa la zona horaria local del navegador y el formato es-AR; no se usan fechas relativas.
- **Fechas en tests**: los datos y aserciones que dependan de fechas deben usar horarios cercanos al mediodía UTC o fijar la zona horaria, para que el resultado no dependa de la máquina que ejecuta la suite.
- **Tamaño de página**: se usa el valor por defecto de 20. No se expone un selector de tamaño en esta historia.
- **Backend no disponible**: el desarrollo y la demostración se realizan contra el mock en memoria; la implementación real queda preparada sobre `apiClient`.
- **Sin dependencias nuevas**: no se incorporan librerías de paginación, fechas, estado global ni componentes.
- **Fuera de alcance**: cotizar, filtros, búsqueda, mapa, chat y notificaciones.

---

## Diferencias entre el prototipo y el contrato (Fuera de Alcance / Pendiente)

La siguiente tabla inventaria los elementos de los prototipos de `docs/prototypes/us-4a/` que no tienen respaldo en el contrato de esta historia. Ninguno se implementa inventando campos o endpoints.

| Elemento del prototipo | Qué muestra el prototipo | Respaldo en el contrato | Decisión |
|---|---|---|---|
| Cliente / “Publicada por” | Nombre “Martín Gómez” y avatar “MG” | No hay nombre, foto ni datos de contacto del cliente. Solo existe `clientId`, que no debe mostrarse | **Fuera de alcance**. No se muestra el bloque “Publicada por” |
| Contacto del cliente | Teléfono, correo o datos de contacto implícitos | No hay campos de contacto en el contrato | **Fuera de alcance** |
| Dirección exacta y coordenadas | Aviso de que la dirección exacta se muestra al aceptar la cotización | Solo se recibe `serviceLocation`; no hay dirección exacta ni coordenadas | **Fuera de alcance**. Se muestra únicamente la zona publicada |
| Mapa / geolocalización | Ícono de ubicación y referencia de cercanía | No hay coordenadas ni URL de mapa | **Fuera de alcance** |
| “Cotizar esta solicitud” | Botón principal del detalle | No hay endpoint ni flujo de cotización en esta historia | **Fuera de alcance** |
| Precio / presupuesto | No está en los prototipos entregados, pero se menciona como posible dato | No hay campo de precio | **Fuera de alcance** |
| Urgencia / prioridad | No está en los prototipos entregados | No hay campo de urgencia | **Fuera de alcance** |
| Cobertura del profesional | “Tu cobertura: Plomería · Gas · Radio de 10 km” y “Editar cobertura” | El contrato de solicitudes no expone cobertura ni radio. El perfil propio tiene zona de cobertura, pero no radio ni pantalla dedicada | **Pendiente / fuera de alcance**. El 409 muestra un mensaje accionable sin enlace inventado |
| “Ampliar radio de cobertura” | CTA del estado vacío | No hay endpoint ni pantalla de cobertura con radio | **Pendiente / fuera de alcance** |
| Buscador “Buscar solicitudes por oficio” | Campo de búsqueda en la topbar | No hay búsqueda en el alcance de esta historia | **Fuera de alcance**. Se oculta el buscador para no ofrecer una acción sin comportamiento |
| Filtros de solicitudes | No hay filtros visibles en los prototipos entregados, pero se mencionan como posible alcance | El contrato no recibe parámetros de filtro | **Fuera de alcance**. El backend entrega únicamente las solicitudes compatibles |
| Pills “US 4A · Listado / Detalle / Sin resultados” | Navegación de prototipo entre pantallas | No son parte del producto | **Fuera de alcance**. Se reemplazan por el selector de escenarios del mock, visible solo en desarrollo |
| “Más recientes primero” | Control de orden junto al total | El backend define el orden por cercanía y no hay parámetro de orden | **Fuera de alcance**. Se muestra “Más cercanas primero” como texto no interactivo |
| Fechas relativas (“Hoy”, “Ayer”, “Hace 3 días”) | Fecha de publicación relativa | `createdAt` es ISO-8601 y se muestra como fecha absoluta local es-AR | **Ajustado al contrato**. No se usan fechas relativas |
| “Solicitud activa” genérico | Estado textual genérico en el detalle | El contrato tiene `OPEN` e `IN_QUOTATION` | **Ajustado al contrato**. Se usan “Abierta” y “En cotización” |
| “3 solicitudes activas” | Conteo sin paginación | `totalElements` permite mostrar el total; la paginación agrega páginas | **Ajustado al contrato**. Se muestra el total real y la paginación |
| “a 2,3 km aprox.” | Distancia con sufijo aproximado | `distanceKm` es el único dato; el front formatea el valor | **Ajustado al contrato**. Se muestra siempre con un decimal y coma (`2,4 km`, `3,0 km`); el sufijo “aprox.” no es un dato |
| Barra lateral verde, chat y notificaciones | Identidad visual y accesos del prototipo | El layout profesional existente es azul; chat y notificaciones están fuera de alcance | **Ajustado al sistema de diseño**. Se reutiliza la variante profesional existente; chat y notificaciones no se implementan |
| “Foto 1” y “Foto 2” | Placeholders de galería | `photos` trae `imageUrl`, `id` y `displayOrder` | **Implementado con datos reales**. Si no hay fotos o fallan, se muestra el estado tolerante correspondiente |
| Descripción del problema / Horarios y zona | Títulos de sección del detalle | Los datos existen (`description`, `serviceLocation`, `availability`) | **Implementado**. Son títulos presentacionales; zona y disponibilidad no se repiten en la cabecera |
| Badges “Plomería” y “Gas” | Oficio de la solicitud | `tradeCode` y `tradeName` | **Implementado** con `tradeName` |

---

## Out of Scope

- Cotizar una solicitud, enviar presupuestos o cualquier flujo posterior a la decisión del profesional.
- Filtros, búsqueda, ordenamiento configurable, mapa, chat y notificaciones.
- Mostrar nombre, foto, teléfono, correo, dirección exacta, coordenadas o `clientId` del cliente.
- Precio, urgencia y cualquier dato que no esté en el contrato.
- Pantalla o endpoint de configuración de cobertura y radio.
- Modificar la experiencia actual del cliente en `/solicitudes`, `/solicitudes/nueva` o `/solicitudes/:id/editar`.
- Rediseñar el login, el layout profesional, el sistema de diseño o los tokens existentes.
- Cambios en el backend, nuevas dependencias, estado global nuevo o librerías de paginación/fechas.

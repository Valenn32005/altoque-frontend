# Feature Specification: Guardado de profesionales en Favoritos (Frontend)

**Feature Branch**: `20-favoritos-profesionales`

**Created**: 2026-10-30

**Status**: Draft

**Input**: User description: "US-20 — Guardado de profesionales en Favoritos (Frontend)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alternar estado de favorito desde el perfil público del profesional (Priority: P1)

Como Cliente autenticado, quiero poder marcar o desmarcar a un profesional como favorito directamente desde su perfil público mediante una acción clara y con respuesta visual inmediata, para gestionar rápidamente a los profesionales que me interesan.

**Why this priority**: Es la interacción nuclear del requerimiento. Sin la capacidad de guardar o quitar un favorito desde el perfil del profesional, el listado de favoritos no tiene origen ni utilidad. Provee valor inmediato al permitir recordar un profesional.

**Independent Test**: Puede probarse de forma aislada navegando al perfil público de un profesional estando autenticado como cliente: al presionar el botón de favorito, el estado cambia inmediatamente en pantalla y persiste en el backend.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado visualizando el perfil público de un profesional que aún no está en sus favoritos,
   **When** hace clic en el botón de favorito,
   **Then** el botón refleja inmediatamente el estado activo (ej. ícono lleno/resaltado y etiqueta descriptiva), se persiste la acción y se confirma el guardado exitoso sin recargar la página.

2. **Given** un cliente autenticado visualizando el perfil público de un profesional que ya se encuentra en sus favoritos,
   **When** hace clic en el botón de favorito para desmarcarlo,
   **Then** el botón refleja inmediatamente el estado inactivo (ej. ícono vacío o sin resaltar), se persiste la acción y se confirma la remoción sin recargar la página.

3. **Given** un cliente autenticado ingresando al perfil público de un profesional,
   **When** la pantalla termina de cargar los datos iniciales,
   **Then** el botón de favorito muestra con precisión si el profesional ya forma parte de sus favoritos o no.

4. **Given** un usuario no autenticado o con rol distinto a cliente (ej. profesional o visitante) visualizando el perfil público de un profesional,
   **When** visualiza la página,
   **Then** la opción interactiva de favorito no se encuentra disponible (u orienta al usuario a iniciar sesión como cliente si intenta interactuar).

---

### User Story 2 - Consultar la lista de profesionales favoritos (Priority: P2)

Como Cliente autenticado, quiero acceder a una sección dedicada dentro de mi panel de cliente para visualizar todos los profesionales que guardé como favoritos, con sus datos clave de contacto y acceso directo a sus perfiles.

**Why this priority**: Da sentido a la acción de guardado, permitiendo al cliente recuperar y comparar rápidamente a los profesionales de su interés sin tener que buscarlos nuevamente en el catálogo general.

**Independent Test**: Puede probarse navegando a la ruta de "Mis Favoritos" desde el menú o panel del cliente, verificando que los profesionales previamente marcados se listen con su nombre, oficio/especialidad, calificación/ubicación y enlace hacia su perfil.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado que ha guardado profesionales previamente,
   **When** accede a la sección de profesionales favoritos,
   **Then** se presenta una cuadrícula o lista ordenada con las tarjetas de los profesionales guardados y controles de paginación si superan el tamaño de página.

2. **Given** un cliente autenticado que no posee ningún profesional en favoritos,
   **When** accede a la sección de profesionales favoritos,
   **Then** se muestra un estado vacío comprensible que informa la ausencia de favoritos y provee un enlace o botón para explorar profesionales en la búsqueda.

3. **Given** un cliente autenticado visualizando la lista de favoritos,
   **When** hace clic sobre la tarjeta o nombre de un profesional,
   **Then** es redirigido al perfil público correspondiente de dicho profesional.

---

### User Story 3 - Quitar un profesional directamente desde la lista de favoritos (Priority: P3)

Como Cliente autenticado en la vista de favoritos, quiero poder remover a un profesional de mi lista directamente desde su tarjeta, para mantener mi lista organizada sin necesidad de navegar a cada perfil individual.

**Why this priority**: Optimiza la gestión y depuración de la lista de favoritos. Es complementario y aporta gran conveniencia operativa.

**Independent Test**: En la vista de lista de favoritos, hacer clic en la acción de remover sobre una tarjeta: el elemento desaparece de la lista actual con retroalimentación visual clara.

**Acceptance Scenarios**:

1. **Given** un cliente autenticado visualizando su lista de favoritos con al menos un profesional,
   **When** hace clic en la acción de quitar favorito dentro de la tarjeta del profesional,
   **Then** el elemento se remueve de la lista visible de manera inmediata y se sincroniza la eliminación.

2. **Given** un cliente autenticado removiendo el último profesional de la página actual o de la lista completa,
   **When** se confirma la remoción,
   **Then** la vista actualiza el contador/paginación o transiciona ordenadamente hacia el estado vacío.

---

### Edge Cases

- **Falla de conexión o error de red al alternar favorito**: Si la petición falla tras una actualización optimista en el perfil o en la lista, el sistema revierte el cambio visual al estado anterior y presenta un mensaje de alerta comprensible indicando que no se pudo completar la operación.
- **Doble clic rápido / peticiones concurrentes**: Si el usuario presiona el botón repetidas veces rápidamente, el sistema deshabilita la interacción durante el procesamiento o descarta pulsaciones redundantes evitando condiciones de carrera.
- **Sesión expirada o token inválido al interactuar**: Si el token expira mientras el usuario navega el perfil o la lista, la acción no queda bloqueada indefinidamente; se notifica que la sesión caducó y se redirige al inicio de sesión.
- **Profesional ya presente o ya removido en otra pestaña**: Si el estado local discrepa del servidor (por ejemplo, removido en otra pestaña), el sistema reconcilia el estado al recibir la respuesta y muestra el estado real.
- **Paginación al eliminar elementos**: Si el usuario elimina todos los elementos de la página actual habiendo páginas previas, la navegación retrocede a la página anterior disponible en lugar de quedar en una página vacía inválida.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE mostrar un control interactivo (botón o ícono toggle) para agregar/quitar a favoritos en el perfil público del profesional, exclusivo para usuarios autenticados con rol CLIENT.
- **FR-002**: Al cargar el perfil público del profesional, el sistema DEBE consultar y reflejar el estado actual de favorito del profesional para el cliente autenticado mediante un indicador visual (activo/inactivo).
- **FR-003**: El sistema DEBE permitir al cliente agregar un profesional a sus favoritos, reflejando el cambio de inmediato en la interfaz con feedback visual positivo.
- **FR-004**: El sistema DEBE permitir al cliente remover un profesional de sus favoritos desde el perfil público y desde la tarjeta de la lista de favoritos.
- **FR-005**: En caso de error de red o fallo del servidor al alternar el estado de favorito, el sistema DEBE revertir el estado visual y mostrar un mensaje de error claro y accesible.
- **FR-006**: El sistema DEBE proveer una vista de listado accesible desde la navegación del cliente (ej. panel de cliente o menú de usuario) donde se visualicen los profesionales guardados de forma paginada.
- **FR-007**: La vista de listado de favoritos DEBE contemplar estados diferenciados de carga (skeleton / spinner), lista vacía con llamado a la acción para buscar profesionales, y manejo de errores con opción de reintentar.
- **FR-008**: Cada elemento de la lista de favoritos DEBE exhibir información esencial del profesional (nombre completo, foto/avatar, profesión u oficio, calificación promedio si existe) y enlace directo a su perfil.
- **FR-009**: Para usuarios no autenticados o con rol profesional, el botón de favoritos en el perfil no debe permitir la modificación y debe permanecer oculto o redirigir al login en caso de clic informativo.

### Key Entities *(include if feature involves data)*

- **Favorito (FavoriteRelation)**: Representa el vínculo entre el cliente actual y un profesional seleccionado. Atributos conceptuales: identificador del profesional, estado de pertenencia a favoritos (`isFavorite`), fecha o momento de guardado.
- **Profesional Resumido en Favorito (FavoriteProfessionalSummary)**: Representación de lectura para la lista de favoritos. Atributos conceptuales: ID del profesional, nombre y apellido, especialidad u oficios principales, imagen de perfil o avatar, calificación o reputación, ubicación o zona.
- **Paginación de Favoritos (PaginatedFavorites)**: Estructura contenedora del listado. Atributos conceptuales: lista de profesionales favoritos de la página actual, número de página actual, total de páginas, total de elementos guardados.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: La confirmación visual del cambio de estado al pulsar favorito en el perfil ocurre en menos de 100 ms tras el clic del usuario (feedback inmediato).
- **SC-002**: Un cliente puede consultar su lista de profesionales favoritos en no más de 2 clics desde cualquier vista autenticada de la aplicación.
- **SC-003**: El 100% de los intentos fallidos por problemas de conexión o errores de servicio muestran un mensaje descriptivo y restauran el estado visual consistente sin necesidad de recargar la página manualmente.
- **SC-004**: Un cliente sin favoritos visualiza una pantalla explicativa clara con un enlace directo a explorar profesionales en el 100% de los casos.

## Assumptions

- Se asume que el backend ya expone los endpoints especificados para consultar el estado unitario, agregar, quitar y paginar la lista de favoritos bajo las rutas `/api/v1/clients/me/favorites*`.
- Se asume que el cliente web ya cuenta con el sistema de autenticación por JWT y rol de usuario en `AuthContext` para verificar la condición de rol `CLIENT`.
- Se asume que el diseño de las tarjetas de profesionales en la lista de favoritos reutilizará el estilo y componentes visuales consistentes con la referencia de UI del proyecto (`docs/ui-reference/base.html` y las tarjetas de búsqueda existentes).

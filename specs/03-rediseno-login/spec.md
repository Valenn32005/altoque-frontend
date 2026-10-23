# Feature Specification: Rediseño de Login según Prototipo v2

**Feature Branch**: `specs/03-rediseno-login`

**Created**: 2026-10-23

**Status**: Draft

**Input**: User description: "Historia de usuario (frontend): Como Usuario quiero que la pantalla de login tenga el diseño del prototipo v2 para que la experiencia sea coherente con el resto de la plataforma. Alcance: SOLO cambios visuales y de presentación en este repositorio. No modificar lógica de autenticación, endpoints ni validaciones existentes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visualización e Interacción de Login como Modal sobre la Portada (Priority: P1)

Como usuario que visita AlToque, quiero acceder al formulario de inicio de sesión presentado como una ventana modal sobre la pantalla de inicio (landing page) con una capa semitransparente de fondo, para no perder el contexto de navegación y tener una experiencia visual consistente con la referencia de diseño v2.

**Why this priority**: Es el cambio estructural principal del rediseño: pasar de una pantalla aislada y descontextualizada a un diálogo modal integrado con overlay sobre la portada.

**Independent Test**: Se puede probar navegando a la ruta de inicio de sesión o activando el diálogo desde la interfaz, verificando que la vista de inicio permanece visible de fondo atenuada por un backdrop semitransparente y que el modal se ubica centrado en pantalla.

**Acceptance Scenarios**:

1. **Given** un usuario no autenticado que solicita iniciar sesión (accediendo a la ruta `/login` o abriendo el modal desde la portada), **When** se presenta la vista de login, **Then** el formulario se renderiza dentro de un contenedor modal centrado con esquinas redondeadas y sombra prominente, sobre una capa de fondo semitransparente (overlay) que atenúa la landing page.
2. **Given** el modal de login abierto sobre la portada, **When** el usuario hace clic en el botón de cierre con forma de cruz ("×") o hace clic en el fondo semitransparente fuera del contenedor modal, **Then** el modal se cierra y el usuario regresa a la portada principal sin recargar la aplicación.
3. **Given** el modal de login abierto, **When** el usuario presiona la tecla `Escape`, **Then** el modal se cierra y el foco regresa a la navegación base.

---

### User Story 2 - Fidelidad Visual y Elementos del Formulario de Login v2 (Priority: P2)

Como usuario que va a ingresar sus credenciales, quiero ver una tarjeta de login con la tipografía, jerarquías, botón de acción verde ("Ingresar"), opción de alternar visibilidad de contraseña y enlace de acceso directo al registro, para identificar claramente la identidad visual y controles de AlToque.

**Why this priority**: Garantiza la fidelidad visual estricta requerida por la constitución (diseño v2) y mejora la usabilidad del ingreso de credenciales.

**Independent Test**: Inspeccionar visualmente el formulario en el modal y comprobar que el botón de envío principal tiene el estilo verde de la marca con texto "Ingresar", que existe la casilla de verificación "Mostrar contraseña" y que el pie incluye el texto y enlace hacia el registro.

**Acceptance Scenarios**:

1. **Given** el formulario de login visible, **When** el usuario observa el botón primario de acción, **Then** el botón muestra el texto "Ingresar" con la paleta verde principal (`#178052`), diferenciándose del botón genérico anterior.
2. **Given** el campo de contraseña con texto oculto (tipo password), **When** el usuario marca la casilla "Mostrar contraseña", **Then** el texto de la contraseña se hace legible inmediatamente en texto plano; y al desmarcar la casilla, vuelve a ocultarse.
3. **Given** el pie del formulario de login, **When** el usuario lee la sección inferior, **Then** se visualiza la leyenda "¿No tenés una cuenta? Registrate" donde "Registrate" es un enlace/botón navegable que redirige hacia el flujo de registro.
4. **Given** el botón alternativo "Ingresar con Google", **When** se renderiza en el diálogo, **Then** mantiene su funcionamiento y estética de proveedor externo dentro de la composición visual v2.

---

### User Story 3 - Preservación de Respuestas y Comportamientos Existentes de Autenticación (Priority: P3)

Como usuario que interactúa con el formulario de inicio de sesión rediseñado, quiero que las alertas de error de credenciales, cuenta no verificada, validaciones instantáneas en campos y redirecciones al dashboard tras el éxito se mantengan operativas y legibles dentro del modal.

**Why this priority**: Asegura que el cambio cosmético y de presentación no rompa ni degrade los flujos funcionales existentes ratificados en especificaciones previas.

**Independent Test**: Enviar credenciales incorrectas o vacías y verificar que los mensajes de validación y alertas de estado se presentan con claridad dentro de la estructura rediseñada sin desbordar el modal.

**Acceptance Scenarios**:

1. **Given** un usuario que ingresa credenciales inválidas y envía el formulario, **When** la respuesta de error es recibida, **Then** el mensaje de feedback de error se muestra legiblemente dentro del diálogo modal adaptado al ancho y diseño v2.
2. **Given** un usuario que completa exitosamente el ingreso, **When** la autenticación concluye, **Then** el diálogo modal desaparece y la aplicación navega al panel principal (Dashboard).
3. **Given** un usuario con sesión ya activa que ingresa directamente a `/login`, **When** la aplicación detecta el estado autenticado, **Then** es redirigido de forma automática al Dashboard tal como estipulan las reglas existentes.

---

### Edge Cases

- **Pantallas pequeñas o móviles**: Si la altura de la pantalla es reducida, el contenido del modal debe contar con desplazamiento vertical interno (`overflow-y: auto`) para asegurar que todos los campos y botones sean accesibles sin recortarse.
- **Preferencia de reducción de movimiento**: En dispositivos con configuración de reducción de movimiento activada (`prefers-reduced-motion: reduce`), las animaciones de entrada y salida del overlay y el diálogo deben atenuarse o deshabilitarse.
- **Navegación por URL directa**: Si un usuario ingresa directamente por barra de direcciones a la ruta `/login`, debe visualizar la experiencia del diálogo modal montado sobre la landing page base en lugar de una página en blanco aislada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La interfaz de inicio de sesión DEBE presentarse como un diálogo modal centrado con esquinas redondeadas (`20px`), padding generoso y elevación visual (sombra prominente), situado sobre una capa de oscurecimiento semitransparente (overlay/backdrop).
- **FR-002**: Al solicitar la vista de `/login`, el sistema DEBE mantener como fondo la página de inicio (Landing Page) cubierta por el backdrop semitransparente.
- **FR-003**: El modal DEBE incluir un botón de cierre superior derecho ("×") accesible que permita descartar el diálogo y retornar a la vista de inicio.
- **FR-004**: El sistema DEBE cerrar el modal de login cuando el usuario haga clic en el área exterior del diálogo (en el backdrop) o cuando presione la tecla `Escape`.
- **FR-005**: El botón principal de envío del formulario DEBE tener estilo verde corporativo (color `#178052`), presentar el texto "Ingresar" y mantener los estados de carga ("Ingresando...") y deshabilitado durante el envío.
- **FR-006**: El formulario DEBE incorporar un control de tipo checkbox etiquetado como "Mostrar contraseña", que al activarse revele el valor del campo de contraseña en texto visible y al desactivarse lo oculte nuevamente.
- **FR-007**: El pie del formulario DEBE contener la leyenda "¿No tenés una cuenta? Registrate", con un acceso interactivo hacia las rutas de registro de la plataforma.
- **FR-008**: El botón de inicio de sesión con Google DEBE preservarse intacto en su funcionalidad y flujo de autenticación, integrándose visualmente en el diálogo modal.
- **FR-009**: La presentación del formulario DEBE respetar el desacoplamiento estricto del proyecto: NO debe modificar la lógica de autenticación de `useAuth`, los servicios `authService`, ni los contratos/DTOs del backend.
- **FR-010**: El contenedor del modal DEBE contar con soporte para contenido scrolleable si las dimensiones del viewport móvil son inferiores a la altura total del modal (`max-height: calc(100% - 32px)`).

### Key Entities *(include if feature involves data)*

- **Presentational Login Modal State**: Estado de presentación en interfaz que determina si el diálogo modal se encuentra activo/visible sobre la portada y la visibilidad alterna del campo de contraseña.
- **User Authentication Credentials**: Datos de credenciales en memoria (correo electrónico, contraseña) gestionados exclusivamente en el cliente para su envío al servicio sin alteraciones en su estructura.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los elementos visuales definidos en el prototipo v2 (modal sobre portada, botón verde "Ingresar", checkbox de visibilidad de clave, botón de cierre y pie con enlace a registro) están presentes y son interactivos.
- **SC-002**: Los usuarios pueden cerrar el modal de inicio de sesión en un solo clic (vía cruz "×" o clic en el backdrop exterior) o mediante la tecla `Escape`, volviendo inmediatamente a la portada en menos de 100 milisegundos.
- **SC-003**: El 100% de las pruebas y validaciones funcionales existentes de autenticación (errores de credenciales, cuenta no verificada, redirección a dashboard) siguen respondiendo correctamente sin regresiones de lógica.
- **SC-004**: En dispositivos móviles con pantallas reducidas (ancho mínimo de 320px), la totalidad de los campos, mensajes y botones del modal permanecen accesibles sin desbordamiento horizontal.

## Assumptions

- **Alineación con la Constitución**: El diseño visual sigue estrictamente las especificaciones del archivo de referencia `docs/ui-reference/AlToque_flujo_completo_v2.html` (modal `#login`, overlay `.lbk`, color `#178052` y tipografías corporativas).
- **Persistencia de sesión**: El comportamiento ante sesiones ya autenticadas se mantiene: si un usuario autenticado intenta visualizar el modal o acceder a `/login`, se le redirige inmediatamente a `/dashboard`.
- **Integridad de Backend**: No se requieren cambios en APIs, esquemas JSON ni contratos del backend de AlToque.
- **Compatibilidad con Navegación**: El enrutamiento en `src/App.tsx` permitirá que la ruta `/login` abra el modal conservando la portada de fondo (por ejemplo utilizando rutas de fondo / modal routing de `react-router-dom`), permitiendo también el acceso mediante URLs directas o botones de la cabecera.

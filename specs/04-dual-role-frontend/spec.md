# Feature Specification: Soporte Dual Role en Frontend AlToque

**Feature Branch**: `specs/04-dual-role-frontend`

**Created**: 2026-10-23

**Status**: Draft

**Input**: User description: "Historia de usuario (frontend): Como Usuario con ambos roles activos quiero poder elegir con qué rol ingresar y cambiar entre ellos sin cerrar sesión, para operar como Cliente o Profesional según lo que necesite en cada momento. Alcance: SOLO este repositorio (frontend). El backend ya está implementado en la rama feature/mejoras-autenticacion del repo del backend."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Selección de rol al iniciar sesión con cuenta dual (Priority: P1)

Como usuario registrado que posee ambos perfiles activos (Cliente y Profesional), al ingresar mis credenciales válidas en la aplicación, quiero que se me presente un selector modal obligatorio para elegir con qué rol deseo operar en la sesión antes de acceder al sistema.

**Why this priority**: Es la puerta de entrada indispensable para que un usuario con roles concurrentes pueda identificarse y operar de forma unívoca con el perfil deseado desde el primer momento.

**Independent Test**: Puede probarse de forma independiente autenticando a un usuario con ambos roles activos: el sistema detiene la culminación de la sesión hasta que el usuario hace clic en "Continuar como Cliente" o "Continuar como Profesional", asignando el rol elegido en la sesión.

**Acceptance Scenarios**:

1. **Given** un usuario con ambos roles asignados ("CLIENT" y "PROFESSIONAL") que inicia sesión con credenciales correctas, **When** el backend responde con la lista completa de roles, **Then** el sistema presenta un modal de selección de rol con las opciones "Continuar como Cliente" y "Continuar como Profesional".
2. **Given** el modal de selección de rol en pantalla, **When** el usuario intenta cerrarlo mediante la tecla Escape, haciendo clic fuera del modal o buscando un botón de cierre, **Then** el modal permanece visible e inamovible (bloqueante sin botón de cierre).
3. **Given** el modal de selección de rol visible, **When** el usuario selecciona "Continuar como Cliente", **Then** se activa la sesión con el rol activo de Cliente y se permite el ingreso a las áreas autorizadas para dicho rol.
4. **Given** el modal de selección de rol visible, **When** el usuario selecciona "Continuar como Profesional", **Then** se activa la sesión con el rol activo de Profesional y se permite el ingreso a las áreas autorizadas para dicho rol.
5. **Given** un usuario que posee únicamente un solo rol activo, **When** inicia sesión con credenciales correctas, **Then** no se muestra ningún selector modal y la sesión se activa directamente con su único rol, preservando el flujo existente.

---

### User Story 2 - Conmutación de rol activo desde el Header sin cerrar sesión (Priority: P2)

Como usuario con ambos roles activos que ya se encuentra operando dentro de la aplicación, quiero poder alternar a mi otro rol desde el menú del encabezado (Header) de manera inmediata y sin cerrar sesión, para realizar gestiones correspondientes a mi otra faceta de usuario.

**Why this priority**: Brinda la flexibilidad operativa requerida sin obligar al usuario a desloguearse y volver a ingresar credenciales cada vez que necesite cambiar de contexto.

**Independent Test**: Puede probarse iniciando sesión con un usuario dual, abriendo el menú de usuario en el Header, seleccionando la acción de alternar rol y verificando que el rol activo y el token de sesión se actualizan al rol opuesto de forma exitosa.

**Acceptance Scenarios**:

1. **Given** un usuario con ambos roles activos que actualmente opera como Cliente, **When** abre su menú desplegable de usuario en el Header, **Then** visualiza la opción "Cambiar a Profesional" junto con las opciones habituales de su perfil.
2. **Given** un usuario con ambos roles activos que actualmente opera como Profesional, **When** abre su menú desplegable de usuario en el Header, **Then** visualiza la opción "Cambiar a Cliente" junto con las opciones habituales de su perfil.
3. **Given** un usuario con un único rol activo, **When** abre su menú desplegable en el Header, **Then** no se visualiza ninguna opción para cambiar de rol.
4. **Given** un usuario que selecciona la opción de cambio de rol en el menú, **When** se confirma la solicitud en el backend, **Then** la sesión local actualiza su token de autenticación y su rol activo de acuerdo a la respuesta del servidor, navegando o refrescando el contexto según el comportamiento establecido.
5. **Given** una falla de red o rechazo de autorización durante la solicitud de cambio de rol, **When** el servicio responde con error, **Then** el sistema muestra una notificación de error clara al usuario y conserva la sesión previa intacta sin desloguearlo arbitrariamente.

---

### Edge Cases

- ¿Qué sucede si el usuario intenta interactuar con rutas protegidas tras cambiar de rol? Las rutas restringidas para el rol anterior deben bloquear el acceso y redireccionar según las reglas de protección vigentes para el nuevo rol activo.
- ¿Cómo responde la interfaz ante demoras en la red durante la conmutación de rol? La opción del menú debe presentar un estado de carga o deshabilitarse temporalmente para evitar peticiones duplicadas consecutivas.
- ¿Qué ocurre si la respuesta de autenticación contiene roles vacíos o un formato inesperado? El sistema debe mantener el comportamiento de degradación segura sin romper la interfaz.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE almacenar en la sesión de usuario activa tanto la lista completa de roles disponibles de la cuenta (`roles`) como el rol activo actualmente seleccionado (`role`).
- **FR-002**: Cuando la respuesta de autenticación incluya más de un rol activo, el sistema DEBE interceptar la finalización del inicio de sesión y mostrar un diálogo modal de selección de rol.
- **FR-003**: El modal de selección de rol DEBE ser estrictamente modal y bloqueante: no contendrá botón de cierre (X), no permitirá ser cerrado presionando la tecla Escape ni haciendo clic en el fondo oscuro exterior.
- **FR-004**: El modal de selección de rol DEBE contener dos opciones visualmente diferenciadas: "Continuar como Cliente" con estilo de acento verde institucional y "Continuar como Profesional" con estilo de acento azul institucional.
- **FR-005**: Si la respuesta de autenticación contiene un único rol activo, el sistema DEBE omitir el selector modal y establecer directamente la sesión con dicho rol.
- **FR-006**: El menú de usuario en el encabezado (Header) DEBE detectar si la cuenta posee dos roles activos y, en tal caso, renderizar una acción para conmutar al rol opuesto ("Cambiar a Profesional" si el activo es Cliente, o "Cambiar a Cliente" si el activo es Profesional).
- **FR-007**: Al accionar el cambio de rol, el sistema DEBE enviar la solicitud de cambio de rol al servicio backend correspondiente enviando el identificador del rol destino.
- **FR-008**: Al completarse exitosamente la conmutación de rol, el sistema DEBE actualizar el token de autenticación y el rol activo dentro del almacenamiento y contexto de sesión.
- **FR-009**: El sistema NO DEBE alterar el tema visual global de la aplicación (verde/azul) en esta entrega, manteniéndolo como tarea futura.

### Key Entities *(include if feature involves data)*

- **Sesión de Usuario (UserSession)**: Estructura de estado de autenticación en el cliente. Atributos relevantes: identificador y datos básicos del usuario, token de autenticación, rol activo seleccionado (`role`) y conjunto de roles disponibles (`roles`).
- **Respuesta de Autenticación (LoginResponse)**: Respuesta provista por el servicio de autenticación. Incluye el token de acceso, el rol por defecto o de retrocompatibilidad y la colección de roles activos habilitados para la cuenta.
- **Respuesta de Cambio de Rol (SwitchRoleResponse)**: Respuesta provista por la acción de conmutación. Incluye nuevo token de acceso emitido, nuevo rol activo asignado, colección de roles vigentes y mensaje informativo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los usuarios con roles duales que inician sesión completan la selección explícita de su rol inicial antes de tener acceso a las áreas protegidas.
- **SC-002**: Ningún usuario con rol único experimenta pantallas intermedias o modales adicionales al iniciar sesión (tiempo de acceso idéntico al flujo actual).
- **SC-003**: El cambio de rol desde el Header se completa en menos de 2 segundos bajo condiciones normales de red sin requerir que el usuario vuelva a ingresar credenciales.
- **SC-004**: El 100% de los intentos de cierre involuntario del modal de selección de rol (clic exterior o Escape) son prevenidos exitosamente, garantizando la consistencia del rol activo en sesión.

## Assumptions

- El backend ya cuenta con la lógica y validaciones necesarias desplegadas para devolver la lista de roles en el login y procesar la conmutación en su endpoint respectivo.
- La distinción visual global de la aplicación por rol (temas verde o azul en toda la interfaz) no forma parte del alcance de esta versión.
- Las sesiones creadas a partir de esta implementación tendrán garantizada la presencia de la lista de roles si la cuenta posee perfiles concurrentes.

## Decisiones Pendientes (Out of Scope / Por Definir)

Las siguientes decisiones quedan explícitamente registradas como pendientes sin resolver para futuras iteraciones o definiciones de producto:
1. Comportamiento en pantalla de `/mi-perfil` si el usuario ejecuta un cambio de rol estando ubicado en ella (por ejemplo, si debe recargar datos del nuevo perfil, redirigir al inicio o mostrar vista específica).
2. Determinación de si el selector de rol debe presentarse también durante el flujo de registro o vinculación con Google cuando la cuenta preexistente ya cuenta con el rol alternativo.
3. Definición de la estrategia de transición post cambio de rol: si debe forzar una recarga total del navegador (`window.location.reload()`) o navegar por enrutamiento interno hacia `/` o al dashboard principal.
4. Tratamiento y migración para sesiones preexistentes almacenadas localmente que carecen del atributo de colección de roles (`roles`).

# Feature Specification: Registro de Clientes en Frontend

**Feature Branch**: `feature/registro-de-cuenta-para-cliente`

**Created**: 2026-10-19

**Status**: Draft

**Input**: User description: "Implementar en el frontend el registro de clientes, integrando con la API ya implementada en el backend (spec 01-registro-de-cuenta-para-cliente, rama dev de altoque_backend). Incluye formulario, validaciones, manejo de errores del backend y estados de carga/éxito."

## Clarifications

### Session 2026-10-19

- Q: ¿Bajo qué rutas web deben exponerse el formulario de registro de cliente y la pantalla de verificación de cuenta por enlace? → A: `/registro/cliente` para el formulario y `/verificar-cuenta` para la confirmación de token.
- Q: ¿Debe el frontend autenticar automáticamente al usuario (guardando el token de sesión y redirigiendo al inicio) tras un registro exitoso con Google o una verificación de cuenta por correo? → A: Autenticación automática: almacenar token de sesión e ingresar a la aplicación como usuario autenticado.
- Q: ¿Cómo deben comunicarse al usuario las reglas de validación de la contraseña durante la interacción con el formulario? → A: Indicadores dinámicos en tiempo real bajo el campo que validan cada regla a medida que se escribe.
- Q: ¿Cómo debe presentarse el acceso al registro de cliente en la barra de navegación superior (Header)? → A: Enlace destacado "Crear cuenta" en el Header que navega directamente a `/registro/cliente`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registro con Correo Electrónico y Contraseña (Priority: P1)

Como nuevo cliente de AlToque, quiero registrarme ingresando mi nombre completo, correo electrónico y contraseña, para poder acceder a la plataforma y buscar profesionales para contratar servicios.

**Why this priority**: Es el flujo fundamental de incorporación que permite a los usuarios crear su cuenta de manera autónoma sin requerir proveedores externos.

**Independent Test**: Un usuario puede acceder al formulario de registro, completar nombre, email y contraseña válida, enviar el formulario y visualizar la pantalla de éxito que indica que se envió un correo de verificación.

**Acceptance Scenarios**:

1. **Given** que el usuario hace clic en "Crear cuenta" en el encabezado y accede a `/registro/cliente`, **When** ingresa un nombre completo, un correo electrónico válido y una contraseña que cumple las políticas de seguridad (8-20 caracteres, al menos 1 mayúscula, 1 minúscula y solo caracteres especiales permitidos `/ # $ %`), y hace clic en "Registrarse", **Then** el sistema muestra un indicador de carga, deshabilita el botón de envío y, tras confirmación del servidor, redirige a una pantalla de confirmación informando que se ha enviado un correo de verificación.
2. **Given** que el usuario ingresa datos incompletos o con formato erróneo (por ejemplo, correo sin `@` o contraseña sin mayúscula o con caracteres no permitidos como `*`), **When** intenta enviar el formulario o sale de un campo inválido, **Then** el sistema muestra mensajes de validación claros debajo de cada campo afectado y bloquea el envío al servidor.

---

### User Story 2 - Manejo de Cuentas Existentes y Reenvío de Verificación (Priority: P2)

Como usuario que intenta registrarse con un correo ya existente, quiero recibir un mensaje claro del estado de mi cuenta y tener la opción de reenviar el correo de verificación si mi cuenta previa aún no fue activada, para no quedar bloqueado sin acceso.

**Why this priority**: Evita la frustración del usuario en casos donde ya existía una cuenta no verificada o un conflicto de correo registrado.

**Independent Test**: Puede probarse simulando el registro con un email ya registrado: el usuario recibe un aviso específico y, si la cuenta estaba pendiente de verificación, se muestra un botón para reenviar el enlace.

**Acceptance Scenarios**:

1. **Given** que el usuario completa el formulario con un correo ya registrado y verificado, **When** envía el formulario, **Then** el sistema muestra un mensaje de error destacando que el correo ya está en uso e invitando a iniciar sesión.
2. **Given** que el usuario ingresa un correo ya registrado pero aún pendiente de verificación, **When** el servidor rechaza el registro indicando que la cuenta no está verificada, **Then** la interfaz muestra una advertencia explicativa y un botón de "Reenviar verificación", permitiéndole solicitar un nuevo enlace con un solo clic.

---

### User Story 3 - Registro mediante Proveedor Externo Google (Priority: P2)

Como cliente que prefiere un acceso rápido, quiero registrarme usando mi cuenta de Google con un solo clic, para no tener que recordar contraseñas ni esperar un correo de verificación.

**Why this priority**: Proporciona una experiencia de incorporación inmediata y sin fricción para una gran porción de usuarios.

**Independent Test**: El usuario hace clic en "Registrarse con Google", completa la autorización en el proveedor y es recibido de inmediato en la plataforma con su sesión iniciada y su fotografía de perfil visible.

**Acceptance Scenarios**:

1. **Given** que el usuario está en la pantalla de registro, **When** hace clic en "Registrarse con Google" y aprueba los permisos, **Then** el sistema procesa el registro, lo marca como activo de inmediato sin requerir verificación de correo y lo redirige a la pantalla principal mostrando su avatar de Google.
2. **Given** que el servicio de Google no está configurado o el usuario cancela el diálogo de autorización, **When** el flujo es interrumpido, **Then** la aplicación vuelve a la pantalla de registro mostrando un mensaje explicativo sin perder el estado previo.

---

### User Story 4 - Activación y Confirmación de Cuenta vía Enlace (Priority: P3)

Como cliente que recibió el correo de verificación, quiero abrir el enlace recibido para activar mi cuenta y comenzar a utilizar AlToque.

**Why this priority**: Completa el ciclo de vida de la cuenta creada por correo/contraseña antes de poder utilizar plenamente las funciones de cliente.

**Independent Test**: Se navega a la URL de verificación con un token válido y se observa el mensaje de activación exitosa y la transición hacia el acceso autenticado.

**Acceptance Scenarios**:

1. **Given** que el usuario accede a `/verificar-cuenta?token=<token>` desde el enlace recibido por correo, **When** la aplicación procesa el código de activación con éxito, **Then** almacena el token de sesión devuelto por el servidor, muestra confirmación de activación y permite ingresar directamente como usuario autenticado.
2. **Given** que el enlace expiró (más de 24 horas) o ya fue utilizado en `/verificar-cuenta`, **When** el usuario accede al enlace, **Then** se muestra un mensaje informativo indicando que el enlace ya no es válido y ofreciendo la opción de solicitar uno nuevo.

---

### Edge Cases

- **Pérdida de conectividad durante el envío**: Si la conexión de red falla mientras el formulario se está enviando, el sistema debe reestablecer los controles de formulario y mostrar un mensaje de error amistoso indicando que no se pudo conectar con el servidor.
- **Espacios accidentales en campos de texto**: Si el usuario introduce espacios en blanco al inicio o al final del correo electrónico, el sistema los descarta automáticamente antes de la validación y del envío.
- **Doble clic o reenvíos accidentales**: Mientras una solicitud de registro o reenvío está en curso, los botones de acción deben permanecer deshabilitados para evitar solicitudes duplicadas.
- **Límite de solicitudes de reenvío alcanzado**: Si el usuario solicita el reenvío de correo repetidas veces consecutivas, el sistema informa que debe aguardar unos minutos antes de intentar de nuevo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El formulario de registro de cliente DEBE estar disponible en la ruta `/registro/cliente` y solicitar obligatoriamente: Nombre Completo, Correo Electrónico y Contraseña.
- **FR-002**: El sistema DEBE validar en el cliente que el Nombre Completo no esté vacío y contenga al menos 2 caracteres.
- **FR-003**: El sistema DEBE validar en el cliente que el Correo Electrónico tenga una estructura de email válida (formato estándar con usuario y dominio).
- **FR-004**: El sistema DEBE validar en el cliente que la Contraseña tenga entre 8 y 20 caracteres, incluya al menos una letra mayúscula, al menos una letra minúscula, y admita únicamente los caracteres especiales `/ # $ %` además de letras y números.
- **FR-005**: El sistema DEBE mostrar indicadores visuales dinámicos e interactivos en tiempo real bajo el campo de contraseña, reflejando el cumplimiento de cada regla (rango 8-20 caracteres, mayúscula, minúscula y símbolos permitidos `/ # $ %`) a medida que el usuario escribe, además de mostrar mensajes de validación contextuales por campo cuando los datos no sean válidos.
- **FR-006**: El sistema DEBE deshabilitar el botón de envío y mostrar un indicador visual de carga durante el procesamiento de la solicitud de registro.
- **FR-007**: El sistema DEBE presentar una vista de éxito clara una vez registrado el usuario por correo/contraseña, indicando que debe revisar su bandeja de entrada para verificar su dirección.
- **FR-008**: Ante un error de cuenta existente devuelto por el servidor, el sistema DEBE informar al usuario de manera precisa; si la cuenta existente no está verificada, DEBE ofrecer un botón visible para "Reenviar verificación".
- **FR-009**: Ante errores de validación devueltos por el servidor (HTTP 400), el sistema DEBE mapear y asociar cada mensaje de error al campo correspondiente del formulario.
- **FR-010**: El sistema DEBE ofrecer la opción de registro alternativo con Google OAuth en la interfaz de registro de cliente.
- **FR-011**: Tras un registro exitoso con Google, el sistema DEBE almacenar el token de sesión devuelto y dejar al usuario autenticado automáticamente en la plataforma, visualizando su nombre y foto de perfil en la interfaz.
- **FR-012**: El sistema DEBE proveer la pantalla `/verificar-cuenta` para procesar la activación de cuenta cuando el usuario ingrese a través del enlace de correo (recibiendo el token por parámetro de consulta `?token=`); tras una activación exitosa con token de acceso devuelto, el sistema DEBE almacenar la sesión y autenticar al usuario automáticamente, gestionando además tokens expirados o ya utilizados.
- **FR-013**: El componente de navegación superior (Header) DEBE incluir un enlace o botón visible "Crear cuenta" que dirija al usuario a la ruta `/registro/cliente`.

### Key Entities *(include if feature involves data)*

- **Cliente**: Representa al usuario final registrado en el rol de cliente, con sus atributos de identificación (nombre completo, correo electrónico, estado de verificación y foto de perfil opcional).
- **SolicitudDeRegistro**: Datos requeridos para solicitar la apertura de cuenta (nombre completo, correo electrónico y contraseña en claro para transmisión segura vía HTTPS).
- **ResultadoDeRegistro**: Respuesta obtenida tras enviar la solicitud (identificador asignado, estado activo o pendiente de verificación, mensaje del sistema).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los usuarios pueden completar y enviar el formulario de registro en menos de 1 minuto en condiciones normales de uso.
- **SC-002**: El 100% de las contraseñas que no cumplan la política de seguridad o contengan caracteres especiales prohibidos son detectadas y advertidas en el cliente antes de emitir cualquier petición al servidor.
- **SC-003**: En caso de error de red o rechazo del servidor, el usuario recibe un mensaje de retroalimentación comprensible en pantalla en menos de 1 segundo tras la respuesta.
- **SC-004**: Al registrarse con Google, el usuario obtiene acceso a la plataforma en menos de 3 pasos (clic en botón, autorización en Google y bienvenida en pantalla).
- **SC-005**: El 95% de los usuarios que intentan registrarse con un correo pendiente de verificación logran solicitar el reenvío del correo con un solo clic desde la pantalla de notificación de error.

## Assumptions

- El backend de AlToque se encuentra disponible en la rama `dev` exponiendo los endpoints correspondientes a la especificación `01-registro-de-cuenta-para-cliente` bajo la ruta base de API configurada en el entorno.
- Para el flujo de Google OAuth, las credenciales públicas de cliente (`VITE_GOOGLE_CLIENT_ID`) estarán configuradas en las variables de entorno de la aplicación frontend; en ausencia de dicha configuración, la opción de Google muestra un aviso explicativo o se desactiva elegantemente sin romper el resto de la interfaz.
- La verificación de correo es requerida exclusivamente para el registro con usuario y contraseña; las cuentas creadas mediante Google se consideran verificadas por el proveedor de identidad.
- La aplicación cuenta con un sistema de rutas para dirigir al usuario entre el registro, la confirmación de envío y la página de verificación de enlace.

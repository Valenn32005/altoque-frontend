# Feature Specification: Inicio de Sesión de Usuario

**Feature Branch**: `004-login-de-cuenta`

**Created**: 2026-10-19

**Status**: Ready for Planning

**Input**: User description: "Como Usuario quiero iniciar sesión en la plataforma \"ALToque\" utilizando mi email y contraseña para poder acceder a mi cuenta."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Inicio de sesión exitoso con email y contraseña (Priority: P1)

Como usuario registrado y verificado de AlToque, quiero ingresar mi correo electrónico y contraseña en el formulario de inicio de sesión para acceder a mi cuenta, establecer mi sesión activa y ser redirigido a la pantalla principal (Home).

**Why this priority**: Es el flujo fundamental y crítico de acceso a la plataforma. Sin este flujo, los usuarios registrados no pueden acceder a sus cuentas ni utilizar las funcionalidades protegidas de AlToque.

**Independent Test**: En un navegador web, acceder a la pantalla de inicio de sesión, ingresar un correo electrónico registrado con cuenta activa y su contraseña válida, y presionar el botón de acceso. Verificar que el sistema autentica al usuario, establece la sesión activa, lo redirige a la pantalla principal (Home) mostrando su nombre y estado autenticado, y mantiene dicha sesión activa al navegar o recargar la página.

**Acceptance Scenarios**:

1. **Given** un usuario registrado con cuenta activa y verificada ("usuario@ejemplo.com"), **When** introduce su correo y su contraseña correcta y solicita ingresar, **Then** el sistema valida sus credenciales, establece una sesión activa en el navegador, lo redirige a la pantalla principal (Home) y muestra su información de usuario (nombre y avatar/foto si existe).
2. **Given** un usuario que ingresa su correo electrónico con mayúsculas mezcladas o espacios al inicio o final (ejemplo: "  Usuario@Ejemplo.com  "), **When** ingresa su contraseña válida y confirma el inicio de sesión, **Then** el sistema normaliza la dirección de correo eliminando espacios y convirtiéndolo a minúsculas, completando el acceso exitosamente hacia la pantalla principal.
3. **Given** un usuario con sesión activa en la plataforma, **When** navega a través de las distintas pantallas públicas o recarga la página, **Then** su sesión activa se preserva sin requerir reingresar sus credenciales.

---

### User Story 2 - Validación previa de formulario y rechazo seguro de credenciales (Priority: P1)

Como usuario de la plataforma, quiero recibir retroalimentación visual inmediata si los campos obligatorios están incompletos o mal formados, y un mensaje claro y seguro ante credenciales incorrectas, para saber qué corregir y tener la certeza de que mi cuenta está protegida contra ataques de enumeración.

**Why this priority**: Previene el envío innecesario de solicitudes erróneas al servidor, mejora la experiencia de usuario con feedback en tiempo real y resguarda la privacidad impidiendo la enumeración de usuarios registrados.

**Independent Test**: Interactuar con el formulario ingresando un formato de correo inválido o dejando campos vacíos para comprobar que la interfaz muestra mensajes de error inmediatos e impide el envío. Luego, ingresar una combinación de correo inexistente o contraseña incorrecta y constatar que se muestra el mensaje genérico de error de credenciales.

**Acceptance Scenarios**:

1. **Given** un usuario en el formulario de inicio de sesión, **When** intenta enviar el formulario dejando el correo o la contraseña en blanco, **Then** el sistema resalta los campos requeridos y muestra un mensaje indicando que ambos campos son obligatorios, sin despachar la solicitud de autenticación.
2. **Given** un usuario ingresando texto en el campo de correo, **When** el texto introducido no cumple la estructura de un correo electrónico válido, **Then** el sistema muestra un mensaje de advertencia indicando que el formato del correo no es válido.
3. **Given** un correo no registrado en la plataforma o una contraseña errónea para un usuario existente, **When** el usuario envía el formulario, **Then** el sistema deniega el acceso y muestra un mensaje genérico uniforme: "Correo electrónico o contraseña incorrectos", sin desglosar si el fallo corresponde al correo o a la contraseña.
4. **Given** un usuario que presiona el botón de inicio de sesión con credenciales válidas, **When** la autenticación está siendo procesada, **Then** el botón de envío muestra un indicador de carga visual y se desactiva temporalmente para prevenir múltiples envíos concurrentes.

---

### User Story 3 - Notificación y asistencia para cuentas no verificadas (Priority: P2)

Como usuario que se registró pero aún no confirmó su cuenta mediante correo electrónico, quiero que la interfaz me notifique claramente que mi cuenta requiere activación previa y me ofrezca la opción de solicitar el reenvío del correo de activación para poder completar el proceso y acceder a la plataforma.

**Why this priority**: Garantiza la coherencia con el flujo de registro que exige activación previa y evita que el usuario quede en un callejón sin salida sin saber cómo habilitar su cuenta.

**Independent Test**: Ingresar las credenciales válidas de un usuario registrado en estado pendiente de verificación. Constatar que el acceso es bloqueado, se muestra la notificación explicativa y se ofrece la acción para solicitar el reenvío del correo de activación.

**Acceptance Scenarios**:

1. **Given** un usuario con credenciales correctas cuya cuenta se encuentra pendiente de verificación por correo, **When** intenta iniciar sesión, **Then** el sistema no inicia sesión, muestra un mensaje informativo indicando que la cuenta requiere activación previa y presenta una acción para reenviar el enlace de verificación a su correo.
2. **Given** la notificación de cuenta no verificada en pantalla, **When** el usuario presiona la acción para reenviar el correo de activación, **Then** el sistema despacha la solicitud de reenvío y muestra un mensaje de confirmación notificando que se ha enviado un nuevo enlace a su bandeja de entrada.

---

### User Story 4 - Manejo de bloqueo por intentos fallidos y contingencia de servicio (Priority: P3)

Como usuario, quiero recibir avisos claros y comprensibles si el sistema restringe temporalmente el acceso por exceso de intentos fallidos o si ocurre una interrupción temporal de comunicación con el servicio, para saber cómo proceder sin perder mi contexto.

**Why this priority**: Brinda una experiencia de usuario robusta ante fallos de red o políticas de protección contra ataques de fuerza bruta.

**Independent Test**: Provocar una respuesta de limitación de tasa (bloqueo temporal) y simular una interrupción de red; validar que la interfaz despliega los avisos correspondientes de forma comprensible sin romperse ni recargar la pantalla abruptamente.

**Acceptance Scenarios**:

1. **Given** un usuario que supera el número máximo de intentos fallidos permitidos por la plataforma, **When** realiza un intento subsiguiente, **Then** el sistema muestra una advertencia informando que ha superado los intentos permitidos y debe aguardar unos momentos antes de reintentar.
2. **Given** una interrupción de red o indisponibilidad del servicio de autenticación, **When** el usuario intenta iniciar sesión, **Then** la interfaz muestra un aviso comprensible informando que no fue posible establecer comunicación con el servidor y sugiere verificar su conexión o reintentar más tarde.

---

### User Story 5 - Inicio de sesión complementario con Google (Priority: P2)

Como usuario de AlToque, quiero contar con la opción de autenticarme mediante un botón de inicio de sesión con Google, para acceder a mi cuenta rápidamente sin tener que escribir manualmente mi correo y contraseña.

**Why this priority**: Agiliza el acceso reduciendo la fricción para los usuarios que prefieren no gestionar contraseñas y alinea la interfaz de usuario con las capacidades de autenticación federada de la plataforma.

**Independent Test**: Presionar el botón de acceso con Google, completar la autorización en el proveedor y verificar que el usuario obtiene su sesión activa en AlToque y es redirigido a la pantalla principal (Home) con sus datos de perfil y foto cargados.

**Acceptance Scenarios**:

1. **Given** un usuario en la pantalla de inicio de sesión, **When** presiona el botón de acceso con Google y autoriza satisfactoriamente con su cuenta, **Then** el sistema valida la identidad con el proveedor, establece la sesión activa y redirige al usuario a la pantalla principal (Home) con sus datos de perfil actualizados.
2. **Given** un usuario que inicia el flujo con Google y cancela la ventana de autorización o experimenta un fallo en el proveedor externo, **When** regresa a la plataforma, **Then** el sistema lo mantiene en la pantalla de inicio de sesión mostrando un mensaje informativo amigable sobre la cancelación, sin dejar sesiones incompletas.

---

### Edge Cases

- **Entradas con espacios en blanco o formatos mixtos**: Si el usuario introduce espacios accidentales antes o después de su correo o escribe con mayúsculas (ejemplo: ` Usuario@Dominio.Com `), el sistema debe limpiar y normalizar el correo antes de procesarlo.
- **Contraseñas con caracteres especiales admitidos**: El sistema debe aceptar sin truncar ni modificar contraseñas que contengan espacios o caracteres especiales permitidos por las políticas de seguridad de la plataforma (`/ # $ %`).
- **Pérdida de conectividad durante el envío de credenciales**: Si la conexión de red se interrumpe exactamente durante el envío, la interfaz debe restaurar el estado interactivo del botón, cesar el indicador de carga y mostrar un mensaje claro de fallo de comunicación.
- **Acceso a la pantalla de inicio de sesión teniendo ya una sesión activa**: Si un usuario que ya cuenta con una sesión activa intenta navegar directamente a la URL de inicio de sesión, el sistema debe redirigirlo automáticamente a la pantalla principal (Home).
- **Intento de inicio de sesión con correo de cuenta registrada únicamente mediante Google**: Si un usuario cuya cuenta fue creada mediante Google intenta iniciar sesión con el formulario de correo y contraseña (sin haber configurado una clave local), el sistema debe responder con el mismo mensaje genérico de credenciales incorrectas, resguardando la privacidad de la cuenta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La interfaz DEBE presentar un formulario de inicio de sesión con campos específicos para ingresar correo electrónico y contraseña, junto con un botón de acción para confirmar el acceso.
- **FR-002**: La interfaz DEBE validar en el cliente que tanto el correo electrónico como la contraseña sean obligatorios antes de permitir el envío del formulario.
- **FR-003**: La interfaz DEBE validar en el cliente la sintaxis básica de la dirección de correo electrónico, alertando visualmente al usuario si el formato es inválido antes del envío.
- **FR-004**: El sistema DEBE normalizar el correo electrónico ingresado eliminando espacios iniciales/finales y convirtiéndolo a minúsculas antes de procesar la solicitud de autenticación.
- **FR-005**: Mientras una solicitud de inicio de sesión se encuentra en curso, la interfaz DEBE mostrar un estado de carga visible y desactivar el botón de envío para impedir envíos múltiples o duplicados.
- **FR-006**: Si las credenciales son válidas y la cuenta está verificada, el sistema DEBE registrar la sesión activa del usuario y redirigir automáticamente a la pantalla principal (Home).
- **FR-007**: El sistema DEBE mostrar de forma persistente la identidad del usuario autenticado (nombre y foto/avatar si están disponibles) en las áreas pertinentes de la aplicación tras el ingreso.
- **FR-008**: Si el correo no existe o la contraseña no coincide, el sistema DEBE mostrar un mensaje de error genérico ("Correo electrónico o contraseña incorrectos") sin revelar detalles internos sobre cuál de los dos datos fue incorrecto.
- **FR-009**: Si la cuenta del usuario se encuentra en estado pendiente de verificación, el sistema DEBE informar claramente dicho estado e impedir el acceso a la plataforma.
- **FR-010**: En caso de cuenta no verificada, la interfaz DEBE ofrecer un mecanismo interactivo para solicitar el reenvío del correo de activación.
- **FR-011**: Si el sistema responde con una restricción temporal por exceso de intentos fallidos (protección contra fuerza bruta), la interfaz DEBE mostrar un mensaje descriptivo indicando al usuario que debe aguardar antes de intentar nuevamente.
- **FR-012**: La interfaz DEBE ofrecer una opción visible para iniciar sesión mediante el proveedor federado Google.
- **FR-013**: Si la autenticación federada con Google es cancelada por el usuario o falla, la interfaz DEBE mantener al usuario en la pantalla de inicio de sesión con un mensaje explicativo no bloqueante.
- **FR-014**: Si un usuario autenticado intenta acceder a la pantalla de inicio de sesión, el sistema DEBE redirigirlo directamente a la pantalla principal (Home).
- **FR-015**: Si ocurre un fallo de conectividad de red o indisponibilidad del servicio de autenticación, la interfaz DEBE exhibir un mensaje amigable orientando al usuario a verificar su conexión o reintentar más tarde.

### Key Entities *(include if feature involves data)*

- **Usuario**: Representa la identidad del titular de la cuenta en AlToque. Posee atributos esenciales como identificador único, nombre completo, correo electrónico, estado de activación/verificación y foto de perfil opcional.
- **Credenciales de Acceso**: Conjunto de datos provistos por el usuario (combinación de correo electrónico y contraseña, o credencial emitida por Google) con el propósito de demostrar su identidad ante la plataforma.
- **Sesión de Usuario**: Estado de autenticación activo concedido al usuario tras una validación exitosa de credenciales, que autoriza la navegación y el consumo de funciones protegidas de la aplicación durante su período de vigencia.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los usuarios con credenciales válidas completan el inicio de sesión y visualizan la pantalla principal (Home) en menos de 2 segundos en condiciones normales de red.
- **SC-002**: El 100% de los intentos de inicio de sesión con campos vacíos o correos con formato inválido reciben retroalimentación visual en el cliente en menos de 100 milisegundos sin realizar peticiones de red innecesarias.
- **SC-003**: El 100% de los intentos fallidos por credenciales erróneas o cuentas inexistentes reciben el mensaje genérico unificado de seguridad sin filtrar la existencia previa del correo.
- **SC-004**: El 100% de los usuarios con cuentas no verificadas reciben la notificación oportuna de su condición junto con la opción funcional para solicitar el reenvío del enlace de activación.
- **SC-005**: Al menos el 95% de los usuarios legítimos completan exitosamente su ingreso a la plataforma en su primer intento.
- **SC-006**: Ningún detalle técnico de bajo nivel (nombres de bases de datos, trazas de excepción, códigos de estado HTTP) es expuesto al usuario final en los mensajes de error.

## Assumptions

- La plataforma cuenta con un servicio de backend operativo que procesa las solicitudes de autenticación y entrega las credenciales de sesión activa correspondientes.
- La pantalla principal (Home) o ruta de destino existe o está contemplada en la arquitectura de navegación de la aplicación para recibir al usuario tras el ingreso.
- La funcionalidad para recuperar o reestablecer contraseñas olvidadas ("¿Olvidaste tu contraseña?") y el formulario de registro de nuevos usuarios son tratados en especificaciones independientes y cuentan con sus respectivos enlaces o accesos desde la pantalla de login.
- Las credenciales de sesión activa otorgadas poseen una vigencia temporal determinada conforme a las políticas de seguridad de la plataforma.
- Los usuarios utilizan navegadores web modernos con soporte para almacenamiento estándar de sesión y ejecución de scripts.

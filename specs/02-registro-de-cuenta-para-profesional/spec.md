# Feature Specification: Registro de Profesionales en Frontend

**Feature Branch**: `feature/registro-de-cuenta-para-profesional`

**Created**: 2026-10-20

**Status**: Draft — **contrato sincronizado 2026-10-20** con `altoque_backend` (`01-registro-de-cuenta-para-cliente` v1.1.0 y `02-registro-de-cuenta-para-profesional` v1.1.0). Sin dependencias de backend pendientes ni fases bloqueadas.

**Input**: User description: "Implementar en el frontend el registro de profesionales, integrando con la API ya implementada en el backend (spec 02-registro-de-cuenta-para-profesional, rama dev de altoque_backend). Incluye formulario, validaciones, manejo de errores del backend y estados de carga/éxito. Las pantallas siguen el diseño base del proyecto (docs/ui-reference/base.html). Reutilizá la infraestructura de registro de cliente (authService, tipos y componentes de auth) sin romperla."

## Clarifications

### Session 2026-10-20

- **Q**: ¿Cómo se resuelve la URL del enlace de verificación? **A**: Se configura `APP_VERIFICATION_BASE_URL` del backend en `http://localhost:4173/verificar-cuenta`; no se agrega un alias `/verify` en el frontend.
- **Q**: ¿Cómo se comporta la interfaz tras un `409` por correo ya registrado? **A**: Se muestra el mensaje de correo ya registrado como error principal y el reenvío de verificación como opción secundaria. Si el reenvío devuelve `ACCOUNT_ALREADY_VERIFIED`, se informa que la cuenta ya está activa. En cliente el 409 incluye `resend_verification`; en profesional llega con `fields: []`.
- **Q**: ¿Cómo se redacta el texto de la pantalla `/verificar-cuenta`? **A**: Se neutraliza para ambos roles, sin mencionar el rol.

### Session 2026-10-20 — Contrato sincronizado (DNI, Google y errores reales)

- **Q**: ¿El backend soporta DNI y Google en cliente y profesional? **A**: Sí. Ambos contratos están en v1.1.0. `dni` es obligatorio, `string`, `^[0-9]{7,8}$`, único globalmente, en el alta con email y con Google de los dos roles.
- **Q**: ¿Cómo se valida el DNI? **A**: El frontend limpia lo que escribe o pega la persona antes de enviar: elimina puntos, espacios, guiones y cualquier carácter que no sea dígito. Luego exige exactamente 7 u 8 dígitos ASCII. No convierte el valor a número para no perder ceros a la izquierda.
- **Q**: ¿Qué códigos devuelve el backend para el DNI? **A**: Ausente o vacío → `400 VALIDATION_ERROR` con `field: dni`; formato inválido → `400 INVALID_DNI` con `field: dni`; ya registrado → `409 DNI_ALREADY_REGISTERED` con `field: dni`.
- **Q**: ¿La contraseña es obligatoria con Google? **A**: Sí, con la misma política que el alta con email (8–20, mayúscula, minúscula y un carácter de `/ # $ %`). Se exige también en cliente.
- **Q**: ¿El botón de Google crea la cuenta? **A**: No. Solo obtiene el `id_token` y autocompleta nombre y email. La cuenta se crea al confirmar el formulario completo con `id_token` + `dni` + `password` (+ `trades` y `declaration_accepted` en profesional).
- **Q**: ¿Qué devuelve el alta con Google? **A**: `201` con `user_id`, `full_name`, `email`, `profile_photo_url` opcional/nullable y `access_token`; en profesional agrega `professional_id`, `message` y `verification_required: false`. La cuenta nace verificada y activa, sin correo de verificación, y la sesión se inicia de inmediato.
- **Q**: ¿El nombre y el email de Google se pueden editar? **A**: No. El request de Google no acepta `full_name`, `email` ni `profile_photo_url`: el backend deriva la identidad del `id_token` verificado. Ambos campos se muestran de solo lectura para que la declaración jurada coincida con el nombre que registrará el servidor.
- **Q**: ¿Qué pasa si el `id_token` vence? **A**: El backend responde `403 GOOGLE_INVALID_TOKEN`, el mismo código que para token inválido, de otra audiencia o sin email verificado. El frontend conserva todos los datos, muestra un mensaje para volver a tocar “Registrarme con Google” y exige un token nuevo antes de reintentar el alta.
- **Q**: ¿Qué pasa si Google no está configurado en el backend? **A**: `503 GOOGLE_NOT_CONFIGURED`. Se informa y se ofrece continuar con email, sin perder los datos.
- **Q**: ¿Las cuentas creadas con Google requieren verificación por correo? **A**: No. Nacen verificadas y activas. La historia de verificación por correo aplica solo a las cuentas creadas con email.
- **Q**: ¿Se modifican los artefactos del registro de cliente? **A**: No se toca `specs/01-registro-de-cuenta-para-cliente`. Los cambios reales de cliente (DNI y nuevo flujo de Google) se documentan e implementan desde `client-deltas.md` dentro de esta feature.
- **Q**: ¿Se copia literalmente el botón "Crear cuenta" del paso 1 del mockup? **A**: Se usa el mockup como referencia de campos y elementos. El paso 1 conserva "Continuar" para no sugerir que la cuenta se crea antes de aceptar la declaración; "Crear cuenta" queda como acción final del paso 2, conforme a FR-010.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registro de Profesional en dos pasos con declaración jurada (Priority: P1)

Un visitante que ofrece un oficio crea su cuenta de Profesional en dos pasos. Puede registrarse con email o con Google. Con Google, tocar el botón solo devuelve el `id_token` y autocompleta nombre y email: no se crea la cuenta ni se guarda sesión. Después, **con cualquiera de los dos métodos, completa siempre el formulario entero, sin campos opcionales**: nombre completo, email, contraseña (con checklist y “Mostrar contraseña”), DNI y oficios (1 a 8). Luego revisa la declaración jurada generada con el nombre de la cuenta y los oficios elegidos, marca el checkbox de aceptación y confirma. Recién en ese momento se crea la cuenta. En el registro con email queda pendiente de verificación por correo; con Google, la cuenta nace verificada, activa y con sesión iniciada. No existe una pantalla de “completar perfil”.

**Why this priority**: Es el único punto de entrada para que existan cuentas de Profesional y declaraciones juradas aceptadas. Sin este flujo ninguna funcionalidad posterior de recepción de solicitudes puede habilitarse.

**Independent Test**: Completar el paso 1 “Datos de cuenta” con datos válidos, DNI y un oficio, avanzar al paso 2, verificar que la declaración menciona el nombre y los oficios seleccionados, aceptarla y confirmar. En el registro con email debe mostrarse la pantalla de confirmación de cuenta pendiente de verificación y no debe existir ninguna cuenta antes de confirmar el paso 2. Repetir con Google y comprobar que el botón no crea cuenta ni sesión, que el formulario completo sigue siendo obligatorio, que el 201 devuelve `access_token` y que la cuenta queda activa.

**Acceptance Scenarios**:

1. **Given** un visitante accede a `/registro/profesional` y el catálogo de oficios está disponible, **When** completa nombre, correo, contraseña, DNI y al menos un oficio desde el menú desplegable y presiona "Continuar", **Then** avanza al paso "Un paso más" conservando todos los datos y sin que se haya creado ninguna cuenta.
2. **Given** el visitante está en "Un paso más" con uno o más oficios seleccionados y se registra con email, **When** el sistema muestra la declaración jurada generada con su nombre completo y los nombres de los oficios elegidos, el visitante marca el checkbox de aceptación y presiona "Crear cuenta", **Then** se envía una única solicitud de registro, el botón se deshabilita con un indicador de carga y, tras el `201`, se muestra la pantalla de éxito indicando que la cuenta está pendiente de verificación.
3. **Given** el visitante selecciona dos o más oficios, **When** avanza al paso 2, **Then** la declaración jurada menciona todos los oficios seleccionados y una única aceptación aplica a la totalidad de la selección.
4. **Given** el visitante no selecciona ningún oficio en el paso 1, **When** presiona "Continuar", **Then** el sistema muestra un mensaje indicando que debe elegir al menos un oficio y no avanza al paso 2.
5. **Given** el visitante está en el paso 2 y no marca el checkbox de aceptación, **When** intenta confirmar el registro, **Then** el sistema bloquea el envío, indica que debe aceptar la declaración jurada y no crea ninguna cuenta ni dato parcial.
6. **Given** el visitante está en el paso 2, **When** presiona "Volver", **Then** regresa al paso 1 con los datos de cuenta, el DNI y los oficios previamente seleccionados conservados para poder corregirlos.
7. **Given** el visitante escribe o pega `12.345.678`, `12 345 678` o `12-345-678` en el DNI, **When** el campo procesa el valor, **Then** se muestra y se envía `12345678`; el DNI se considera válido.
8. **Given** el visitante ingresa un DNI con letras o una cantidad de dígitos distinta de 7 u 8 (por ejemplo, 6 o 9), **When** abandona el campo o intenta continuar, **Then** ve un mensaje específico bajo el campo y no avanza al paso 2.
9. **Given** el visitante presiona "Registrarme con Google" y completa el consentimiento, **When** Google devuelve un `id_token`, **Then** el formulario se autocompleta con nombre y email, ambos quedan de solo lectura y **no se crea la cuenta ni se guarda sesión**.
10. **Given** el formulario fue autocompletado con Google, **When** el visitante intenta enviar sin contraseña o sin DNI, **Then** el sistema bloquea el envío con errores específicos: la contraseña y el DNI son obligatorios.
11. **Given** el formulario fue autocompletado con Google y el visitante completa contraseña, DNI, oficios y acepta la declaración, **When** presiona "Crear cuenta", **Then** se envía una única solicitud con `id_token`, `dni`, `password`, `trades` y `declaration_accepted`, sin nombre, email ni foto como campos de confianza, el backend responde `201`, se guarda el `access_token` y se muestra la cuenta activa.
12. **Given** el `id_token` de Google venció mientras la persona completaba el formulario, **When** el backend responde `403 GOOGLE_INVALID_TOKEN`, **Then** se conservan contraseña, DNI, oficios y aceptación, se muestra un mensaje que pide volver a tocar “Registrarme con Google”, no se crea cuenta ni sesión y, tras renovar el token, se puede reintentar sin volver a completar todo.
13. **Given** Google devuelve una foto de perfil junto con el `id_token`, **When** el formulario se autocompleta, **Then** la foto no se muestra en la interfaz; si viaja, lo hace dentro del `id_token` enviado al confirmar, nunca como campo independiente.
14. **Given** el alta se completó, **When** el sistema muestra el resultado, **Then** no existe ninguna pantalla de “completar perfil” ni una segunda captura de datos.

---

### User Story 2 - Validaciones y manejo de errores del servidor (Priority: P2)

El visitante recibe retroalimentación inmediata y comprensible cuando sus datos no son válidos, y mensajes claros y accionables cuando el servidor rechaza el registro por correo duplicado, DNI duplicado, errores de validación, declaración inválida, token de Google inválido o vencido, Google no configurado o fallas de conexión.

**Why this priority**: Evita registros inválidos, cuentas y DNI duplicados y frustración ante errores; es indispensable para que el flujo de registro sea confiable en producción.

**Independent Test**: Provocar cada categoría de error (campos inválidos en cliente —incluidos contraseña y DNI—, error de validación del servidor, correo ya registrado, DNI ya registrado, declaración no aceptada, token de Google vencido y falla de red) y comprobar que el mensaje aparece en el campo o paso correspondiente, que los datos no se pierden y que es posible reintentar.

**Acceptance Scenarios**:

1. **Given** el visitante ingresa un correo con formato inválido, una contraseña que no cumple la política, un nombre vacío o un DNI con formato inválido, **When** intenta continuar o abandona el campo, **Then** ve un mensaje específico bajo el campo afectado y el envío queda bloqueado antes de cualquier petición al servidor.
2. **Given** el servidor responde con errores de validación asociados a campos (`400 VALIDATION_ERROR`), **When** el frontend los recibe, **Then** asocia cada mensaje al campo correspondiente (nombre, correo, contraseña, DNI, selector de oficios, checkbox de declaración o credencial de Google) y mantiene visible el resto de los datos ingresados.
3. **Given** el visitante se registra con email y el correo ingresado ya está asociado a una cuenta de AlToque, **When** el servidor responde `409 EMAIL_ALREADY_REGISTERED`, **Then** el sistema muestra el mensaje de correo ya registrado como error principal, señala el correo para permitir corregirlo y ofrece el reenvío de verificación como opción secundaria, sin crear una cuenta nueva; si el reenvío devuelve `409 ACCOUNT_ALREADY_VERIFIED`, informa que la cuenta ya está activa.
4. **Given** el servidor rechaza la declaración jurada con `400 INVALID_DECLARATION` por no estar aceptada o por un oficio inválido, **When** el frontend recibe el error, **Then** muestra el mensaje en el checkbox de aceptación o en el selector de oficios según `field` (`declaration_accepted`, `trades` o `trades[i]`) y permite corregir y reintentar.
5. **Given** el servidor rechaza el DNI por formato inválido (`400 INVALID_DNI`) o por estar ya registrado (`409 DNI_ALREADY_REGISTERED`), **When** el frontend recibe el error, **Then** lo asocia al campo DNI con un mensaje específico, conserva el resto del formulario y no crea una cuenta nueva.
6. **Given** el servidor rechaza el `id_token` de Google con `403 GOOGLE_INVALID_TOKEN` por inválido o vencido, **When** el frontend recibe el error, **Then** muestra el mensaje para volver a tocar el botón de Google, conserva todos los datos, no crea cuenta ni guarda sesión y permite reintentar con un token nuevo.
7. **Given** el backend responde `503 GOOGLE_NOT_CONFIGURED`, **When** el frontend recibe el error, **Then** informa que Google no está disponible y permite continuar con email sin perder los datos.
8. **Given** se produce una falla de red o un error interno del servidor durante el envío, **When** el frontend recibe el error, **Then** restablece los controles, conserva los datos ingresados y muestra un mensaje amigable que invita a reintentar.
9. **Given** una solicitud de registro está en curso, **When** el visitante intenta presionar nuevamente el botón de confirmación, **Then** el sistema no emite una segunda solicitud.

---

### User Story 3 - Confirmación y verificación de la cuenta por correo (Priority: P2)

El Profesional recién registrado con email ve una confirmación clara de que su cuenta quedó pendiente de verificación y de que debe revisar su correo. Desde el enlace recibido activa su cuenta y su sesión se inicia automáticamente. Si el enlace expiró o ya fue utilizado, puede solicitar uno nuevo.

> Esta historia aplica a las cuentas creadas con **email**. Las cuentas creadas con Google nacen verificadas y activas, no reciben correo de verificación y no pasan por esta pantalla.

**Why this priority**: La cuenta creada con email no queda operativa hasta verificar el correo; una confirmación y una recuperación claras son necesarias para completar el alta sin intervención manual.

**Independent Test**: Registrarse correctamente con email, comprobar la pantalla de confirmación, abrir el enlace de verificación dentro de las 24 horas y verificar que la cuenta se activa y la sesión se inicia. Repetir con un enlace expirado o ya utilizado y comprobar el mensaje y la opción de reenvío. Registrarse con Google y comprobar que no aparece esta pantalla ni se envía correo.

**Acceptance Scenarios**:

1. **Given** un registro con email confirmado por el servidor, **When** se muestra la pantalla de éxito, **Then** se informa el correo al que se envió el enlace, que la cuenta está pendiente de verificación y que debe revisarse la bandeja de entrada, con una acción visible para reenviar la verificación.
2. **Given** el Profesional solicita reenviar la verificación, **When** el servidor confirma el envío, **Then** ve un mensaje de éxito y el botón queda temporalmente inhabilitado para evitar reenvíos repetidos; si alcanzó el límite de reenvíos (`429 TOO_MANY_RESENDS`), ve un mensaje indicando que debe esperar; si el reenvío devuelve `409 ACCOUNT_ALREADY_VERIFIED`, se le informa que la cuenta ya está activa y no requiere un nuevo enlace.
3. **Given** el Profesional abre el enlace de verificación recibido, **When** la aplicación procesa un token válido, **Then** la cuenta pasa a estado activo, se almacena la sesión y se muestra una confirmación con acceso a la aplicación.
4. **Given** el enlace expiró o ya fue utilizado, **When** el Profesional lo abre, **Then** se muestra un mensaje explicando que el enlace ya no es válido (`410 TOKEN_EXPIRED`), la cuenta permanece inactiva y se ofrece solicitar un nuevo enlace.
5. **Given** la cuenta ya fue verificada, **When** se intenta reutilizar el enlace, **Then** el sistema informa que el enlace ya no es válido porque fue utilizado o expiró, sin modificar el estado de la cuenta.
6. **Given** el alta se realizó con Google, **When** el sistema muestra el resultado, **Then** informa que la cuenta ya está activa, guarda el `access_token` y no ofrece reenviar verificación ni muestra la pantalla de correo pendiente.

---

### User Story 4 - Acceso visible al registro de Profesional (Priority: P3)

Un visitante que ofrece un oficio descubre cómo crear su cuenta profesional desde la navegación principal, sin confundirse con el registro de clientes.

**Why this priority**: Sin un punto de acceso claro el flujo existe pero no se descubre; el registro de clientes ya cuenta con su propio acceso y debe mantenerse intacto.

**Independent Test**: Desde la navegación principal, identificar y acceder al registro de profesionales; comprobar que el acceso al registro de clientes sigue funcionando con el mismo comportamiento anterior.

**Acceptance Scenarios**:

1. **Given** un visitante está en cualquier pantalla con la navegación principal, **When** busca registrarse como Profesional, **Then** encuentra una acción visible y diferenciada que lo lleva a `/registro/profesional`.
2. **Given** el visitante desea registrarse como cliente, **When** usa el acceso existente de "Crear cuenta", **Then** llega al registro de clientes con el comportamiento actual sin cambios.

---

### Edge Cases

- **Catálogo de oficios no disponible o vacío**: si el catálogo no puede cargarse, el sistema muestra un mensaje de error con opción de reintentar y bloquea el avance al paso 2; si el catálogo llega vacío, informa que no hay oficios disponibles y no permite continuar.
- **Ofrecimiento fuera de catálogo**: el menú desplegable solo permite seleccionar oficios del catálogo vigente; no existe ningún campo de texto libre y un código fuera del catálogo nunca se envía.
- **Pérdida de conectividad al cargar o enviar**: se restablecen los controles, se conservan los datos y se ofrece reintentar sin duplicar el registro.
- **Reintento tras una creación exitosa no confirmada**: si el servidor creó la cuenta pero la respuesta no llegó, un nuevo intento con el mismo correo recibe `409 EMAIL_ALREADY_REGISTERED`; el sistema lo trata como cuenta existente y ofrece la recuperación por reenvío de verificación en lugar de mostrar un error genérico.
- **Correo con espacios o mayúsculas**: se recortan los espacios y se normaliza a minúsculas antes de validar y enviar, de modo que un correo existente se detecta como duplicado sin importar mayúsculas o espacios.
- **Selección de todos los oficios disponibles**: se permite seleccionar los ocho oficios del catálogo en una misma solicitud, sin duplicados.
- **Deselección total en el paso 2**: si el visitante vuelve al paso 1 y quita todos los oficios, no puede volver a avanzar hasta elegir al menos uno.
- **Nombre compuesto solo por espacios**: se rechaza en el cliente con un mensaje claro.
- **Contraseña con caracteres especiales no permitidos** (por ejemplo `*`, `!`, `@`): se rechaza en el cliente antes de cualquier petición.
- **Recarga del navegador en el paso 2**: el flujo vuelve al paso 1 y el visitante debe completar nuevamente los datos; no se crea ninguna cuenta.
- **Doble clic en "Crear cuenta"**: el segundo intento se ignora mientras la primera solicitud está en curso.
- **Correo de verificación no entregado**: la cuenta permanece pendiente y el reenvío de verificación sigue disponible.
- **Enlace de verificación abierto en otro dispositivo**: la activación se procesa igualmente y la sesión se inicia en el dispositivo donde se abre el enlace.
- **Reenvío con un enlace previo vigente**: al solicitar un nuevo enlace, el anterior deja de ser válido; si se abre, se informa que ya no es válido.
- **DNI con puntos, espacios o guiones**: el frontend los elimina mientras la persona escribe o pega; `12.345.678` se convierte en `12345678` y se acepta.
- **DNI de 7 dígitos con ceros a la izquierda**: se conserva como string (`"0123456"`), no se convierte a número y se envía tal cual.
- **DNI de 6 o 9 dígitos**: se conserva el valor limpio, se muestra el error y se bloquea el avance; no se trunca silenciosamente, incluido el pegado con separadores (`123.456.789`).
- **DNI con letras**: se eliminan al limpiar; si el resultado no tiene 7 u 8 dígitos, se muestra el error.
- **DNI ya registrado**: `409 DNI_ALREADY_REGISTERED` con `field: dni`; se muestra bajo el campo, se conserva el formulario y no se crea una cuenta nueva.
- **Google cancelado por la persona**: se vuelve al formulario en el paso 1 con los datos previos intactos y sin crear una cuenta ni guardar sesión.
- **Google no configurado en el backend** (`503 GOOGLE_NOT_CONFIGURED`): se informa, se vuelve al método email, se habilita la edición del correo y se conservan los datos ya ingresados.
- **Google devuelve un token inválido o vencido** (`403 GOOGLE_INVALID_TOKEN`): se muestra un mensaje que pide volver a tocar “Registrarme con Google”, no se crea cuenta ni se guarda sesión y el formulario conserva contraseña, DNI, oficios y aceptación.
- **Token de Google renovado después de un 403**: al volver a tocar el botón se reemplaza solo el `id_token`; si el email devuelto es distinto, se actualiza el email de solo lectura y se conserva el resto del formulario.
- **Google no aporta DNI**: el DNI no se autocompleta; la persona debe ingresarlo manualmente antes de enviar.
- **Google no aporta contraseña**: la contraseña no se autocompleta; la persona debe ingresarla y cumplir la política aunque se autentique con Google.
- **Email de Google ya registrado**: `409 EMAIL_ALREADY_REGISTERED`; se informa sin crear una cuenta duplicada y no se vinculan cuentas automáticamente. En cliente se ofrece el reenvío de verificación; en profesional, como opción secundaria.
- **Nombre y email de Google**: ambos quedan de solo lectura. El request no acepta `full_name` ni `email`, y la declaración jurada usa el nombre derivado del `id_token`.
- **Foto de Google**: la foto no se muestra en la interfaz. Si viaja, lo hace dentro del `id_token` enviado al confirmar; nunca se envía como campo independiente ni se usa como dato de confianza.
- **Sin pantalla de “completar perfil”**: después del alta no existe un paso adicional de captura de datos; el formulario completo es el único paso antes de crear la cuenta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE exponer el registro de Profesional en la ruta `/registro/profesional`, organizado en dos pasos: "Datos de cuenta" y "Un paso más" (declaración jurada).
- **FR-002**: El paso 1 DEBE solicitar obligatoriamente nombre completo, correo electrónico, contraseña, DNI y la selección de al menos un oficio, tanto en el alta con email como con Google.
- **FR-003**: El sistema DEBE validar en el cliente que el nombre completo no esté vacío ni compuesto únicamente por espacios y que no supere los 255 caracteres, y DEBE recortar los espacios al inicio y al final antes de enviarlo.
- **FR-004**: El sistema DEBE validar en el cliente que el correo electrónico tenga un formato válido y que no supere los 254 caracteres. Aunque el contrato de cliente admite 255, se usa 254 en ambos roles para no exceder el límite profesional.
- **FR-005**: El sistema DEBE recortar los espacios al inicio y al final del correo y normalizarlo a minúsculas antes de validarlo y enviarlo.
- **FR-006**: El sistema DEBE validar en el cliente que la contraseña tenga entre 8 y 20 caracteres, incluya al menos una letra mayúscula, al menos una letra minúscula y al menos un carácter especial del conjunto `/ # $ %`, admitiendo únicamente letras, números y esos cuatro símbolos. La contraseña NO DEBE recortarse ni transformarse.
- **FR-007**: El sistema DEBE mostrar indicadores dinámicos en tiempo real bajo el campo de contraseña que reflejen el cumplimiento de cada regla (longitud, mayúscula, minúscula, carácter especial y conjunto de caracteres permitidos) mientras el visitante escribe.
- **FR-008**: El paso 1 DEBE ofrecer los oficios exclusivamente mediante un menú desplegable de selección múltiple alimentado por el catálogo vigente provisto por el servidor, sin ingreso manual de texto libre y sin listas hardcodeadas en la interfaz.
- **FR-009**: El sistema DEBE permitir seleccionar entre uno y ocho oficios y DEBE impedir el avance al paso 2 cuando no haya ninguno seleccionado o cuando el catálogo no esté disponible.
- **FR-010**: El sistema NO DEBE crear ni enviar datos de cuenta al servidor al finalizar el paso 1; la creación de la cuenta ocurre únicamente al confirmar el paso 2 con la declaración aceptada. Tampoco DEBE crear cuenta ni guardar sesión al tocar "Registrarme con Google": ese botón solo obtiene el `id_token` y autocompleta nombre y email.
- **FR-011**: El paso 2 DEBE mostrar el texto de la declaración jurada generado automáticamente con el nombre completo y los nombres de los oficios seleccionados, en el mismo orden en que se envían los códigos, con el siguiente contenido: "Yo, {nombre completo}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: {nombres de los oficios separados por coma y espacio}.". En el alta con email, el nombre es el recortado que se envía en `full_name`. En el alta con Google, el nombre es el derivado del `id_token` y mostrado de solo lectura. El texto mostrado DEBE coincidir con el que el servidor registrará como aceptado.
- **FR-012**: El paso 2 DEBE exigir la aceptación explícita de la declaración jurada mediante un checkbox antes de habilitar el envío del registro.
- **FR-013**: En el registro con email, el sistema DEBE enviar en una única solicitud el nombre completo, el correo, la contraseña, el DNI, los códigos de los oficios seleccionados y `declaration_accepted: true`, sin enviar el texto de la declaración, que es generado y validado por el servidor.
- **FR-014**: Mientras una solicitud de registro está en curso, el sistema DEBE mostrar un indicador de carga, deshabilitar los botones de acción y prevenir envíos duplicados.
- **FR-015**: Tras un registro con email exitoso (`201`), el sistema DEBE mostrar una pantalla de confirmación que indique que la cuenta quedó pendiente de verificación, el correo al que se envió el enlace y la instrucción de revisar la bandeja de entrada, sin exponer el texto de la declaración jurada ni otros datos privados. Tras un registro con Google exitoso (`201`), DEBE informar que la cuenta ya está activa, guardar el `access_token` devuelto y ofrecer continuar a la aplicación, sin mostrar la pantalla de correo pendiente.
- **FR-016**: La pantalla de confirmación de email DEBE ofrecer una acción para reenviar el correo de verificación y otra para volver al inicio o continuar fuera del flujo. La pantalla de cuenta activa de Google DEBE ofrecer continuar a la aplicación y volver al inicio.
- **FR-017**: En el alta con email, ante `409 EMAIL_ALREADY_REGISTERED`, el sistema DEBE mostrar como mensaje principal que ya existe una cuenta de AlToque con ese correo, sin importar el rol, señalar el campo para permitir corregirlo, no crear una cuenta nueva y ofrecer el reenvío de verificación como opción secundaria; si el reenvío devuelve `409 ACCOUNT_ALREADY_VERIFIED`, DEBE informar que la cuenta ya está activa. En el alta con Google, el mismo código se informa sin duplicar la cuenta y se ofrece el reenvío como opción secundaria.
- **FR-018**: Ante errores `400 VALIDATION_ERROR` devueltos por el servidor, el sistema DEBE asociar cada mensaje al campo o paso correspondiente, incluyendo los oficios identificados por posición (`trades[i]`), el checkbox de declaración (`declaration_accepted`), el DNI y la credencial de Google cuando corresponda.
- **FR-019**: Ante un rechazo `400 INVALID_DECLARATION`, el sistema DEBE mostrar el motivo en el paso 2, asociarlo a `declaration_accepted`, `trades` o `trades[i]` según el campo y permitir corregir y reintentar sin perder los datos.
- **FR-020**: Ante fallas de red o errores `500 INTERNAL_ERROR`, el sistema DEBE restablecer los controles, conservar los datos y mostrar un mensaje amigable con opción de reintento.
- **FR-021**: El sistema DEBE procesar el enlace de verificación recibido por correo en la ruta pública del frontend (`/verificar-cuenta`), almacenar la sesión tras una activación exitosa (`200` con `accessToken`) mediante la operación de verificación compartida con clientes y mostrar una confirmación de cuenta activada redactada sin mencionar el rol.
- **FR-022**: Ante un enlace de verificación inexistente (`400 INVALID_TOKEN`), expirado o ya utilizado (`410 TOKEN_EXPIRED`), el sistema DEBE informar el motivo, mantener la cuenta inactiva y ofrecer solicitar un nuevo enlace.
- **FR-023**: El sistema DEBE gestionar los errores del reenvío de verificación: éxito (`200`), límite de solicitudes alcanzado (`429 TOO_MANY_RESENDS`) y cuenta ya activa (`409 ACCOUNT_ALREADY_VERIFIED`), con mensajes diferenciados. Cuando el servidor indique que la cuenta ya está verificada, el sistema DEBE informar que la cuenta ya está activa.
- **FR-024**: La navegación principal DEBE incluir un acceso visible y diferenciado al registro de profesionales, manteniendo intacto el acceso existente al registro de clientes.
- **FR-025**: El registro de clientes, la verificación de cuenta y el reenvío de verificación existentes DEBEN conservar su comportamiento funcional, salvo los cambios aprobados de copy neutro en `/verificar-cuenta`, el aviso `ACCOUNT_ALREADY_VERIFIED` y los deltas de cliente de FR-033. El registro con email de cliente DEBE seguir funcionando con el campo DNI agregado.
- **FR-026**: Todas las pantallas y estados del registro profesional DEBEN respetar el diseño base de `docs/ui-reference/base.html`, la identidad visual de Profesional, la tipografía y los componentes y estados definidos para formularios, menús desplegables, mensajes de error, avisos y botones.
- **FR-027**: Los mensajes de validación, error, carga, éxito y ayuda DEBEN presentarse en español con terminología comprensible para el visitante, sin exponer `message` técnico del backend en inglés.
- **FR-028**: El paso 1 "Datos de cuenta" DEBE incluir un campo DNI obligatorio tanto en el registro con email como en el registro con Google, con nombre de campo `dni`. El sistema DEBE limpiar el valor eliminando puntos, espacios, guiones y cualquier carácter que no sea dígito antes de validarlo y enviarlo; luego DEBE exigir exactamente 7 u 8 dígitos ASCII (`^[0-9]{7,8}$`). El valor se conserva como string para no perder ceros a la izquierda y no se trunca silenciosamente. El control DEBE permitir pegar la representación formateada de un DNI de 9 dígitos sin truncarla antes del saneamiento; el límite de longitud del input no puede convertir un DNI inválido de 9 dígitos en uno válido de 8. Los errores DEBEN ser específicos: vacío (`400 VALIDATION_ERROR`), formato (`400 INVALID_DNI`) y duplicado (`409 DNI_ALREADY_REGISTERED`). El mismo campo se incorpora al registro de cliente según FR-033.
- **FR-029**: El registro de Profesional DEBE ofrecer un botón "Registrarme con Google". Al completar el consentimiento, el sistema DEBE obtener el `id_token`, autocompletar nombre y email, dejar ambos de solo lectura y NO DEBE mostrar la foto de Google. En ese momento NO DEBE crear la cuenta, NO DEBE guardar sesión y NO DEBE llamar a ningún endpoint de alta. El botón DEBE manejar cancelación, token inválido o vencido, error y proveedor no configurado.
- **FR-030**: Con Google, el formulario DEBE completarse entero, sin campos opcionales: nombre y email de solo lectura derivados del `id_token`, contraseña obligatoria con la política de FR-006, DNI obligatorio y, en profesional, entre uno y ocho oficios y la aceptación de la declaración jurada. La contraseña es obligatoria para permitir el ingreso desde dispositivos sin la cuenta de Google vinculada.
- **FR-031**: Al confirmar el alta con Google, el sistema DEBE enviar en una única solicitud `id_token`, `dni` y `password` y, en profesional, `trades` y `declaration_accepted`. NO DEBE enviar nombre, email ni foto como campos de confianza ni como datos independientes. NO DEBE existir una pantalla de "completar perfil" después del alta.
- **FR-032**: El sistema DEBE implementar los endpoints reales `POST /api/v1/register/professional` (con `dni`), `POST /api/v1/register/professional/google`, `POST /api/v1/register` (cliente, con `dni`) y `POST /api/v1/register/google` (cliente, con `id_token`, `dni` y `password`). DEBE manejar los códigos `INVALID_DNI` (400), `DNI_ALREADY_REGISTERED` (409), `INVALID_DECLARATION` (400), `GOOGLE_INVALID_TOKEN` (403), `GOOGLE_NOT_CONFIGURED` (503) y `EMAIL_ALREADY_REGISTERED` (409), además de `VALIDATION_ERROR` (400), `INTERNAL_ERROR` (500) y los errores de verificación y reenvío.
- **FR-033**: Los cambios de cliente (DNI obligatorio y flujo completo con Google) DEBEN implementarse según `specs/02-registro-de-cuenta-para-profesional/client-deltas.md`, sin modificar `specs/01-registro-de-cuenta-para-cliente`. El alta con email de cliente envía `full_name`, `email`, `password` y `dni`; el alta con Google envía `id_token`, `dni` y `password`, guarda el `access_token` del `201` y no crea cuenta ni sesión al tocar el botón.
- **FR-034**: Las cuentas creadas con Google (cliente y profesional) DEBEN tratarse como verificadas y activas: el `201` devuelve `access_token`, la sesión se guarda de inmediato, no se envía correo de verificación y no se muestra la pantalla de verificación pendiente. Las cuentas creadas con email DEBEN seguir el flujo de verificación y reenvío de FR-021 a FR-023.
- **FR-035**: Ante `403 GOOGLE_INVALID_TOKEN` durante el alta, el sistema DEBE conservar todos los datos del formulario (contraseña, DNI, oficios, aceptación y paso actual), marcar el token como inválido/vencido, mostrar un mensaje que indique volver a tocar “Registrarme con Google” y exigir un `id_token` nuevo antes de reintentar. NO DEBE reenviar el token viejo, crear la cuenta ni guardar sesión.
- **FR-036**: Ante `503 GOOGLE_NOT_CONFIGURED`, el sistema DEBE informar que el registro con Google no está disponible, volver al método email, habilitar la edición del correo y conservar nombre, contraseña, DNI, oficios y aceptación para que el alta pueda completarse con email.

### Key Entities *(include if data involved)*

- **Profesional**: Persona que ofrece uno o más oficios. Atributos relevantes: nombre completo, correo normalizado único, credencial de acceso (contraseña obligatoria incluso en el alta con Google), DNI único, estado de la cuenta (pendiente de verificación si se registró con email; activa si se registró con Google) y fecha de registro.
- **DNI**: Documento de identidad declarado por el visitante. Obligatorio en el registro con email y con Google, para cliente y profesional. Valor string de exactamente 7 u 8 dígitos ASCII, sin puntos ni espacios, único globalmente. El frontend lo limpia antes de enviarlo y conserva ceros a la izquierda.
- **Identidad Google**: Cuenta de Google usada para iniciar el alta. El frontend recibe un `id_token`, decodifica su payload solo para mostrar nombre y email (sin validar la firma) y deja ambos campos de solo lectura. La foto no se muestra. No se crea cuenta ni se guarda sesión al obtener el token; el backend valida el token y deriva los datos de confianza.
- **Credencial de Google**: `id_token` devuelto por Google que se envía al backend junto con DNI, contraseña y, en profesional, oficios y aceptación. Es el único dato de identidad de Google que viaja al servidor; nombre, email y foto no se envían como campos de confianza. Puede vencer; el backend lo rechaza con `403 GOOGLE_INVALID_TOKEN`.
- **Oficio**: Elemento del catálogo estricto y predefinido de oficios disponible para el registro. Atributos relevantes: código estable y nombre visible. El catálogo vigente lo administra la plataforma y es la única fuente del menú desplegable.
- **Selección de Oficios**: Conjunto de uno a ocho oficios elegidos por el Profesional en el paso 1, sin duplicados y exclusivamente desde el menú desplegable. La declaración jurada aceptada aplica a la totalidad de esta selección.
- **Declaración Jurada**: Aceptación explícita del texto generado automáticamente que identifica al Profesional por el nombre de la cuenta y menciona los oficios seleccionados. Atributos relevantes: texto declarado, estado de aceptación y fecha y hora de aceptación.
- **Solicitud de Registro**: Operación única de alta. En el registro con email incluye nombre completo, correo, contraseña, DNI y, en profesional, selección de oficios y aceptación de la declaración. En el registro con Google incluye `id_token`, DNI, contraseña y, en profesional, selección de oficios y aceptación; no incluye nombre, email ni foto como datos de confianza.
- **Resultado de Registro**: Confirmación del alta. Con email (profesional) devuelve identificadores de cuenta y perfil, correo, mensaje y `verification_required: true`; con email (cliente) devuelve `user_id` y mensaje. Con Google (ambos roles) devuelve identificadores, nombre, correo, foto opcional y `access_token`; en profesional agrega `message` y `verification_required: false`. La cuenta con Google queda activa y con sesión iniciada.
- **Enlace de Verificación**: Medio único enviado por correo para confirmar la dirección declarada en las cuentas creadas con email. Atributos relevantes: vigencia de 24 horas, uso único y estados vigente, utilizado o expirado. No aplica a cuentas creadas con Google.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Al menos el 95% de los Profesionales que inician un registro válido completan los dos pasos y la aceptación de la declaración jurada en menos de 5 minutos.
- **SC-002**: El 100% de las contraseñas que no cumplen la política, incluidos los caracteres especiales no permitidos, se detecta y bloquea en el cliente antes de emitir cualquier petición, tanto en email como en Google.
- **SC-003**: El 100% de los intentos de registro sin aceptación de la declaración jurada se bloquea sin crear cuentas ni datos parciales.
- **SC-004**: El 100% de los oficios enviados proviene del menú desplegable y del catálogo vigente; ningún oficio puede ingresarse por texto libre.
- **SC-005**: En una verificación manual de 20 registros válidos con email en entorno local, al menos 19 de 20 (95%) muestran la pantalla de confirmación de cuenta pendiente dentro de 1 segundo después de la respuesta del servidor, medido con la pestaña Network/Performance del navegador.
- **SC-006**: El 100% de los intentos con un correo ya registrado recibe `409 EMAIL_ALREADY_REGISTERED`, muestra un mensaje claro y no genera una cuenta duplicada.
- **SC-007**: El 100% de los errores de validación del servidor se muestra asociado al campo o paso correcto, sin perder los datos ya ingresados.
- **SC-008**: Al menos el 90% de los Profesionales completa el registro y la declaración jurada en el primer intento.
- **SC-009**: El 100% de los enlaces de verificación válidos para cuentas creadas con email activa la cuenta e inicia la sesión; los enlaces expirados o ya utilizados (`410 TOKEN_EXPIRED`) no modifican el estado de la cuenta.
- **SC-010**: El 100% de las pruebas y escenarios existentes del registro de clientes con email y de verificación de cuenta sigue funcionando; el flujo de Google de cliente se actualiza según `client-deltas.md`, sin regresiones en el alta con email.
- **SC-011**: El 100% de los DNI que, después de limpiar puntos, espacios y guiones, no tengan exactamente 7 u 8 dígitos ASCII se detecta y bloquea en el cliente antes de emitir cualquier petición, en email y Google, cliente y profesional.
- **SC-012**: El 100% de los clics en "Registrarme con Google" que obtienen un `id_token` autocompletan nombre y email sin crear una cuenta ni guardar sesión; ambos campos quedan de solo lectura y la foto no se muestra.
- **SC-013**: El 100% de los envíos con Google exige contraseña, DNI y, en profesional, oficios y declaración aceptada; ningún campo queda opcional.
- **SC-014**: El 100% de las solicitudes de alta con Google contiene `id_token`, `dni` y `password` y, en profesional, `trades` y `declaration_accepted`; ninguna incluye nombre, email ni foto como datos de confianza.
- **SC-015**: El 100% de los altas finaliza sin una pantalla de "completar perfil" ni una segunda captura de datos.
- **SC-016**: El flujo de registro profesional con email (nombre, correo, contraseña, DNI y oficios) funciona de punta a punta con `201` y `verification_required: true`.
- **SC-017**: El 100% de los intentos con DNI ya registrado recibe `409 DNI_ALREADY_REGISTERED`, muestra el conflicto asociado al campo DNI y no genera una cuenta duplicada.
- **SC-018**: El 100% de los errores de Google (cancelación, `403 GOOGLE_INVALID_TOKEN`, `503 GOOGLE_NOT_CONFIGURED`) muestra un resultado comprensible y no deja la pantalla bloqueada ni pierde los datos ingresados.
- **SC-019**: El 100% de los `403 GOOGLE_INVALID_TOKEN` conserva el formulario completo y exige volver a tocar “Registrarme con Google”; ninguno crea cuenta ni sesión con el token vencido.
- **SC-020**: El 100% de los altas con Google (cliente y profesional) guarda el `access_token` del `201`, muestra la cuenta activa y no envía ni muestra verificación por correo.

## Assumptions

- El backend de AlToque está disponible con los contratos v1.1.0 de `01-registro-de-cuenta-para-cliente` y `02-registro-de-cuenta-para-profesional`: catálogo de oficios, registro de cliente y profesional con email y con Google, verificación de correo y reenvío.
- El alta profesional con email devuelve `user_id`, `professional_id`, `email`, `message` y `verification_required: true`, y no inicia sesión. La sesión se inicia al verificar el correo.
- El alta profesional con Google devuelve `201` con `user_id`, `professional_id`, `full_name`, `email`, `profile_photo_url` opcional/nullable, `access_token`, `message` y `verification_required: false`; la cuenta nace activa y la sesión se inicia de inmediato.
- El texto de la declaración jurada lo genera el servidor a partir del nombre de la cuenta y de los oficios ya validados. En email, el nombre es `full_name`. En Google, el nombre se deriva del `id_token` y el frontend lo muestra de solo lectura para que el texto coincida.
- El DNI es obligatorio, string, `^[0-9]{7,8}$`, único globalmente y se envía limpio (solo dígitos). El frontend no lo convierte a número.
- Con Google, tocar el botón solo devuelve el `id_token` y autocompleta nombre y email. No se crea cuenta ni se guarda sesión en ese momento. Nombre y email quedan de solo lectura, la foto no se muestra y la contraseña y el DNI siguen siendo obligatorios.
- El alta con Google envía `id_token`, `dni`, `password` y, en profesional, `trades` y `declaration_accepted`. El frontend no envía nombre, email ni foto como datos de confianza; el backend deriva la identidad del token.
- No existe una pantalla de "completar perfil": el formulario completo es el único paso de captura antes del alta.
- El campo DNI también se incorpora al registro de cliente y el flujo de Google de cliente cambia para no crear cuenta ni guardar sesión al tocar el botón. Ambos cambios se documentan e implementan desde `client-deltas.md` sin modificar `specs/01-registro-de-cuenta-para-cliente`.
- El 409 de email de cliente incluye `fields: [{ field: 'resend_verification', message: 'true' }]`; el de profesional incluye `fields: []`. El flujo profesional ofrece el reenvío como opción secundaria sin depender de esa marca.
- El token de Google vencido, inválido, de otra audiencia o con email no verificado devuelve `403 GOOGLE_INVALID_TOKEN`. No hay un código separado de expiración; el frontend conserva los datos y pide un token nuevo.
- Google no configurado en el backend devuelve `503 GOOGLE_NOT_CONFIGURED`; el frontend permite continuar con email.
- El formulario externo de declaración jurada del prototipo no forma parte del contrato; la declaración se resuelve con un checkbox de aceptación y el texto lo genera la plataforma.
- El catálogo estricto de oficios lo administra el backend y se obtiene en tiempo de ejecución; la interfaz no replica la lista de oficios de forma hardcodeada. El contrato enumera ocho códigos, pero la UI usa `GET /api/v1/trades`.
- Los dos pasos se presentan dentro de la ruta `/registro/profesional` como un flujo continuo; los datos se conservan al retroceder del paso 2 al paso 1, pero una recarga del navegador reinicia el flujo sin crear datos.
- La verificación de correo reutiliza la operación y la pantalla existentes (`/verificar-cuenta`), que procesan el token del enlace y almacenan la sesión. El texto de esa pantalla se neutraliza para ambos roles, sin mencionar el rol.
- La URL del enlace de verificación se resuelve configurando `APP_VERIFICATION_BASE_URL` del backend en `http://localhost:4173/verificar-cuenta`; no se agrega un alias `/verify` en el frontend.
- En el alta con email, tras un `409` por correo ya registrado, el reenvío de verificación se muestra como opción secundaria. Si el reenvío devuelve `ACCOUNT_ALREADY_VERIFIED`, se informa que la cuenta ya está activa. En Google, el mismo código se informa sin duplicar la cuenta.
- El inicio de sesión con email/contraseña y la recuperación de contraseña no forman parte de esta funcionalidad; la cuenta activada queda habilitada para una entrega posterior de acceso.
- La edición posterior del perfil, la incorporación o eliminación de oficios y la recepción de solicitudes de trabajo están fuera del alcance.
- El envío de correos y la disponibilidad del proveedor de correo son responsabilidad del backend; ante una falla de entrega la cuenta permanece pendiente y el reenvío sigue disponible.
- La infraestructura de autenticación existente en el frontend (servicio, tipos y componentes de auth) se reutiliza y extiende sin alterar el comportamiento del registro de clientes con email más allá del DNI y del nuevo flujo de Google documentado en `client-deltas.md`.
- La interfaz se presenta en español de Argentina y respeta la identidad visual de Profesional definida en `docs/ui-reference/base.html`.

## Fuera de Alcance

- Modificar `specs/01-registro-de-cuenta-para-cliente`; los cambios de cliente se documentan e implementan desde `client-deltas.md`.
- Crear una pantalla de "completar perfil" o una captura adicional de datos después del alta.
- Inicio de sesión con email/contraseña, recuperación de contraseña y gestión de sesión más allá de la activación por enlace y del `access_token` devuelto por Google.
- Edición del perfil profesional, alta o baja de oficios después del registro.
- Aprobación administrativa o revisión manual de la declaración jurada.
- Recepción, postulación o gestión de solicitudes de trabajo.
- Cambios en las plantillas de correo o en el comportamiento del backend.
- Internacionalización o soporte de múltiples idiomas.

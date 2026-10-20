# Quickstart: Registro de Profesionales en Frontend

Guía para validar la implementación de la vista unificada de registro (`/registro`, con `/registro/cliente` y `/registro/profesional` como accesos directos) contra el contrato real del backend de AlToque y la referencia visual `docs/ui-reference/AlToque_flujo_completo_v2.html`.

**Contrato**: sincronizado con `altoque_backend` (`01-registro-de-cuenta-para-cliente` v1.1.0 y `02-registro-de-cuenta-para-profesional` v1.1.0). No hay fases bloqueadas ni dependencias pendientes. Ver `contracts/backend-contract.md`.

---

## 1. Prerrequisitos

### 1.1 Backend

- Rama `dev` de `altoque_backend`.
- Base de datos migrada con `V3__create_professional_registration_schema.sql` (catálogo de 8 oficios).
- Backend escuchando en `http://localhost:8080`.
- Variables relevantes:

```env
APP_VERIFICATION_BASE_URL=http://localhost:4173/verificar-cuenta
APP_VERIFICATION_TOKEN_TTL_HOURS=24
APP_VERIFICATION_MAX_RESENDS_PER_HOUR=3
GOOGLE_CLIENT_ID=<client-id-de-google>
```

`APP_VERIFICATION_BASE_URL` ya apunta a `http://localhost:4173/verificar-cuenta`. No se debe agregar un alias `/verify` en el frontend. Para probar `503 GOOGLE_NOT_CONFIGURED`, reiniciar el backend con `GOOGLE_CLIENT_ID` vacío.

### 1.2 Frontend

Archivo `.env`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_APP_TITLE=AlToque
VITE_ENABLE_MOCK_API=false
VITE_GOOGLE_CLIENT_ID=<mismo-client-id-de-google>
```

Instalar dependencias:

```bash
npm install
```

El servidor de desarrollo ya usa el puerto 4173 porque `vite.config.ts` fija `server.port: 4173`; no hace falta pasar `--port`:

```bash
# Opción A: servidor de desarrollo en 4173
npm run dev

# Opción B: build y preview (Vite preview usa 4173 por defecto)
npm run build
npm run preview
```

Abrir `http://localhost:4173/registro` (selector de rol), `http://localhost:4173/registro/cliente` y `http://localhost:4173/registro/profesional` (mismo componente con rol preseleccionado).

> No se agrega una ruta `/verify` como atajo. El enlace del correo debe apuntar a `http://localhost:4173/verificar-cuenta`.

---

## 2. Verificación rápida del contrato

### 2.1 Catálogo

```bash
curl -s http://localhost:8080/api/v1/trades | jq
```

Esperado: array de objetos `{ "code": "...", "name": "..." }`, solo activos, con los ocho oficios del seed (`plomeria`, `electricidad`, `gas`, `pintura`, `carpinteria`, `albanileria`, `cerrajeria`, `aire_acondicionado`).

### 2.2 Registro profesional con email

```bash
curl -i -X POST http://localhost:8080/api/v1/register/professional \
  -H 'Content-Type: application/json' \
  -d '{
    "full_name": "Ana Pérez",
    "email": "ana.profesional@example.com",
    "password": "Password1#",
    "dni": "12345678",
    "trades": ["electricidad", "plomeria"],
    "declaration_accepted": true
  }'
```

Esperado: `201 Created` con `user_id`, `professional_id`, `email`, `message` y `verification_required: true`. El alta no devuelve token de sesión.

### 2.3 DNI inválido

```bash
curl -i -X POST http://localhost:8080/api/v1/register/professional \
  -H 'Content-Type: application/json' \
  -d '{
    "full_name": "Ana Pérez",
    "email": "ana.dni@example.com",
    "password": "Password1#",
    "dni": "12.345.678",
    "trades": ["electricidad"],
    "declaration_accepted": true
  }'
```

Esperado: `400 Bad Request`:

```json
{
  "code": "INVALID_DNI",
  "message": "El DNI debe tener exactamente 7 u 8 dígitos",
  "fields": [
    {
      "field": "dni",
      "message": "El DNI debe tener exactamente 7 u 8 dígitos"
    }
  ]
}
```

El frontend **nunca** envía puntos, espacios ni guiones: limpia el valor antes de validar y de enviar. El curl demuestra la regla del backend, no el comportamiento esperado del formulario.

### 2.4 Correo duplicado

Repetir la solicitud de 2.2. Esperado: `409 Conflict` con:

```json
{
  "code": "EMAIL_ALREADY_REGISTERED",
  "message": "Email already registered",
  "fields": []
}
```

No incluye `resend_verification`. El profesional ofrece reenvío como opción secundaria sin depender de esa marca.

### 2.5 DNI duplicado

Registrar un segundo correo con un DNI ya usado. Esperado: `409 Conflict` con `code: "DNI_ALREADY_REGISTERED"` y `fields: [{ "field": "dni", "message": "El DNI ya está registrado" }]`. Si el email y el DNI ya existen, prevalece `EMAIL_ALREADY_REGISTERED`.

### 2.6 Registro profesional con Google

El `id_token` se obtiene con Google Identity Services en el navegador o con una herramienta de prueba de OAuth 2.0 usando el mismo `GOOGLE_CLIENT_ID` y el scope `openid email profile`.

```bash
curl -i -X POST http://localhost:8080/api/v1/register/professional/google \
  -H 'Content-Type: application/json' \
  -d '{
    "id_token": "<google-id-token>",
    "dni": "12345678",
    "password": "Password1#",
    "trades": ["electricidad", "plomeria"],
    "declaration_accepted": true
  }'
```

Esperado: `201 Created`:

```json
{
  "user_id": 102,
  "professional_id": 56,
  "full_name": "Ana Pérez",
  "email": "ana@example.com",
  "profile_photo_url": "https://lh3.googleusercontent.com/...",
  "access_token": "eyJhbGciOiJIUzI1NiJ9...",
  "message": "Registro exitoso. Tu cuenta profesional ya está activa.",
  "verification_required": false
}
```

- El request **no** acepta `full_name`, `email` ni `profile_photo_url`.
- `profile_photo_url` es opcional y nullable; el frontend no la renderiza.
- `access_token` es obligatorio y la sesión se inicia de inmediato.
- La cuenta nace verificada y activa: no hay correo de verificación.

### 2.7 Registro de cliente con Google

```bash
curl -i -X POST http://localhost:8080/api/v1/register/google \
  -H 'Content-Type: application/json' \
  -d '{
    "id_token": "<google-id-token>",
    "dni": "12345678",
    "password": "Altoque#2026"
  }'
```

Esperado: `201 Created` con `user_id`, `full_name`, `email`, `profile_photo_url?` y `access_token`. No incluye `verification_required`.

### 2.8 Token de Google inválido o vencido

Repetir 2.6 con un `id_token` alterado, de otra audiencia o vencido. Esperado: `403 Forbidden`:

```json
{
  "code": "GOOGLE_INVALID_TOKEN",
  "message": "Token de Google inválido",
  "fields": []
}
```

No existe un código separado de expiración: inválido, vencido, de otra audiencia o con email no verificado comparten `403 GOOGLE_INVALID_TOKEN`.

### 2.9 Google no configurado

Reiniciar el backend con `GOOGLE_CLIENT_ID` vacío y repetir 2.6. Esperado: `503 Service Unavailable` con `code: "GOOGLE_NOT_CONFIGURED"`.

### 2.10 Verificación y reenvío

```bash
curl -i -X POST http://localhost:8080/api/v1/verify \
  -H 'Content-Type: application/json' \
  -d '{"token": "<token-del-correo>"}'

curl -i -X POST http://localhost:8080/api/v1/resend-verification \
  -H 'Content-Type: application/json' \
  -d '{"email": "ana.profesional@example.com"}'
```

Esperado: `200` con `{ "message": ..., "accessToken": ... }` en verificación y `{ "message": ... }` en reenvío. `accessToken` va en camelCase y es obligatorio en ambos contratos (cliente y profesional). Errores: `400 INVALID_TOKEN`, `410 TOKEN_EXPIRED` (vencido o ya usado), `409 ACCOUNT_ALREADY_VERIFIED`, `429 TOO_MANY_RESENDS`.

---

## 3. Escenarios manuales

### Escenario 1 — Acceso y fidelidad visual

1. Abrir `http://localhost:4173/`.
2. Verificar que el header muestre únicamente “Crear cuenta” y que abra el selector de rol en `/registro`; “Soy profesional” ya no debe aparecer en la barra superior.
3. Comprobar el selector “¿Cómo querés usar AlToque?” con las dos tarjetas de rol y los botones “Crear cuenta de cliente →” y “Crear cuenta de profesional →”.
4. Elegir “Crear cuenta de profesional” y comprobar:
   - Fondo azul de Profesional (`#035C97`) en la misma ventana.
   - Panel izquierdo con badge “Soy profesional”, título “Ofrezco mis servicios de oficio” y tres beneficios.
   - Tarjeta blanca centrada, ícono de maletín asomando (`.peek`).
   - Título del paso 1: “Datos de cuenta”.
   - Tipografías Poppins/Figtree y controles `.fl`, `.f`, `.go`.
5. Presionar “Volver” y verificar que regresa al selector de rol sin recargar; elegir “Crear cuenta de cliente” y comprobar el panel verde “Soy cliente” y el título “Registro de cliente” en la misma vista.

### Escenario 2 — Catálogo cargado

1. En el paso 1, abrir “Oficios (elegí uno o más)”.
2. Verificar que la lista provenga del backend y que no haya oficios hardcodeados.
3. Seleccionar `Electricidad` y `Plomería`.
4. Verificar que aparezcan como chips y que el orden se conserve.
5. Seleccionar hasta 8 oficios; comprobar que los no seleccionados se deshabilitan al llegar a 8.
6. Si se recarga el catálogo y un oficio seleccionado ya no existe, debe desaparecer de los chips y mostrarse un error.

**Alternativa**: detener el backend antes de cargar la página. Debe mostrarse un error con “Reintentar” y no debe permitir continuar. Con el catálogo vacío, debe informar que no hay oficios disponibles.

### Escenario 3 — Validaciones del paso 1, incluido DNI

1. Presionar “Continuar” con todo vacío.
2. Verificar errores bajo nombre, correo, contraseña, DNI y oficios; no debe haber ninguna petición de registro en la pestaña Network.
3. Probar:
   - Nombre solo con espacios.
   - Correo `ana.example.com`.
   - Contraseña `Password123*` (carácter no permitido).
   - Contraseña sin mayúscula, sin minúscula o sin `/ # $ %`.
   - DNI de 6 dígitos y de 9 dígitos.
4. Comprobar que los cinco indicadores `.req` (longitud, mayúscula, minúscula, carácter especial y conjunto permitido) se actualizan en tiempo real y que “Mostrar contraseña” alterna el tipo del input.
5. En el campo DNI:
   - Escribir o pegar `12.345.678` y comprobar que queda `12345678`.
   - Repetir con `12 345 678` y `12-345-678`.
   - Pegar `abc12345678xyz` y comprobar que quedan exactamente `12345678` (8 dígitos).
   - Pegar `123.456.789` y comprobar que quedan `123456789` (9 dígitos) y se muestra el error de formato; no debe quedar `12345678`.
   - Verificar que se conserven ceros a la izquierda (por ejemplo `01234567`).
   - Verificar que un valor de 9 dígitos no se trunque y muestre el error de formato.
   - Verificar el texto de ayuda “Ingresá 7 u 8 números, sin puntos ni espacios.”
6. Completar datos válidos, un DNI de 7 u 8 dígitos y un oficio; presionar “Continuar”. Debe avanzar al paso 2 **sin** llamar a `POST /api/v1/register/professional`.
7. En Network, confirmar que el body de cualquier alta incluye `dni` como string, sin separadores.

### Escenario 4 — Paso 2 y declaración

1. Verificar el título “Un paso más” y los chips de los oficios elegidos.
2. Comprobar que el texto sea exactamente:

```text
Yo, {nombre completo}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: {nombres separados por coma y espacio}.
```

3. Con un solo oficio, el texto debe terminar en `: Electricidad.`.
4. Con dos oficios, debe respetar el orden de selección: `: Electricidad, Plomería.`.
5. Sin marcar “Acepto la declaración jurada”, “Crear cuenta” debe estar deshabilitado.
6. Presionar “Volver”: debe regresar al paso 1 con nombre, correo, contraseña, DNI y oficios conservados.

### Escenario 5 — Registro profesional exitoso con email

1. Completar el paso 1 con un correo único, un DNI válido y no registrado, y un oficio.
2. Aceptar la declaración.
3. Presionar “Crear cuenta”.
4. Verificar:
   - El botón muestra “Creando cuenta…”, queda deshabilitado y no se emite una segunda solicitud.
   - El request es `POST /api/v1/register/professional` con `full_name`, `email`, `password`, `dni`, `trades` y `declaration_accepted: true`.
   - No se envía ningún campo con el texto de la declaración.
   - La respuesta es `201` con `verification_required: true`.
   - Se muestra “Revisá tu correo”, el correo devuelto por el backend y la vista de correo.
   - No se guarda `authToken` todavía.

### Escenario 6 — Registro profesional exitoso con Google

1. En `/registro/profesional`, tocar “Registrarme con Google” y completar el consentimiento.
2. Verificar que nombre y email se autocompletan desde el `id_token` y quedan **de solo lectura** (`readOnly`, `aria-readonly="true"`).
3. Confirmar en Network que **no** se llamó al alta ni se guardó sesión al obtener el `id_token`.
4. Verificar que la foto de Google no se muestra.
5. Intentar continuar sin contraseña o sin DNI: debe bloquear con errores específicos.
6. Completar contraseña, DNI, oficios y aceptar la declaración.
7. Enviar y verificar que el request es `POST /api/v1/register/professional/google` con `id_token`, `dni`, `password`, `trades` y `declaration_accepted`, y que **no** incluye `full_name`, `email` ni `photo`.
8. Comprobar que el `201` guarda `access_token`, muestra “Tu cuenta profesional ya está activa” y ofrece “Continuar a la aplicación”.
9. Confirmar que no hay correo de verificación ni pantalla de “completar perfil”.
10. Probar `400 INVALID_DNI`, `409 DNI_ALREADY_REGISTERED`, `409 EMAIL_ALREADY_REGISTERED` e `INVALID_DECLARATION`: deben mostrarse en el campo o paso correcto, sin crear cuenta.

### Escenario 7 — Token de Google vencido o inválido

1. Iniciar el flujo con Google y completar contraseña, DNI, oficios y declaración.
2. Antes de enviar, invalidar el `id_token`: esperar su vencimiento, alterarlo en DevTools o usar uno de otra audiencia.
3. Presionar “Crear cuenta”.
4. Esperado:
   - El backend responde `403 GOOGLE_INVALID_TOKEN`.
   - La UI muestra “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.”
   - Se conservan nombre/email, contraseña, DNI, oficios, aceptación y paso actual.
   - El `id_token` se anula, el estado de Google queda `expired` y “Crear cuenta” se deshabilita.
   - No se crea cuenta ni se guarda sesión.
5. Volver a tocar “Registrarme con Google” y completar el consentimiento.
6. Verificar que solo se reemplaza el token (y la identidad si cambió) y que contraseña, DNI, oficios y aceptación siguen intactos.
7. Enviar de nuevo con el token renovado y comprobar el `201` y la sesión.

### Escenario 8 — Google no configurado

1. Reiniciar el backend con `GOOGLE_CLIENT_ID` vacío.
2. En `/registro/profesional`, tocar “Registrarme con Google” y completar el flujo hasta enviar.
3. Esperado: `503 GOOGLE_NOT_CONFIGURED`; aviso de que Google no está disponible, retorno al método email, correo editable y conservación de nombre, contraseña, DNI, oficios y aceptación.
4. Completar el alta con email y verificar que funciona sin perder datos.

### Escenario 9 — Verificación del correo

1. Abrir el enlace del correo (debe apuntar a `http://localhost:4173/verificar-cuenta?token=...`).
2. Verificar que la pantalla procese el token con `POST /api/v1/verify`.
3. Comprobar que la respuesta guarde `accessToken` (obligatorio en ambos roles) y muestre “¡Cuenta verificada!”.
4. Verificar que el copy sea neutro: no debe decir “cliente” ni “profesional”.
5. Presionar “Continuar a la aplicación” y comprobar que navega a `/`.

### Escenario 10 — Enlace inválido, vencido o ya utilizado

1. Abrir un enlace con un token inexistente.
2. Esperado: “No pudimos verificar tu cuenta” y “El enlace de verificación no es válido.” (sin mensaje en inglés).
3. Abrir un enlace ya usado o vencido.
4. Esperado: “Este enlace ya no es válido”, con explicación de que venció o ya fue utilizado.
5. Verificar que se pueda reenviar el correo con el email de la cuenta.
6. Reenviar para una cuenta ya activa y comprobar “La cuenta ya está activa. No es necesario reenviar la verificación.”
7. En error, comprobar que “Volver al inicio” navega a `/`; el CTA de éxito sigue siendo “Continuar a la aplicación”.
8. Probar el límite de reenvíos (más de 3 en una hora) y comprobar el mensaje de espera.

### Escenario 11 — Correo profesional ya registrado y reenvío secundario

1. Intentar registrar un correo ya existente.
2. Esperado:
   - Error principal: “Ya existe una cuenta de AlToque con ese correo.”
   - El correo queda señalado y se ofrece “Corregir correo”.
   - El reenvío de verificación aparece como opción secundaria, sin depender de `resend_verification` (el 409 profesional trae `fields: []`).
3. Presionar “Reenviar verificación” con una cuenta pendiente: mensaje de éxito y cooldown.
4. Repetir con una cuenta ya activa: el backend responde `409 ACCOUNT_ALREADY_VERIFIED` y la UI informa “La cuenta ya está activa. No es necesario reenviar la verificación.”
5. Repetir hasta superar el límite: `429 TOO_MANY_RESENDS` y mensaje de espera.

### Escenario 12 — Declaración inválida

Para forzar el error, modificar temporalmente el request en DevTools o probar con un oficio fuera de catálogo:

```json
{
  "code": "INVALID_DECLARATION",
  "message": "La declaración jurada debe ser aceptada.",
  "fields": [
    {
      "field": "declaration_accepted",
      "message": "Debe aceptar la declaración jurada para continuar."
    }
  ]
}
```

Esperado: mensaje en el checkbox de aceptación, sin perder los datos, con opción de corregir y reintentar. Para `trades[0]`, el mensaje debe aparecer asociado al selector de oficios.

### Escenario 13 — Error de red o 500

1. Detener el backend y presionar “Crear cuenta”.
2. Esperado: mensaje amigable, controles restablecidos y datos conservados.
3. Volver a levantar el backend y reintentar; no debe haber cuentas duplicadas por el intento fallido.

### Escenario 14 — Cliente con email y DNI

1. Ir a `/registro/cliente`.
2. Completar nombre, correo, contraseña y DNI (probar puntos, espacios y guiones; deben limpiarse).
3. Verificar que el request es `POST /api/v1/register` con `full_name`, `email`, `password` y `dni`.
4. Comprobar la respuesta `201` con solo `user_id` y `message`; no hay `access_token` ni `verification_required`.
5. Verificar que se muestra la confirmación de correo y que no se guarda sesión.
6. Probar `400 INVALID_DNI` y `409 DNI_ALREADY_REGISTERED` bajo el campo DNI.
7. Probar un correo duplicado: el cliente incluye `resend_verification` y la UI puede ofrecer reenvío.

### Escenario 15 — Cliente con Google

1. Tocar “Registrarme con Google” y completar el consentimiento.
2. Verificar que nombre y email se autocompletan desde el `id_token` y quedan de solo lectura; la foto no se muestra.
3. Confirmar que **no** se creó la cuenta ni se guardó sesión al tocar el botón.
4. Completar contraseña y DNI; el formulario completo es el único paso.
5. Enviar y verificar que el request es `POST /api/v1/register/google` con `id_token`, `dni` y `password`, sin nombre, email ni foto.
6. Comprobar que el `201` guarda `access_token`, muestra la cuenta activa y no muestra “Revisá tu correo”.
7. Probar `403 GOOGLE_INVALID_TOKEN`: conservar datos, anular el token, pedir un nuevo consentimiento y no crear cuenta ni sesión.
8. Probar `503 GOOGLE_NOT_CONFIGURED`: volver a email, desbloquear el correo y conservar el resto de los datos.
9. Confirmar que no aparece ninguna pantalla de “completar perfil”.

### Escenario 16 — Regresión del flujo compartido de verificación

1. Repetir la verificación de un cliente y comprobar que el copy neutro no rompe el flujo.
2. Comprobar que el 409 de cliente siga ofreciendo reenvío cuando `fields` incluye `resend_verification`.
3. Confirmar que `specs/01-registro-de-cuenta-para-cliente` no fue modificado y que los cambios de cliente están implementados según `client-deltas.md`.

### Escenario 17 — Confirmación en menos de 1 segundo (SC-005)

1. Con el backend y el frontend locales, completar 20 registros válidos con correos y DNI únicos.
2. En cada uno, medir con la pestaña Network/Performance el tiempo entre la respuesta `201` y la aparición de “Revisá tu correo”.
3. Registrar que al menos 19 de 20 (95%) confirmaciones aparecen en menos de 1 segundo.
4. Si no se alcanza el umbral, documentar el resultado y abrir una tarea de optimización antes de cerrar la feature.

---

## 4. Pruebas automatizadas

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

Cobertura esperada:
- `professionalRegistration.test.ts`: validaciones, DNI y texto exacto de la declaración.
- `dni.test.ts`: limpieza de separadores y letras, 7/8 dígitos válidos, 6/9 inválidos, ceros a la izquierda y ausencia de truncamiento.
- `googleIdentity.test.ts`: decodificación del payload, nombre/email y token malformado.
- `authErrorMessages.test.ts`: mapeo de errores y copy español, incluidos `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, `GOOGLE_INVALID_TOKEN`, `requiresGoogleReauth` y `GOOGLE_NOT_CONFIGURED`.
- `authService.test.ts`: `GET /api/v1/trades`, altas profesional/cliente con email y Google con `dni`, y payloads exactos.
- `useTradesCatalog.test.tsx`: carga, vacío, error y reintento.
- `RegisterPage.test.tsx`: selector de rol de la maqueta, alternancia cliente/profesional en la misma vista, botón “Volver” y accesos directos con rol preseleccionado.
- `ProfessionalRegisterPage.test.tsx`: pasos, sin request en paso 1, declaración exacta, envío único, éxito email sin sesión, éxito Google con `setAuthToken(access_token)`, “Volver” y doble clic.
- `ProfessionalRegisterPage.errors.test.tsx`: DNI inválido/duplicado, 409/reenvío, cuenta activa, token de Google vencido, Google no configurado, error de red, catálogo y reconciliación de oficios.
- `ProfessionalAccountStep.test.tsx` y `ProfessionalDeclarationStep.test.tsx`: “Datos de cuenta”, cinco indicadores, DNI con limpieza, nombre/email de solo lectura con Google, declaración exacta, aceptación y bloqueo del envío.
- `GoogleRegisterButton.test.tsx`: obtención del `id_token`, autocompletado, sin alta ni sesión, cancelación y renovación tras `expired`.
- `ClientRegisterForm.test.tsx` y `ClientRegisterPage.test.tsx`: DNI, Google con formulario completo, nombre/email de solo lectura, foto no renderizada, `access_token` solo tras el `201`, errores reales y ausencia de “completar perfil”.
- `ProfessionalVerificationNotice.test.tsx`: correo, reenvío, cuenta activa, variante Google y “Volver al inicio”.
- `Header.test.tsx` y `App.test.tsx`: “Crear cuenta” apunta a `/registro`, sin acceso “Soy profesional” en la barra superior, y las rutas existentes siguen funcionando.
- `PasswordRequirementList.test.tsx`: cinco indicadores, incluido el carácter especial separado del conjunto permitido.
- `TradeMultiSelect.test.tsx`: selección múltiple, máximo 8, deshabilitado de no seleccionados y accesibilidad básica.
- `VerifyAccountPage.test.tsx`: verificación, reenvío, copy neutro y `accessToken` obligatorio.
- Suites existentes de cliente: sin regresiones.

---

## 5. Criterios de aceptación rápidos

- [ ] `/registro` muestra el selector de rol y comparte la misma vista con `/registro/cliente` y `/registro/profesional`.
- [ ] `/registro/profesional` existe y es accesible desde el selector de rol y el header.
- [ ] El catálogo proviene de `GET /api/v1/trades` y tiene estados de carga/error/vacío.
- [ ] El paso 1 se titula “Datos de cuenta”, no crea cuentas ni envía datos de registro.
- [ ] El campo DNI limpia puntos, espacios, guiones y letras antes de validar y enviar.
- [ ] El DNI se valida con `^[0-9]{7,8}$`, conserva ceros a la izquierda y no trunca valores de 9 dígitos.
- [ ] El alta con email y con Google envía `dni` como string, en cliente y profesional.
- [ ] La declaración coincide exactamente con el texto del servidor.
- [ ] El request usa snake_case y no incluye el texto de la declaración.
- [ ] Tras un `201` de email no se llama a `setAuthToken` ni se persiste token.
- [ ] El botón de Google no crea cuenta ni sesión; solo autocompleta nombre y email de solo lectura.
- [ ] Con Google, contraseña y DNI son obligatorios y el payload no incluye nombre, email ni foto.
- [ ] El `201` de Google guarda `access_token` y muestra la cuenta activa, sin correo de verificación.
- [ ] `403 GOOGLE_INVALID_TOKEN` conserva todos los datos, anula el token y exige renovarlo.
- [ ] `503 GOOGLE_NOT_CONFIGURED` permite continuar con email sin perder datos.
- [ ] `INVALID_DNI` y `DNI_ALREADY_REGISTERED` se muestran bajo el campo DNI.
- [ ] No existe una pantalla de “completar perfil”.
- [ ] Los cinco indicadores de contraseña se muestran por separado.
- [ ] El 409 profesional con `fields: []` muestra reenvío secundario; el 409 de cliente usa `resend_verification`.
- [ ] `ACCOUNT_ALREADY_VERIFIED` informa cuenta activa.
- [ ] `/verificar-cuenta` guarda `accessToken` (obligatorio), usa copy neutro y conserva el CTA de éxito “Continuar a la aplicación”.
- [ ] El registro de clientes con email, Google y DNI funciona según `client-deltas.md`, sin modificar `specs/01-registro-de-cuenta-para-cliente`.
- [ ] La verificación manual de SC-005 alcanza al menos 19/20 confirmaciones en menos de 1 segundo.
- [ ] `npm run test`, `typecheck`, `lint` y `build` pasan.

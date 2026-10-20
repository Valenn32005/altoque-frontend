# Backend Contract — DNI y Google (cliente y profesional)

**Estado**: **sincronizado** el 2026-10-20. Ya no hay dependencia pendiente ni fase bloqueada.
**Fuentes de verdad**:
- `altoque_backend/specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` — v1.1.0.
- `altoque_backend/specs/02-registro-de-cuenta-para-profesional/contracts/registro-de-cuenta-para-profesional.openapi.yaml` — v1.1.0.

Este documento resume el contrato real, la nullabilidad y las diferencias entre cliente y profesional que el frontend debe respetar.

---

## 1. Reglas transversales

- Todos los endpoints son `application/json`; no hay `multipart/form-data`.
- Nombres JSON en snake_case, excepto `accessToken` en `POST /api/v1/verify`.
- IDs numéricos (`Long` → `number`).
- `message` del backend no es copy de usuario: el frontend traduce por `code`/`field`.
- `fields` puede ser `[]`, `null` o estar ausente:
  - `[]` en `409 EMAIL_ALREADY_REGISTERED` del alta profesional y en los ejemplos de verificación, reenvío y errores de Google;
  - `null` o ausente en algunos errores según el handler; el frontend debe tratar `[]`, `null` y ausencia de forma equivalente;
  - `[{ field, message }]` en validaciones, DNI, declaración y duplicados de DNI.
- `dni` es **string**, no número. Se preservan ceros a la izquierda y se envía solo con dígitos.
- Con Google, la identidad (nombre, email y foto) se deriva exclusivamente del `id_token`. El request no acepta `full_name`, `email` ni `profile_photo_url`.
- Las cuentas creadas con Google nacen **verificadas y activas**. No hay correo de verificación ni pantalla de “completar perfil”.
- Las cuentas creadas con email quedan pendientes hasta verificar el correo.

---

## 2. DNI

| Aspecto | Contrato real |
|---|---|
| Campo JSON | `dni` |
| Tipo | `string` |
| Patrón | `^[0-9]{7,8}$` — exactamente 7 u 8 dígitos ASCII |
| Separadores | No se aceptan puntos, espacios, guiones ni letras |
| Obligatoriedad | Sí, en cliente y profesional, con email y con Google |
| Unicidad | Global: cuenta o perfil |
| Persistencia | Backend; el frontend no la modela |
| Ausente o vacío | `400 VALIDATION_ERROR`, `fields: [{ field: 'dni', message: 'must not be blank' }]` |
| Formato inválido | `400 INVALID_DNI`, `fields: [{ field: 'dni', message: 'El DNI debe tener exactamente 7 u 8 dígitos' }]` |
| Duplicado | `409 DNI_ALREADY_REGISTERED`, `fields: [{ field: 'dni', message: 'El DNI ya está registrado' }]` |
| Declaración jurada | No participa del texto de la declaración |

### 2.1 Limpieza en el frontend

El contrato exige solo dígitos. La persona puede escribir o pegar `12.345.678`, `12 345 678` o `12-345-678`; el frontend **limpia antes de enviar**:

```ts
sanitizeDni(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}
```

- El valor mostrado y el enviado son el resultado de `sanitizeDni`.
- No se convierte a número: se preservan ceros a la izquierda.
- No se trunca silenciosamente un valor de 9 dígitos: se conserva y se muestra el error.
- Se valida con `^[0-9]{7,8}$` (no `\d`, que en JavaScript acepta dígitos Unicode).
- `maxLength={20}` permite pegar la representación formateada de un DNI de 9 dígitos (`123.456.789`) antes de limpiarla; un límite de 10 la truncaría a 8 dígitos y la convertiría silenciosamente en un valor válido. Una vez limpio, el máximo útil es 8 dígitos.
- La contraseña **no** se recorta ni se transforma.

---

## 3. Registro de Profesional con email

`POST /api/v1/register/professional` → `201`

```json
{
  "full_name": "Ana Pérez",
  "email": "ana@example.com",
  "password": "Password1#",
  "dni": "12345678",
  "trades": ["electricidad", "plomeria"],
  "declaration_accepted": true
}
```

```json
{
  "user_id": 101,
  "professional_id": 55,
  "email": "ana@example.com",
  "message": "Registro exitoso. Revisá tu correo para verificar la cuenta.",
  "verification_required": true
}
```

| HTTP | Código | `fields` | Cuándo |
|---:|---|---|---|
| 400 | `VALIDATION_ERROR` | campos | Falta `full_name`, `email`, `password` o `dni`; contraseña inválida. |
| 400 | `INVALID_DNI` | `dni` | DNI con formato distinto de 7 u 8 dígitos. |
| 400 | `INVALID_DECLARATION` | `declaration_accepted`, `trades`, `trades[i]` | Declaración no aceptada u oficio fuera del catálogo. |
| 409 | `EMAIL_ALREADY_REGISTERED` | `[]` | Email ya registrado. **No** incluye `resend_verification`. |
| 409 | `DNI_ALREADY_REGISTERED` | `dni` | DNI ya registrado. Si email y DNI existen, prevalece el email. |
| 500 | `INTERNAL_ERROR` | `null` | Error interno o fallo de envío de correo. |

El alta con email **no** devuelve token: la sesión se inicia al verificar el correo.

---

## 4. Registro de Profesional con Google

`POST /api/v1/register/professional/google` → `201`

```json
{
  "id_token": "<google-id-token>",
  "dni": "12345678",
  "password": "Password1#",
  "trades": ["electricidad", "plomeria"],
  "declaration_accepted": true
}
```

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

- `profile_photo_url` es **opcional y nullable**; el frontend no la renderiza.
- `verification_required` es siempre `false` (enum de un solo valor).
- `access_token` es obligatorio: el alta inicia sesión de inmediato.
- La cuenta y el perfil se crean en una única transacción atómica con DNI, contraseña BCrypt, oficios y declaración.

| HTTP | Código | `fields` | Cuándo |
|---:|---|---|---|
| 400 | `VALIDATION_ERROR` | campos | Falta `id_token`, `dni` o `password`; contraseña inválida; más de 8 oficios. |
| 400 | `INVALID_DNI` | `dni` | Formato de DNI. |
| 400 | `INVALID_DECLARATION` | `declaration_accepted`, `trades`, `trades[i]` | Declaración no aceptada u oficio inválido. |
| 403 | `GOOGLE_INVALID_TOKEN` | `[]` | `id_token` inválido, **vencido**, de otra audiencia/cliente o con email no verificado. |
| 409 | `EMAIL_ALREADY_REGISTERED` | `[]` | Email o identidad de Google ya registrados. No se vinculan cuentas. |
| 409 | `DNI_ALREADY_REGISTERED` | `dni` | DNI ya registrado. |
| 500 | `INTERNAL_ERROR` | `null` | Error interno. |
| 503 | `GOOGLE_NOT_CONFIGURED` | `[]` | `GOOGLE_CLIENT_ID` vacío o no configurado. |

### 4.1 Vencimiento del `id_token`

El backend **no** distingue token vencido de inválido: ambos son `403 GOOGLE_INVALID_TOKEN`, con `message: "Token de Google inválido"`. No hay `401`, `410` ni un código de expiración separado.

Tratamiento obligatorio en el frontend:

1. Conservar **todos** los datos: nombre/email derivados del token, contraseña, DNI, oficios, declaración aceptada y paso actual.
2. Mostrar: “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.”
3. Marcar el estado de Google como `expired` y exigir un `id_token` nuevo antes de reintentar el alta.
4. Al volver a tocar el botón, actualizar solo el `id_token` (y la identidad si cambió); no borrar contraseña, DNI, oficios ni aceptación.
5. No crear cuenta ni guardar sesión con el token vencido.

---

## 5. Deltas de cliente

### 5.1 Cliente con email — `POST /api/v1/register` → `201`

```json
{
  "full_name": "Martín Gómez",
  "email": "martin@example.com",
  "password": "Altoque#2026",
  "dni": "12345678"
}
```

```json
{
  "user_id": 201,
  "message": "Verification email sent"
}
```

| HTTP | Código | `fields` |
|---:|---|---|
| 400 | `VALIDATION_ERROR` / `INVALID_DNI` | campos / `dni` |
| 409 | `EMAIL_ALREADY_REGISTERED` | `[{ field: 'resend_verification', message: 'true' }]` |
| 409 | `DNI_ALREADY_REGISTERED` | `dni` |
| 500 | `INTERNAL_ERROR` | `null` |

La respuesta no incluye `email`, `access_token` ni `verification_required`. La cuenta queda pendiente de verificación.

### 5.2 Cliente con Google — `POST /api/v1/register/google` → `201`

```json
{
  "id_token": "<google-id-token>",
  "dni": "12345678",
  "password": "Altoque#2026"
}
```

```json
{
  "user_id": 202,
  "full_name": "Martín Gómez",
  "email": "martin@example.com",
  "profile_photo_url": "https://lh3.googleusercontent.com/...",
  "access_token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

| HTTP | Código | `fields` |
|---:|---|---|
| 400 | `VALIDATION_ERROR` / `INVALID_DNI` | campos / `dni` |
| 403 | `GOOGLE_INVALID_TOKEN` | `[]` |
| 409 | `EMAIL_ALREADY_REGISTERED` | `[{ field: 'resend_verification', message: 'true' }]` |
| 409 | `DNI_ALREADY_REGISTERED` | `dni` |
| 500 | `INTERNAL_ERROR` | `null` |
| 503 | `GOOGLE_NOT_CONFIGURED` | `[]` |

El 201 devuelve `access_token`: la cuenta nace verificada y la sesión se inicia al confirmar el formulario. El botón de Google **no** crea nada por sí solo.

---

## 6. Verificación y reenvío (compartidos)

| Endpoint | Éxito | Errores |
|---|---|---|
| `POST /api/v1/verify` `{ token }` | `200 { message, accessToken }` | `400 INVALID_TOKEN { fields: [] }`; `410 TOKEN_EXPIRED { fields: [] }` (vencido o ya usado); `500`. |
| `POST /api/v1/resend-verification` `{ email }` | `200 { message }` | `409 ACCOUNT_ALREADY_VERIFIED { fields: [] }`; `429 TOO_MANY_RESENDS { fields: [] }`; `500`. |

`accessToken` va en camelCase y es obligatorio en ambos contratos (cliente y profesional). El frontend inicia sesión al verificar.

---

## 7. Diferencias y discrepancias detectadas

| # | Punto | Contrato de cliente | Contrato de profesional | Decisión del frontend |
|---:|---|---|---|---|
| 1 | `maxLength` de email | 255 | 254 | Validar con 254 en ambos para no exceder el backend profesional; el cliente acepta hasta 255, así que 254 es seguro. |
| 2 | `full_name` | `maxLength: 255`, sin `minLength` | `minLength: 1`, `maxLength: 255` | Exigir `trim()` no vacío en ambos. |
| 3 | 409 de email | Incluye `resend_verification: 'true'` | `fields: []` | Cliente usa la marca; profesional ofrece reenvío secundario siempre. |
| 4 | Respuesta de alta con email | `{ user_id, message }` | `{ user_id, professional_id, email, message, verification_required: true }` | No compartir el tipo de respuesta entre roles. |
| 5 | Respuesta de alta con Google | `{ user_id, full_name, email, profile_photo_url?, access_token }` | Agrega `professional_id`, `message`, `verification_required: false` | Tipos separados. Ambos inician sesión con `access_token`. |
| 6 | Verificación de cuentas Google | Nace verificada | Nace verificada | No mostrar aviso de “revisá tu correo” para Google. |
| 7 | `accessToken` en verify | Obligatorio | Obligatorio | Sin discrepancia: guardar siempre al verificar; no inventar token. |
| 8 | Mensaje de 409 de email | “El email ya está registrado” | “Email already registered” | No renderizar `message`; usar copy propio. |
| 9 | `profile_photo_url` | Opcional y nullable | Opcional y nullable | No renderizar; no enviar como campo. |
| 10 | `id_token` vencido | `403 GOOGLE_INVALID_TOKEN` | `403 GOOGLE_INVALID_TOKEN` | Mismo tratamiento: conservar datos y pedir nuevo token. |
| 11 | Normalización de email | El contrato no la declara | Trim + minúsculas | Normalizar en el frontend en ambos roles; el backend profesional lo garantiza. |
| 12 | Nombre con Google | Se deriva del token | Se deriva del token | **No editable**: el request no acepta `full_name`. La declaración mostrada usa el nombre del token. |
| 13 | `fields` en errores sin campo | Ejemplos con `[]` | Ejemplos con `[]` | El schema admite `[]`, `null` o ausencia; el handler actual puede devolver `null` en `GOOGLE_INVALID_TOKEN`, `GOOGLE_NOT_CONFIGURED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `ACCOUNT_ALREADY_VERIFIED`, `TOO_MANY_RESENDS` y `INTERNAL_ERROR`. El frontend trata ambos como “sin errores por campo”. |

> La discrepancia 12 corrige una suposición anterior: el contrato real no permite editar el nombre en el alta con Google. Si se permitiera, el texto de la declaración mostrado no coincidiría con el que genera el servidor.

---

## 8. Preguntas anteriores, resueltas

1. ¿El campo se llama `dni` y es string? **Sí.**
2. ¿Es obligatorio en cliente y profesional, con email y Google? **Sí.**
3. ¿La validación es 7 u 8 dígitos sin puntos? **Sí, `^[0-9]{7,8}$`.**
4. ¿Es único y con qué respuesta? **Sí, `409 DNI_ALREADY_REGISTERED` con `fields: [{ field: 'dni' }]`.**
5. ¿Dónde se persiste? **En la cuenta/perfil según el backend; el frontend no lo modela.**
6. ¿Forma parte de la declaración? **No.**
7. ¿El alta con Google lo exige? **Sí.**
8. ¿La cuenta con Google requiere verificación? **No: nace verificada y activa.**
9. ¿El alta con Google inicia sesión? **Sí: devuelve `access_token`.**
10. ¿Qué pasa si el email de Google ya existe? **`409 EMAIL_ALREADY_REGISTERED`; no se vinculan cuentas.**
11. ¿Cómo se concilia el nombre editable con el token? **No se edita: el nombre sale del `id_token`.**
12. ¿Qué código tiene el token vencido? **`403 GOOGLE_INVALID_TOKEN`; no hay código separado.**

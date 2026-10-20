# Data Model: Registro de Profesionales en Frontend

**Feature**: `02-registro-de-cuenta-para-profesional`
**Fuente de verdad**: `altoque_backend` — `specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` v1.1.0 y `specs/02-registro-de-cuenta-para-profesional/contracts/registro-de-cuenta-para-profesional.openapi.yaml` v1.1.0.
**Alcance**: modelo de datos del frontend, estado del flujo, validaciones y transiciones. No define persistencia propia.

---

## 1. DTOs de la API

### 1.1 `Trade` — `GET /api/v1/trades` → `200`

| Campo | Tipo | Obligatorio | Nullable | Descripción |
|---|---|:---:|:---:|---|
| `code` | `string` | Sí | No | Código estable del oficio, por ejemplo `electricidad`. |
| `name` | `string` | Sí | No | Nombre visible, por ejemplo `Electricidad`. |

La respuesta es un array plano. Solo incluye oficios activos y llega ordenada por nombre. El contrato enumera ocho códigos (`plomeria`, `electricidad`, `gas`, `pintura`, `carpinteria`, `albanileria`, `cerrajeria`, `aire_acondicionado`), pero la UI no los hardcodea: usa la respuesta.

**Error**: `500 INTERNAL_ERROR` con `fields: []` o `null`.

### 1.2 `ProfessionalRegisterRequest` — `POST /api/v1/register/professional` → `201`

| Campo | Tipo | Obligatorio | Nullable | Regla |
|---|---|:---:|:---:|---|
| `full_name` | `string` | Sí | No | `trim()` no vacío; 1–255. |
| `email` | `string` | Sí | No | Formato email; máximo 254; se envía recortado y en minúsculas. El backend también lo normaliza. |
| `password` | `string` | Sí | No | 8–20; mayúscula, minúscula y `/ # $ %`; solo `[A-Za-z0-9/#$%]`. No se recorta. |
| `dni` | `string` | Sí | No | `^[0-9]{7,8}$`; solo dígitos; único globalmente. El frontend lo limpia antes de enviar. |
| `trades` | `string[]` | Sí | No | 1–8 códigos únicos del catálogo. |
| `declaration_accepted` | `boolean` | Sí | No | Debe ser exactamente `true`; el frontend no envía el texto. |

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

### 1.3 `ProfessionalRegisterResponse` — `201` (email)

| Campo | Tipo | Obligatorio | Nullable | Descripción |
|---|---|:---:|:---:|---|
| `user_id` | `number` | Sí | No | ID de la cuenta creada. |
| `professional_id` | `number` | Sí | No | ID del perfil profesional. |
| `email` | `string` | Sí | No | Correo normalizado registrado. |
| `message` | `string` | Sí | No | Mensaje del servidor; no se usa como copy principal. |
| `verification_required` | `true` | Sí | No | La cuenta queda pendiente de verificación. |

El alta con email **no** devuelve token de sesión. El frontend no guarda `authToken` en este paso.

### 1.4 `ProfessionalGoogleRegisterRequest` — `POST /api/v1/register/professional/google` → `201`

| Campo | Tipo | Obligatorio | Nullable | Regla |
|---|---|:---:|:---:|---|
| `id_token` | `string` | Sí | No | `minLength: 1`; el backend lo verifica y exige email verificado. |
| `dni` | `string` | Sí | No | `^[0-9]{7,8}$`; único globalmente. |
| `password` | `string` | Sí | No | Obligatoria también con Google; misma política. |
| `trades` | `string[]` | Sí | No | 1–8 códigos únicos del catálogo. |
| `declaration_accepted` | `boolean` | Sí | No | Debe ser `true`. |

No se aceptan `full_name`, `email` ni `profile_photo_url`: la identidad se deriva del `id_token`.

```json
{
  "id_token": "<google-id-token>",
  "dni": "12345678",
  "password": "Password1#",
  "trades": ["electricidad", "plomeria"],
  "declaration_accepted": true
}
```

### 1.5 `ProfessionalGoogleRegisterResponse` — `201`

| Campo | Tipo | Obligatorio | Nullable | Descripción |
|---|---|:---:|:---:|---|
| `user_id` | `number` | Sí | No | ID de la cuenta. |
| `professional_id` | `number` | Sí | No | ID del perfil. |
| `full_name` | `string` | Sí | No | Nombre derivado del `id_token`. |
| `email` | `string` | Sí | No | Email derivado del `id_token` y verificado. |
| `profile_photo_url` | `string` | No | **Sí** | Foto de Google; el frontend no la renderiza. |
| `access_token` | `string` | Sí | No | Token de sesión; se guarda con `setAuthToken`. |
| `message` | `string` | Sí | No | Mensaje del servidor. |
| `verification_required` | `false` | Sí | No | La cuenta nace verificada y activa. |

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

### 1.6 DTOs de cliente (delta)

#### `RegisterClientRequest` — `POST /api/v1/register` → `201`

| Campo | Tipo | Obligatorio | Nullable | Regla |
|---|---|:---:|:---:|---|
| `full_name` | `string` | Sí | No | Máximo 255. |
| `email` | `string` | Sí | No | Formato email; máximo 255 en el contrato de cliente. El frontend usa 254. |
| `password` | `string` | Sí | No | Misma política. |
| `dni` | `string` | Sí | No | `^[0-9]{7,8}$`; único. |

Respuesta `201`:

```json
{ "user_id": 201, "message": "Verification email sent" }
```

No incluye `email`, `access_token` ni `verification_required`. La cuenta queda pendiente.

#### `RegisterGoogleRequest` — `POST /api/v1/register/google` → `201`

| Campo | Tipo | Obligatorio | Nullable |
|---|---|:---:|:---:|
| `id_token` | `string` | Sí | No |
| `dni` | `string` | Sí | No |
| `password` | `string` | Sí | No |

Respuesta `201`:

| Campo | Tipo | Obligatorio | Nullable |
|---|---|:---:|:---:|
| `user_id` | `number` | Sí | No |
| `full_name` | `string` | Sí | No |
| `email` | `string` | Sí | No |
| `profile_photo_url` | `string` | No | **Sí** |
| `access_token` | `string` | Sí | No |

La cuenta nace verificada y activa. El botón de Google no crea nada por sí solo.

### 1.7 Verificación — `POST /api/v1/verify` → `200`

| DTO | Campo | Tipo | Obligatorio | Notas |
|---|---|---|:---:|---|
| `VerifyEmailRequest` | `token` | `string` | Sí | Token del query param `?token=`. |
| `VerifyEmailResponse` | `message` | `string` | Sí | Mensaje del backend. |
| `VerifyEmailResponse` | `accessToken` | `string` | Sí | **camelCase exacto**. Obligatorio en ambos roles; se guarda siempre al verificar. |

Errores: `400 INVALID_TOKEN`, `410 TOKEN_EXPIRED` (vencido o ya usado), `500`.

### 1.8 Reenvío — `POST /api/v1/resend-verification` → `200`

| DTO | Campo | Tipo | Obligatorio | Notas |
|---|---|---|:---:|---|
| `ResendVerificationRequest` | `email` | `string` | Sí | Correo de la cuenta. |
| `ResendVerificationResponse` | `message` | `string` | Sí | Respuesta genérica; no revela existencia. |

Errores: `409 ACCOUNT_ALREADY_VERIFIED`, `429 TOO_MANY_RESENDS`, `500`.

### 1.9 Error — forma común

```ts
interface ApiFieldError {
  field: string;
  message: string;
}

interface ApiErrorResponse {
  code: AuthErrorCode | string;
  message: string;
  /** [] en el 409 profesional y en ejemplos sin campo; null o ausente también. */
  fields?: ApiFieldError[] | null;
}
```

`fields` puede ser:
- `[]` en `409 EMAIL_ALREADY_REGISTERED` de profesional y en los ejemplos de verificación, reenvío y errores de Google;
- `null` o ausente en algunos errores; el frontend lo trata igual que `[]`;
- `[{ field, message }]` en validaciones, DNI, declaración y duplicados.

El frontend normaliza `undefined` a `null` y no asume la marca `resend_verification` fuera del flujo de cliente.

---

## 2. Tipos internos del flujo

```ts
type ProfessionalRegistrationStep = 1 | 2;
type ProfessionalRegistrationMethod = 'email' | 'google';

interface ProfessionalAccountValues {
  full_name: string;
  email: string;
  password: string;
  /** Solo dígitos; el input aplica sanitizeDni. */
  dni: string;
}

interface GoogleIdentity {
  /** Nombre derivado del id_token; se muestra, no se edita. */
  full_name: string;
  /** Email derivado del id_token; se muestra, no se edita. */
  email: string;
  /** La foto no se almacena ni se renderiza. */
}

type GoogleStatus =
  | 'idle'
  | 'authorizing'
  | 'ready'
  | 'expired'      // 403 GOOGLE_INVALID_TOKEN: hace falta un id_token nuevo
  | 'unavailable'  // 503 GOOGLE_NOT_CONFIGURED o script no disponible
  | 'error';

interface GoogleAuthState {
  status: GoogleStatus;
  /** null cuando el token venció o todavía no se obtuvo. */
  idToken: string | null;
  identity: GoogleIdentity | null;
  /** true con Google: nombre y email de solo lectura. */
  identityLocked: boolean;
  error: string | null;
}

type ProfessionalField =
  | 'full_name'
  | 'email'
  | 'password'
  | 'dni'
  | 'trades'
  | 'declaration_accepted';

type ProfessionalFieldErrors = Partial<Record<ProfessionalField, string>>;

type TradesCatalogStatus = 'loading' | 'success' | 'empty' | 'error';

interface TradesCatalogState {
  status: TradesCatalogStatus;
  trades: Trade[];
  error: string | null;
}

type ResendFeedback = {
  type: 'ok' | 'error' | 'info';
  message: string;
} | null;
```

### 2.1 Estado de la página

| Campo | Tipo | Inicial | Descripción |
|---|---|---|---|
| `step` | `1 \| 2` | `1` | Paso visible. |
| `method` | `'email' \| 'google'` | `'email'` | Método de alta elegido. No crea cuenta por sí solo. |
| `values` | `ProfessionalAccountValues` | vacíos | Nombre, correo, contraseña y DNI. |
| `google` | `GoogleAuthState` | `idle` | Token, identidad derivada y bloqueo de nombre/email. No guarda foto. |
| `selectedCodes` | `string[]` | `[]` | Códigos seleccionados en orden de elección. |
| `declarationAccepted` | `boolean` | `false` | Checkbox del paso 2. |
| `fieldErrors` | `ProfessionalFieldErrors` | `{}` | Errores locales y del servidor por campo. |
| `formError` | `string \| null` | `null` | Error general del servidor, de red o de Google. |
| `isSubmitting` | `boolean` | `false` | Solicitud de registro en curso. |
| `isResending` | `boolean` | `false` | Reenvío en curso. |
| `resendCooldown` | `number` | `0` | Segundos restantes para otro reenvío. |
| `resendFeedback` | `ResendFeedback` | `null` | Resultado del reenvío. |
| `registeredEmail` | `string \| null` | `null` | Si tiene valor, se muestra la confirmación de email pendiente. |
| `activeAccount` | `boolean` | `false` | Si es `true`, se muestra la pantalla de cuenta activa (Google). |

No existe un estado de “completar perfil”. El formulario completo es el único paso de captura antes del alta.

`selectedCodes` conserva el orden de selección para que el texto de la declaración coincida con el orden de `trades` enviado al backend.

### 2.2 Identidad derivada del `id_token`

El contrato no expone un endpoint para “leer” el token: el frontend decodifica el payload del JWT **sin validar la firma**, solo para mostrar nombre y email.

```ts
function decodeGoogleIdToken(idToken: string): GoogleIdentity | null {
  const payload = idToken.split('.')[1];
  if (!payload) return null;
  const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
  const claims = JSON.parse(json) as {
    name?: string;
    email?: string;
    given_name?: string;
    family_name?: string;
    picture?: string;
  };
  const fullName =
    claims.name?.trim() ||
    [claims.given_name, claims.family_name].filter(Boolean).join(' ').trim();
  const email = claims.email?.trim().toLowerCase();
  if (!fullName || !email) return null;
  return { full_name: fullName, email };
}
```

- `picture` se ignora: no se guarda ni se renderiza.
- El valor decodificado **no es dato de confianza**: el backend verifica el token y deriva la identidad real.
- Si el payload no se puede decodificar o no trae nombre/email, se muestra un error de Google y no se avanza.

### 2.3 Reglas del estado con Google

- Al tocar “Registrarme con Google” se pasa a `authorizing`; al recibir el `id_token`, a `ready`.
- En `ready`, `values.full_name` y `values.email` se autocompletan desde `google.identity`, `identityLocked = true` y `method = 'google'`.
- **No se crea cuenta, no se llama al alta y no se guarda sesión** al pasar a `ready`.
- Nombre y email son de solo lectura. La foto no se guarda ni se renderiza.
- Si Google se cancela, falla o no está configurado, se vuelve a `idle`/`error`/`unavailable` conservando los datos previos y sin crear cuenta.
- La contraseña, el DNI y, en profesional, los oficios y la declaración **no** se autocompletan: la persona debe completarlos.
- Al enviar, el payload de Google usa `google.idToken` + `values.dni` + `values.password` (+ `trades` y `declaration_accepted`); no usa `values.full_name` ni `values.email` como datos de confianza.
- Si el backend responde `403 GOOGLE_INVALID_TOKEN`, se pasa a `expired`, se anula `idToken` y se conserva `identity` para seguir mostrando los campos. No se puede reenviar el alta hasta obtener un token nuevo.
- Al reintentar con Google en `expired`, se reemplaza `idToken` y, si cambió, `identity`; no se tocan contraseña, DNI, oficios ni aceptación.

---

## 3. Validaciones de cliente

| Campo | Regla | Mensaje de cliente |
|---|---|---|
| `full_name` | `trim()` no vacío; longitud ≤ 255 | “Ingresá tu nombre completo.” / “El nombre no puede superar los 255 caracteres.” |
| `email` | Regex de correo; longitud ≤ 254; `trim().toLowerCase()` | “Ingresá un correo electrónico válido.” / “El correo no puede superar los 254 caracteres.” |
| `password` | 8–20; ≥1 mayúscula; ≥1 minúscula; ≥1 de `/ # $ %`; solo `[A-Za-z0-9/#$%]` | Mensajes específicos por regla. `PasswordRequirementList` muestra cinco indicadores separados: longitud, mayúscula, minúscula, carácter especial y conjunto de caracteres permitidos. |
| `dni` | `sanitizeDni` + `^[0-9]{7,8}$` | “Ingresá tu DNI.” / “El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.” |
| `trades` | 1–8; códigos del catálogo; sin duplicados | “Elegí al menos un oficio.” / “Podés elegir hasta 8 oficios.” |
| `declaration_accepted` | Debe ser `true` | “Debés aceptar la declaración jurada para crear tu cuenta.” |

### 3.1 DNI: limpieza y validación

```ts
function sanitizeDni(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

function validateDni(value: string): string {
  const clean = sanitizeDni(value);
  if (!clean) return 'Ingresá tu DNI.';
  return /^[0-9]{7,8}$/.test(clean)
    ? ''
    : 'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.';
}

function normalizeDni(raw: string): string {
  return sanitizeDni(raw);
}
```

- El input usa `inputMode="numeric"`, `autoComplete="off"` y `maxLength={20}`. El límite debe permitir pegar la representación formateada de un DNI de 9 dígitos (`123.456.789`) sin truncarla antes de `sanitizeDni`.
- Se limpia en `onChange` y `onPaste`, antes de guardar en el estado y antes de enviar.
- No se convierte a `number`: `"0123456"` sigue siendo `"0123456"`.
- Un valor de 9 dígitos no se trunca, incluido el pegado con separadores; se conserva y se muestra el error.
- La contraseña **no** se recorta ni se transforma.

Con Google, las reglas adicionales son:

- nombre y email se autocompletan y se muestran de solo lectura;
- la contraseña y el DNI siguen siendo obligatorios y se validan con las mismas reglas;
- en profesional, los oficios y la declaración siguen siendo obligatorios;
- no hay campos opcionales ni una pantalla posterior de “completar perfil”.

Orden de validación al continuar (“Datos de cuenta”): nombre → correo (si no está bloqueado) → contraseña → DNI → oficios. El catálogo debe estar en estado `success` y con al menos un oficio.

Orden de validación al confirmar (paso 2): aceptación → oficios no vacíos → datos de cuenta ya validados → token de Google vigente (`google.status !== 'expired'`). Si hay un error de servidor asociado a un campo de cuenta, se muestra y se ofrece “Corregir datos”.

---

## 4. Declaración jurada

### 4.1 Composición

```ts
function buildDeclarationText(fullName: string, trades: Trade[]): string {
  const name = fullName.trim();
  const tradeNames = trades.map((trade) => trade.name).join(', ');
  return `Yo, ${name}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: ${tradeNames}.`;
}
```

Ejemplos:

```text
Yo, Ana Pérez, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: Electricidad.
```

```text
Yo, Carlos Gómez, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: Plomería, Gas.
```

### 4.2 Invariantes

- En email, el nombre usado es el recortado, tal como se envía en `full_name`.
- En Google, el nombre usado es el derivado del `id_token` y mostrado de solo lectura. El backend genera la declaración con ese mismo nombre.
- Los nombres de oficios provienen de `Trade.name`, no del código.
- El orden es el de `selectedCodes` (y el de `trades` en el request).
- Se usa coma y espacio como separador.
- El texto termina en punto.
- El texto solo se muestra; nunca se envía.
- Una única aceptación aplica a todos los oficios.

---

## 5. Catálogo de oficios

### 5.1 Estados

| Estado | Causa | UI |
|---|---|---|
| `loading` | Solicitud en curso | Selector deshabilitado, texto “Cargando oficios…”. |
| `success` | Array con al menos un oficio | Selector habilitado con checkboxes. |
| `empty` | Array vacío | Aviso “No hay oficios disponibles.”; no permite continuar. |
| `error` | Error de red o 500 | Aviso con “Reintentar”; no permite continuar. |

### 5.2 Reglas de selección

- Solo se puede seleccionar desde los checkboxes del catálogo.
- No existe campo de texto libre.
- Máximo 8 seleccionados. Al llegar a 8, los no seleccionados se deshabilitan.
- Se puede deseleccionar.
- Si el catálogo se recarga y un código seleccionado desaparece, se elimina de `selectedCodes` y se muestra el error correspondiente.
- No se permiten duplicados.

---

## 6. Transiciones de estado

```mermaid
stateDiagram-v2
    [*] --> CargandoCatalogo

    state CargandoCatalogo {
        [*] --> Loading
        Loading --> Success: 200 con oficios
        Loading --> Empty: 200 []
        Loading --> Error: red/500
        Error --> Loading: Reintentar
        Empty --> Loading: Reintentar
    }

    CargandoCatalogo --> Paso1: catálogo success
    Paso1 --> Paso1: error local de nombre/correo/contraseña/DNI/oficios
    Paso1 --> AutorizandoGoogle: Registrarme con Google
    AutorizandoGoogle --> Paso1: id_token + autocompletar nombre/email (sin cuenta ni sesión)
    AutorizandoGoogle --> Paso1: cancelar / script no disponible / no configurado (sin cuenta ni sesión)
    Paso1 --> Paso2: Continuar con formulario completo (sin request)
    Paso2 --> Paso1: Volver (conserva datos)
    Paso2 --> Enviando: Crear cuenta con declaración aceptada
    Paso2 --> Paso2: Error de validación / declaración / DNI

    Enviando --> ConfirmacionEmail: 201 email (verification_required: true)
    Enviando --> CuentaActivaGoogle: 201 Google (access_token, verification_required: false)
    Enviando --> Paso2: 400 / 409 / 500 / red
    Enviando --> TokenGoogleVencido: 403 GOOGLE_INVALID_TOKEN

    state TokenGoogleVencido {
        [*] --> DatosConservados
        DatosConservados --> AutorizandoGoogle: Volver a tocar Google
        AutorizandoGoogle --> Paso2: id_token nuevo (reintentar sin perder datos)
    }

    state ConfirmacionEmail {
        [*] --> PendienteVerificacion
        PendienteVerificacion --> Reenviando: Reenviar verificación
        Reenviando --> PendienteVerificacion: 200
        Reenviando --> CuentaActiva: 409 ACCOUNT_ALREADY_VERIFIED
        Reenviando --> PendienteVerificacion: 429 / red
    }

    state CuentaActivaGoogle {
        [*] --> SesionIniciada
        SesionIniciada --> Inicio: Continuar a la aplicación
    }

    ConfirmacionEmail --> VerificandoEnlace: El usuario abre el enlace
    VerificandoEnlace --> SesionActiva: 200 accessToken
    VerificandoEnlace --> EnlaceInvalido: 400 / 410
    EnlaceInvalido --> Reenviando: Reenviar
```

No hay transición a una pantalla de “completar perfil”. Después de un alta exitosa solo existe el resultado (verificación pendiente para email o cuenta activa para Google) o el retorno al formulario con error.

La misma secuencia aplica al cliente en su flujo de Google, con la diferencia de que no hay oficios ni declaración: el formulario completo es nombre, email de solo lectura, contraseña y DNI. Ver `client-deltas.md`.

### 6.1 Estados de error del registro

| Situación | Estado de UI | Acción ofrecida |
|---|---|---|
| Error local de “Datos de cuenta” | Errores bajo los campos; permanece en “Datos de cuenta” | Corregir y reintentar. |
| DNI inválido (`400 INVALID_DNI` o validación local) | Error bajo `dni`; permanece en “Datos de cuenta” | Corregir y reintentar. |
| DNI ausente (`400 VALIDATION_ERROR`) | Error bajo `dni`; permanece en “Datos de cuenta” | Completar el DNI. |
| DNI ya registrado (`409 DNI_ALREADY_REGISTERED`) | Error bajo `dni`; permanece en “Datos de cuenta” | Corregir el DNI; no crear cuenta. |
| Google cancelado / script no disponible | Aviso informativo en el paso 1; datos conservados; sin cuenta ni sesión | Reintentar con Google o continuar con email. |
| `403 GOOGLE_INVALID_TOKEN` | Aviso en el paso actual; datos conservados; `google.status = 'expired'` | Volver a tocar Google; no reenviar el token viejo. |
| `503 GOOGLE_NOT_CONFIGURED` | Aviso; se vuelve a email y se desbloquea el correo | Continuar con email; datos conservados. |
| `400 VALIDATION_ERROR` con campos de cuenta | Errores por campo; permanece en paso 2 | “Corregir datos” vuelve al paso 1. |
| `400 INVALID_DECLARATION` | Error en oficios o aceptación; permanece en paso 2 | Corregir y reintentar. |
| `409 EMAIL_ALREADY_REGISTERED` | Error principal de correo; permanece en paso 2 | “Corregir correo” y reenvío secundario. |
| `500 INTERNAL_ERROR` / red | Error general; controles restablecidos | Reintentar. |
| Solicitud en curso | Botones deshabilitados | Esperar. |

### 6.2 Contrato de mapeo de errores

`mapProfessionalRegistrationError(error: unknown)` devuelve:

```ts
interface ProfessionalRegistrationErrorMapping {
  fieldErrors: ProfessionalRegistrationFieldErrors;
  formError: string | null;
  code: AuthErrorCode | string | null;
  status: number | null;
  isDuplicateEmail: boolean;
  isDuplicateDni: boolean;
  isGoogleTokenInvalid: boolean;
  requiresGoogleReauth: boolean;
  isGoogleNotConfigured: boolean;
}
```

El flujo de cliente usa `mapClientRegistrationError(error: unknown)`, con el mismo shape y `ClientRegistrationFieldErrors` (`full_name`, `email`, `password`, `dni`). Ambos mapeos están declarados en `contracts/error-mapping.ts`.

- `fieldErrors` usa los campos `full_name`, `email`, `password`, `dni`, `trades` y `declaration_accepted` en profesional, y `full_name`, `email`, `password` y `dni` en cliente.
- `formError` contiene errores generales, de red o de servidor sin campo asociado.
- `isDuplicateEmail` es `true` para `409 EMAIL_ALREADY_REGISTERED`, incluso con `fields: []`.
- `isDuplicateDni` es `true` para `409 DNI_ALREADY_REGISTERED`; el error también se asocia a `dni`.
- `isGoogleTokenInvalid` y `requiresGoogleReauth` son `true` para `403 GOOGLE_INVALID_TOKEN`.
- `isGoogleNotConfigured` es `true` para `503 GOOGLE_NOT_CONFIGURED`.
- La utilidad no lanza excepciones y nunca devuelve mensajes técnicos en inglés.
- La firma completa está en `contracts/error-mapping.ts`.

---

## 7. Reenvío de verificación

| Resultado | Código HTTP | UI |
|---|---|---|
| Éxito | `200` | “Te enviamos un nuevo correo de verificación…”; cooldown 30 s. |
| Cuenta ya activa | `409 ACCOUNT_ALREADY_VERIFIED` | “La cuenta ya está activa. No es necesario reenviar la verificación.” |
| Límite | `429 TOO_MANY_RESENDS` | “Alcanzaste el límite de reenvíos…”. |
| Red/500 | Sin respuesta / 500 | Mensaje amigable y reintento. |

El reenvío requiere un correo válido. En la confirmación se usa el correo devuelto por el registro; en el 409 se usa el correo ingresado en el paso 1. El mismo tratamiento de `ACCOUNT_ALREADY_VERIFIED`, `TOO_MANY_RESENDS` y error de red aplica al reenvío de `/verificar-cuenta`.

> El reenvío aplica solo a cuentas creadas con email. Las cuentas creadas con Google no requieren verificación y no muestran esta acción.

---

## 8. Verificación de cuenta

| Resultado | HTTP/código | UI |
|---|---|---|
| Token válido | `200` con `accessToken` | Guardar `authToken`, mostrar “¡Cuenta verificada!” y copy neutro. |
| Token inexistente | `400 INVALID_TOKEN` | “No pudimos verificar tu cuenta” y “El enlace de verificación no es válido.”; ofrecer reenvío. |
| Token vencido o usado | `410 TOKEN_EXPIRED` | “Este enlace ya no es válido”; ofrecer reenvío. |
| Sin token | — | “El enlace no incluye un token de verificación.” |
| Red/500 | — | Mensaje amigable; ofrecer reenvío. |

La pantalla es compartida por clientes y profesionales. El copy no debe mencionar el rol ni acciones exclusivas de cliente. Las cuentas creadas con Google no pasan por esta pantalla.

---

## 9. DNI y Google: contrato real

| Elemento | Contrato | Regla de implementación |
|---|---|---|
| `dni` | `string`, `^[0-9]{7,8}$`, obligatorio en email y Google, único globalmente. | Limpiar a solo dígitos, validar 7 u 8, enviar como string. |
| DNI ausente | `400 VALIDATION_ERROR`, `field: dni`. | Error bajo el campo; no enviar. |
| DNI inválido | `400 INVALID_DNI`, `field: dni`. | Error bajo el campo; no crear cuenta. |
| DNI duplicado | `409 DNI_ALREADY_REGISTERED`, `field: dni`. | Error bajo el campo; no crear cuenta. |
| Google profesional | `POST /api/v1/register/professional/google`, request `id_token` + `dni` + `password` + `trades` + `declaration_accepted`. | Implementar con el formulario completo; el botón no crea cuenta. |
| Respuesta Google profesional | `201` con `user_id`, `professional_id`, `full_name`, `email`, `profile_photo_url?`, `access_token`, `message`, `verification_required: false`. | Guardar `access_token`; mostrar cuenta activa. |
| Google cliente | `POST /api/v1/register/google`, request `id_token` + `dni` + `password`. | Migrar el flujo actual; el botón no crea cuenta ni sesión. |
| Respuesta Google cliente | `201` con `user_id`, `full_name`, `email`, `profile_photo_url?`, `access_token`. | Guardar `access_token`; mostrar cuenta activa. |
| Token Google vencido | `403 GOOGLE_INVALID_TOKEN`. | Conservar datos, pedir nuevo token, no crear cuenta ni sesión. |
| Google no configurado | `503 GOOGLE_NOT_CONFIGURED`. | Ofrecer email; desbloquear correo; conservar datos. |
| Verificación por correo | Solo cuentas con email. | No mostrar aviso de verificación para Google. |

- El DNI no participa del texto de la declaración jurada.
- El nombre y el email de Google no se envían como datos de confianza.
- Los cambios de cliente están en `client-deltas.md`; no se modifica `specs/01-registro-de-cuenta-para-cliente`.
- El detalle de endpoints, nullabilidad y discrepancias está en `contracts/backend-contract.md`.

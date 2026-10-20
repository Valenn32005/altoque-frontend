# Research: Registro de Profesionales en Frontend

**Fecha**: 2026-10-20
**Contrato**: sincronizado con `altoque_backend` — `specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` v1.1.0 y `specs/02-registro-de-cuenta-para-profesional/contracts/registro-de-cuenta-para-profesional.openapi.yaml` v1.1.0.
**Referencia visual obligatoria**: `docs/ui-reference/AlToque_flujo_completo_v2.html`.

Este documento consolida las decisiones técnicas para implementar el registro de Profesionales en el frontend, reutilizando la infraestructura de autenticación de clientes.

---

## 1. Hallazgos verificados en el backend

| Elemento | Hallazgo real |
|---|---|
| Registro profesional email | `POST /api/v1/register/professional` responde `201` con `user_id`, `professional_id`, `email`, `message`, `verification_required: true`. |
| Request profesional email | `full_name`, `email`, `password`, `dni`, `trades: string[]`, `declaration_accepted: true`; snake_case exacto. |
| Registro profesional Google | `POST /api/v1/register/professional/google` responde `201` con `user_id`, `professional_id`, `full_name`, `email`, `profile_photo_url?`, `access_token`, `message`, `verification_required: false`. |
| Request profesional Google | `id_token`, `dni`, `password`, `trades`, `declaration_accepted: true`. No acepta nombre, email ni foto. |
| Registro cliente email | `POST /api/v1/register` recibe `full_name`, `email`, `password`, `dni` y responde `201` con `user_id` y `message`. |
| Registro cliente Google | `POST /api/v1/register/google` recibe `id_token`, `dni`, `password` y responde `201` con `user_id`, `full_name`, `email`, `profile_photo_url?`, `access_token`. |
| Texto de declaración | Lo genera `DeclarationValidator` a partir del nombre de la cuenta y los oficios; el frontend no lo envía. |
| Catálogo | `GET /api/v1/trades` es público y devuelve `TradeResponse[]` con `code` y `name`, solo activos. |
| Límites | Nombre máx. 255; correo máx. 254 en profesional y 255 en cliente; contraseña 8–20 con mayúscula, minúscula y `/ # $ %`; oficios 1–8; DNI `^[0-9]{7,8}$`. |
| DNI | Obligatorio, string, único globalmente. Ausente → `400 VALIDATION_ERROR`; formato → `400 INVALID_DNI`; duplicado → `409 DNI_ALREADY_REGISTERED`. |
| Declaración | `declaration_accepted` es obligatorio; si falta, `VALIDATION_ERROR`; si es `false`, `INVALID_DECLARATION`. |
| Conflicto profesional | `409 EMAIL_ALREADY_REGISTERED` con `fields: []` y sin `resend_verification`. |
| Conflicto cliente | `409 EMAIL_ALREADY_REGISTERED` con `fields: [{ field: 'resend_verification', message: 'true' }]`. |
| Google inválido/vencido | `403 GOOGLE_INVALID_TOKEN`; no hay código separado para expiración. |
| Google no configurado | `503 GOOGLE_NOT_CONFIGURED`. |
| Verificación | `POST /api/v1/verify` request `{ token }`; response `{ message, accessToken }` en camelCase. |
| Token usado/vencido | `410 TOKEN_EXPIRED`; el backend no distingue usado de vencido en la respuesta. |
| Reenvío | `POST /api/v1/resend-verification` request `{ email }`; response `{ message }`; `409 ACCOUNT_ALREADY_VERIFIED`, `429 TOO_MANY_RESENDS`. |
| Errores | `{ code, message, fields }`; `fields` puede ser `[]`, `null` o estar ausente. |
| Mensajes | Los mensajes del backend mezclan inglés y español; la UI decide el copy por `code`/`field`. |
| URL de verificación | `EmailServiceImpl` usa `APP_VERIFICATION_BASE_URL`; el `.env` del backend apunta a `http://localhost:4173/verificar-cuenta`. |
| Cuentas Google | Nacen verificadas y activas; no envían correo y el alta devuelve `access_token`. |

---

## 2. Decisiones

### 2.1 Reutilización aditiva de la infraestructura de autenticación

**Decisión**: extender `src/types/auth.ts` y `src/services/authService.ts` con `Trade`, `ProfessionalRegisterRequest`, `ProfessionalRegisterResponse`, `ProfessionalGoogleRegisterRequest`, `ProfessionalGoogleRegisterResponse`, `listTrades()`, `registerProfessional()` y `registerProfessionalWithGoogle()`. `registerWithGoogle()` de cliente cambia su payload a `id_token` + `dni` + `password`.

**Razón**: el registro de clientes ya usa `authService`, `AuthApiError`, `apiClient` y `mapError`. Extenderlos mantiene una única capa de red y evita duplicar el manejo de tokens, errores y `VITE_API_BASE_URL`.

**Alternativa rechazada**: crear un `professionalService.ts` separado. Duplicaría el cliente Axios y el mapeo de errores.

### 2.2 Flujo de dos pasos solo en el frontend

**Decisión**: mantener `step: 1 | 2` en memoria. El paso 1 valida y avanza; no llama al backend. El paso 2 construye la declaración y, al confirmar, envía una única solicitud.

**Razón**: el backend recibe todos los datos en una sola operación atómica. Enviar en el paso 1 crearía cuentas antes de la aceptación.

**Consecuencia**: recargar en el paso 2 vuelve al paso 1 y no crea datos. “Volver” conserva los valores en memoria.

### 2.3 Catálogo obtenido en tiempo de ejecución

**Decisión**: cargar `GET /api/v1/trades` al montar la página mediante `useTradesCatalog`, con estados `loading`, `success`, `empty` y `error`, y acción de reintento.

**Razón**: la spec prohíbe hardcodear oficios y el backend es la fuente del catálogo activo. Aunque el contrato enumere ocho códigos, la UI usa la respuesta.

### 2.4 Selector múltiple accesible

**Decisión**: implementar `TradeMultiSelect` con un botón `.dd` que muestra chips `.chips/.chip` o el placeholder `.ph`, y una lista `.list` de checkboxes. Mantener el orden de selección y limitar a 8; al llegar a 8, deshabilitar los oficios no seleccionados.

**Accesibilidad**: `aria-expanded`, `aria-controls`, `role="group"` en la lista, labels asociados, cierre con `Escape` y clic fuera, y mensajes de error con `role="alert"`.

### 2.5 Contrato exacto y nullabilidad

**Decisión**: respetar literalmente los nombres y formas del backend:

- Request de registro en snake_case: `full_name`, `declaration_accepted`, `id_token`.
- Response de registro en snake_case: `user_id`, `professional_id`, `verification_required`, `access_token`.
- Verificación en camelCase: `accessToken`.
- Error: `fields?: ApiFieldError[] | null` (el 409 profesional usa `[]`).
- `profile_photo_url` opcional y nullable en las respuestas de Google.
- `verification_required` es `true` en email y `false` en Google.
- IDs numéricos (`number` en TypeScript).

**Razón**: el backend no aplica una estrategia global de camelCase; `VerifyResponse` no tiene `@JsonProperty("access_token")`. Mezclar nombres rompería la integración.

### 2.6 DNI: limpieza, validación y unicidad

**Decisión**: `sanitizeDni(raw)` elimina todo lo que no sea dígito; se aplica en `onChange` y antes de enviar. `validateDni` exige `^[0-9]{7,8}$`. El valor se conserva como string.

Razones:
- El contrato exige exactamente 7 u 8 dígitos ASCII y no acepta puntos ni espacios.
- La persona puede escribir o pegar formatos humanos (`12.345.678`); limpiarlos en el cliente evita un `400 INVALID_DNI` evitable.
- Convertir a número perdería ceros a la izquierda.
- Truncar un valor de 9 dígitos podría crear una cuenta con un DNI ajeno; se conserva y se muestra el error.

### 2.7 Google: identidad derivada del `id_token`

**Decisión**: decodificar el payload del JWT **sin validar la firma**, solo para mostrar nombre y email. El backend verifica el token y deriva la identidad real.

- `picture` se ignora; no se guarda ni se renderiza.
- Nombre y email se muestran de solo lectura.
- El request de alta no incluye `full_name`, `email` ni `photo`.

**Razón**: el contrato real no acepta nombre ni email en el alta con Google. Permitir editarlos mostraría una declaración jurada distinta de la que registra el servidor. El valor decodificado no es dato de confianza.

**Alternativa rechazada**: mantener el nombre editable. El backend lo ignoraría y la declaración mostrada no coincidiría con la registrada.

### 2.8 Google: token vencido

**Decisión**: tratar `403 GOOGLE_INVALID_TOKEN` como token inválido **o vencido**. Conservar todos los datos, anular el `id_token`, marcar `google.status = 'expired'`, mostrar un mensaje que pide volver a tocar el botón y bloquear el envío hasta renovarlo.

**Razón**: el backend no distingue vencimiento de invalidez y no hay `401`/`410`. Reintentar con el token viejo fallaría otra vez. No se debe perder el formulario ni crear sesión.

**Al renovar**: reemplazar solo el token y la identidad si cambió; conservar contraseña, DNI, oficios y aceptación.

### 2.9 Errores: normalización y copy en español

**Decisión**: centralizar el mapeo en `src/utils/authErrorMessages.ts` con `mapProfessionalRegistrationError(error: unknown): ProfessionalRegistrationErrorMapping` y `mapClientRegistrationError(error: unknown): ClientRegistrationErrorMapping`, cuyo retorno es `{ fieldErrors, formError, code, status, isDuplicateEmail, isDuplicateDni, isGoogleTokenInvalid, requiresGoogleReauth, isGoogleNotConfigured }` (ver `contracts/error-mapping.ts`).

Reglas:
- `VALIDATION_ERROR` → mensajes por campo en español; nunca mostrar “Validation failed”.
- `INVALID_DNI` → `dni`.
- `DNI_ALREADY_REGISTERED` → `dni` + `isDuplicateDni`.
- `INVALID_DECLARATION` → `declaration_accepted` o `trades`/`trades[i]`.
- `EMAIL_ALREADY_REGISTERED` → error principal de correo existente; `fields: []` en profesional, `resend_verification` en cliente.
- `GOOGLE_INVALID_TOKEN` → `isGoogleTokenInvalid` y `requiresGoogleReauth`.
- `GOOGLE_NOT_CONFIGURED` → `isGoogleNotConfigured`.
- `ACCOUNT_ALREADY_VERIFIED` → “La cuenta ya está activa…”.
- `TOO_MANY_RESENDS` → límite de reenvíos.
- `TOKEN_EXPIRED` → enlace vencido o ya utilizado.
- `INTERNAL_ERROR`/red → mensaje amigable de reintento.

**Razón**: los mensajes del backend mezclan idiomas y no distinguen contextos; el 409 profesional no trae la marca `resend_verification`.

### 2.10 Confirmación y reenvío

**Decisión**: crear `ProfessionalVerificationNotice` con dos variantes:
- `email-pending`: correo, estado pendiente, vista `.mail`, reenvío con cooldown y “Volver al inicio”.
- `google-active`: cuenta activa, “Continuar a la aplicación” y “Volver al inicio”, sin reenvío.

**Razón**: `VerificationNotice` de cliente contiene copy específico de cliente; modificarlo afectaría ese flujo. El nuevo componente reutiliza las clases visuales.

### 2.11 Verificación compartida con copy neutro

**Decisión**: mantener `POST /api/v1/verify`, `setAuthToken` y la pantalla `/verificar-cuenta`; cambiar el copy de éxito, el texto y botón de error, y traducir los errores visibles.

- Éxito: “Tu cuenta ya está activa y tu sesión se inició automáticamente. Ya podés continuar en AlToque.”; CTA “Continuar a la aplicación” → `/`.
- Error: “También podés volver al inicio.” y botón **de error** “Volver al inicio” → `/`.
- `INVALID_TOKEN`: “El enlace de verificación no es válido.”
- `TOKEN_EXPIRED`: “El enlace venció o ya fue utilizado…”.
- Reenvío con `ACCOUNT_ALREADY_VERIFIED`: “La cuenta ya está activa. No es necesario reenviar la verificación.”
- Guardar `accessToken` (obligatorio en ambos roles) al verificar.

**Restricción (FR-025)**: no cambiar el endpoint, el procesamiento del token, `setAuthToken` ni la lógica de reenvío. Solo se habilita el copy neutro aprobado y el aviso de cuenta ya activa.

### 2.12 Identidad visual Profesional

**Decisión**: usar `.reg-page.reg-pro` para sobrescribir los tokens de acento:

```css
.reg-page.reg-pro {
  --accent: var(--cblue);
  --on-accent: #ffffff;
  --ctint: var(--tint-b);
  --cdeep: var(--blue);
}
```

Se reutilizan:
- Layout: `.reg-lay`, `.reg-info`, `.card-wrap`, `.peek`, `.card`.
- Formulario: `.fl`, `.f`, `.hint`, `.req` (ya existe en `src/index.css`), `.showpw`.
- Oficios: `.dd`, `.list`, `.chips`, `.chip`, `.ph`.
- Acciones: `.go`, `.gbtn`, `.or`, `.btn`, `.btn.out.c`, `.btn.sm`, `.lnk`.
- Feedback: `.err`, `.note`, `.ok`, `.check-badge`, `.mail`, `.stack`.

**Indicadores de contraseña**: `PasswordRequirementList` debe mostrar cinco indicadores separados (longitud, mayúscula, minúscula, carácter especial `/ # $ %` y conjunto de caracteres permitidos). Si se ajusta el componente compartido, se actualizan sus tests y se valida la regresión del registro de clientes.

**Panel informativo**:
- Badge: “Soy profesional”.
- Título: “Ofrezco mis servicios de oficio”.
- Ítems: “Mostrá tu experiencia y tus trabajos realizados”, “Recibí solicitudes cercanas a tu zona y oficio”, “Construí reputación con reseñas de clientes reales”.
- Ícono `.peek`: maletín (`M3 8h18v11H3zM9 8V5h6v3M3 13h18`).

### 2.13 Acceso en la navegación

**Decisión**: dejar en `Header.tsx` un único enlace “Crear cuenta” a `/registro`, donde se elige el rol. El registro profesional sigue disponible desde el selector y por acceso directo a `/registro/profesional`.

### 2.14 Texto exacto de la declaración

**Decisión**: `buildDeclarationText(fullName, trades)` devuelve:

```text
Yo, {nombre completo recortado}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: {nombres separados por coma y espacio}.
```

Los nombres se toman del catálogo (`Trade.name`), en el mismo orden en que se envían los códigos. En email se usa el nombre recortado; en Google, el nombre del `id_token`.

**Razón**: debe coincidir con `DeclarationValidator`. El backend valida los códigos en el orden recibido y compone el texto con `Trade.name`.

### 2.15 Configuración del enlace de verificación

**Decisión**: documentar `APP_VERIFICATION_BASE_URL=http://localhost:4173/verificar-cuenta` y no agregar alias `/verify` en el frontend.

**Razón**: el `.env` del backend ya tiene ese valor; `vite.config.ts` fija `server.port: 4173`.

### 2.16 Testing

**Decisión**: probar la lógica pura por separado, el servicio con mocks de Axios y la página con Testing Library. La suite de errores se concentra en `ProfessionalRegisterPage.errors.test.tsx`; la suite principal, en `ProfessionalRegisterPage.test.tsx`.

Se verifica: paso 1 sin requests; payload exacto con `dni`; tras `201` de email no se guarda token; tras `201` de Google se guarda `access_token`; el botón de Google no crea cuenta ni sesión; el formulario completo se exige; `403 GOOGLE_INVALID_TOKEN` conserva datos y pide token nuevo; el catálogo se reconcilia al recargar; los estados de error no dependen del backend real. SC-005 se verifica manualmente con 20 registros.

### 2.17 Vista unificada de registro

**Decisión**: un único `RegisterPage` renderiza el selector de rol (“¿Cómo querés usar AlToque?”) y, en la misma ventana, el formulario de cliente o profesional. `/registro` abre el selector; `/registro/cliente` y `/registro/profesional` abren el mismo componente con el rol preseleccionado. El botón “Volver” regresa al selector sin recargar.

**Razón**: la maqueta no separa el registro en dos páginas independientes: el rol se elige en una pantalla y el formulario se construye en la misma capa. Mantener un solo componente evita duplicar layout, estilos y transiciones.

### 2.18 Deltas de cliente

**Decisión**: implementar en cliente el DNI obligatorio y el nuevo flujo de Google según `client-deltas.md`, sin modificar `specs/01-registro-de-cuenta-para-cliente`.

- Email: `{ full_name, email, password, dni }` → `201 { user_id, message }`; cuenta pendiente.
- Google: el botón solo obtiene el `id_token`; el formulario completo envía `{ id_token, dni, password }` → `201 { user_id, full_name, email, profile_photo_url?, access_token }`; cuenta activa y sesión guardada.
- Nombre y email de solo lectura; foto no renderizada.
- `409 EMAIL_ALREADY_REGISTERED` incluye `resend_verification`; el reenvío se ofrece.
- `403 GOOGLE_INVALID_TOKEN` y `503 GOOGLE_NOT_CONFIGURED` con el mismo tratamiento que profesional.

---

## 3. Alternativas evaluadas y descartadas

| Alternativa | Motivo de descarte |
|---|---|
| Reutilizar `ClientRegisterForm` con un prop `role="professional"`. | Obligaría a modificar un componente compartido y su suite; el formulario de cliente tiene copy propio y flujo de dos pasos distinto. |
| Modificar `VerificationNotice` para aceptar un rol. | Cambia un componente usado por cliente y su copy; se prefiere un componente profesional nuevo. |
| Enviar el texto de la declaración. | El backend lo ignora y lo genera; además la spec lo prohíbe. |
| Cargar oficios con una constante local. | Viola el catálogo dinámico y se desalinea con la base. |
| Usar `hasResendVerificationAvailable` para el 409 profesional. | El 409 profesional no incluye `resend_verification`; el helper devolvería `false`. |
| Navegar automáticamente al paso 1 ante un 409. | Perdería el contexto de la declaración; se prefiere mostrar el error y ofrecer “Corregir correo”. |
| Mostrar mensajes del backend tal cual. | Mezclan inglés y español y exponen detalles técnicos. |
| Mantener el nombre editable con Google. | El contrato no acepta `full_name`; la declaración mostrada no coincidiría con la registrada. |
| Reintentar con el `id_token` vencido. | El backend volvería a responder `403`; hay que renovar el token. |
| Agregar alias `/verify`. | La decisión aprobada es configurar el backend a `/verificar-cuenta`. |

---

## 4. Riesgos residuales

- El catálogo debe estar disponible para avanzar; si el backend está caído, el flujo queda bloqueado con reintento. Es el comportamiento esperado.
- El enlace de verificación solo funciona si el backend se configura con el puerto 4173 y el frontend se sirve allí. Queda documentado en `quickstart.md`.
- El copy neutro de `/verificar-cuenta` es un cambio aprobado sobre una pantalla compartida; se cubre con pruebas de regresión y no altera endpoint, token, sesión ni reenvío.
- Ajustar `PasswordRequirementList` para separar el carácter especial puede afectar el registro de clientes; se mitiga con tests del componente y regresión.
- El alta profesional con email no inicia sesión; se prueba que tras un `201` no se llama a `setAuthToken`. El alta con Google sí guarda `access_token`.
- El nombre y el email de Google son de solo lectura; si el contrato cambiara para aceptar `full_name`, habría que revisar la declaración jurada.
- El backend no distingue token de Google vencido de inválido: el mensaje los agrupa y pide renovar.
- La cuenta creada con email no inicia sesión hasta verificar; la confirmación no debe insinuar lo contrario. La cuenta con Google queda activa de inmediato.
- La diferencia de `maxLength` de email entre contratos (255 cliente / 254 profesional) se resuelve validando 254 en ambos.

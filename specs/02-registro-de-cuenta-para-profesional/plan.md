# Implementation Plan: Registro de Profesionales en Frontend

**Branch**: `feature/registro-de-cuenta-para-profesional` | **Date**: 2026-10-20 | **Spec**: [spec.md](./spec.md)

**Contrato**: sincronizado con `altoque_backend/specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` (v1.1.0) y `altoque_backend/specs/02-registro-de-cuenta-para-profesional/contracts/registro-de-cuenta-para-profesional.openapi.yaml` (v1.1.0). No hay dependencias pendientes ni fases bloqueadas.

## Summary

Implementar en el frontend el registro de Profesionales en la ruta `/registro/profesional`, con un flujo de dos pasos: “Datos de cuenta” y, luego, “Un paso más” con la declaración jurada generada por el servidor. El paso 1 no crea nada; al confirmar el paso 2 se envía una única solicitud:

- email: `POST /api/v1/register/professional` con `full_name`, `email`, `password`, `dni`, `trades` y `declaration_accepted: true`;
- Google: `POST /api/v1/register/professional/google` con `id_token`, `dni`, `password`, `trades` y `declaration_accepted: true`.

Con email, la respuesta `201` es `{ user_id, professional_id, email, message, verification_required: true }` y la cuenta queda pendiente de verificación. Con Google, la respuesta `201` es `{ user_id, professional_id, full_name, email, profile_photo_url?, access_token, message, verification_required: false }`: la cuenta nace verificada y activa, y la sesión se guarda con `access_token`.

La implementación reutiliza la infraestructura de autenticación existente (`authService`, `types/auth.ts`, `PasswordRequirementList`, `apiClient` y la pantalla `/verificar-cuenta`) de forma aditiva. El catálogo se obtiene de `GET /api/v1/trades`; no se hardcodea. La interfaz sigue estrictamente `docs/ui-reference/base.html` con la identidad visual azul de Profesional, el layout `.reg-lay`, el panel `.reg-info`, la tarjeta `.card`, el ícono `.peek` y los controles existentes.

**Contrato sincronizado**: el DNI es obligatorio en cliente y profesional, con email y Google. Es `string`, `^[0-9]{7,8}$`, único globalmente. El frontend limpia lo que escribe o pega la persona (quita puntos, espacios, guiones y no dígitos) antes de validar y enviar. La contraseña es obligatoria también con Google. El botón de Google solo obtiene el `id_token` y autocompleta nombre y email; no crea cuenta ni sesión. El alta se confirma con el formulario completo. No hay pantalla de “completar perfil”.

## Technical Context

**Language/Version**: TypeScript 5.x en modo estricto.

**Primary Dependencies**: React 19.3.1, React Router DOM 7.18.4, Axios 1.20.0, Tailwind CSS 3.4.19, Lucide React 1.59.0, Vite 8.3.4.

**Storage**: `localStorage` únicamente para el token de sesión (`authToken`): se guarda al verificar el correo y en el alta con Google, que devuelve `access_token`. El estado del formulario y el paso actual viven en memoria; una recarga reinicia el flujo y no crea datos.

**Testing**: Vitest 5 + React Testing Library 16 + jsdom. Comandos: `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`.

**Target Platform**: Navegadores web modernos, diseño responsive de escritorio y móvil.

**Project Type**: Single Page Application (frontend React).

**Performance Goals**:
- Validación local por campo en menos de 50 ms por interacción, incluida la limpieza del DNI.
- Retroalimentación visual de carga/error en menos de 100 ms.
- Transición a la pantalla de confirmación en menos de 1 segundo después de la respuesta del servidor.
- Una sola solicitud de registro por intento; los clics repetidos se ignoran mientras hay una solicitud en curso.

**Constraints**:
- Cumplir el Principio VI: reutilizar los tokens, tipografías, layout y clases de `docs/ui-reference/base.html`; la identidad Profesional usa `--cblue: #035C97`, `--cblued: #024A7A` y `--tint-b: #E4EEF8`.
- No modificar `specs/01-registro-de-cuenta-para-cliente`. Los cambios de cliente (DNI y nuevo flujo de Google) se implementan según `client-deltas.md` dentro de esta feature.
- Los cambios en `authService.ts`, `src/types/auth.ts`, `Header.tsx`, `VerifyAccountPage.tsx`, `ClientRegisterForm.tsx` y las páginas de cliente deben conservar el alta con email y la verificación.
- No realizar llamadas HTTP desde componentes de UI: las páginas usan hooks y `authService`.
- Todo el intercambio es `application/json`; no se usa `multipart/form-data`.
- No se modifica el backend.
- No se implementan login con email/contraseña, recuperación de contraseña, edición de perfil, aprobación administrativa, pantalla de “completar perfil” ni recepción de solicitudes.
- Esta entrega actualiza únicamente artefactos de `specs/02-registro-de-cuenta-para-profesional`; no se escribe código en `src/` ni se modifica `docs/ui-reference/base.html`.

**Scale/Scope**:
- 1 ruta nueva: `/registro/profesional`.
- 1 página, 5 componentes de auth profesional, 1 hook, 5 métodos en `authService` (2 profesionales nuevos, 1 cliente modificado, catálogo y verificación/reenvío existentes), 3 utilidades puras y 1 bloque de estilos.
- 1 acceso nuevo en la navegación principal.
- Ajuste de copy en la pantalla compartida `/verificar-cuenta`.
- DNI y Google en profesional y cliente, integrados al flujo normal.
- Pruebas unitarias, de integración y de regresión.

## Constitution Check

*GATE: Evaluado antes de Fase 0 y re-evaluado después del diseño de Fase 1.*

| Principio constitucional | Estado | Justificación |
|---|:---:|---|
| **I. Component & Service Separation** | **PASS** | La página y los componentes solo manejan presentación y estado. `authService` encapsula `GET /api/v1/trades`, `POST /api/v1/register/professional`, `POST /api/v1/register/professional/google`, `POST /api/v1/register` y `POST /api/v1/register/google`. No hay `fetch`/`axios` en componentes. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASS** | Los DTOs usan los nombres exactos del backend: `dni`, `declaration_accepted`, `user_id`, `professional_id`, `verification_required`, `access_token` y `accessToken` en verificación. `fields` se modela como `ApiFieldError[] | null | undefined`. Los tipos nuevos usan `unknown` y type guards para errores; no se introduce `any` para modelos de red. |
| **III. Client-Side Form & State Validation** | **PASS** | Nombre, correo, contraseña, DNI, oficios y aceptación se validan antes de enviar. El DNI se limpia a solo dígitos. Con Google, el formulario completo sigue siendo obligatorio. El paso 1 no genera ninguna petición de alta y el botón de Google no crea cuenta ni sesión. |
| **IV. Environment-Driven Configuration** | **PASS** | La URL de la API sigue viniendo de `VITE_API_BASE_URL`. La URL del enlace de verificación se configura en el backend con `APP_VERIFICATION_BASE_URL`; no se hardcodea en el frontend. El `VITE_GOOGLE_CLIENT_ID` se usa solo para invocar Google Identity Services. |
| **V. Developer Experience & Local Readiness** | **PASS** | Se mantienen `npm run dev`, `npm run test` y `npm run build`; `quickstart.md` documenta los pasos, el puerto de verificación y los escenarios de Google/DNI. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASS** | Se reutilizan `.reg-page`, `.reg-lay`, `.reg-info`, `.card-wrap`, `.peek`, `.card`, `.fl`, `.f`, `.dd`, `.list`, `.chips`, `.chip`, `.ph`, `.go`, `.gbtn`, `.or`, `.btn`, `.err`, `.note`, `.ok`, `.showpw`, `.check-badge`, `.mail` y `.stack` de `docs/ui-reference/base.html`. `.req` ya existe en `src/index.css`. DNI y Google usan los controles y tokens existentes; el email y el nombre de Google se muestran como campos de solo lectura y la foto no se renderiza. |

**Enmienda constitucional (C1)**: la constitución 1.2.0 actualiza el stack técnico de React 18 a React 19. El plan usa React 19.3.1, que ya está instalado en `package.json` y es el que utiliza el repositorio; no se cambia la arquitectura ni los principios I-VI. El `Constitution Check` se mantiene en **PASS**.

**Re-evaluación post-Fase 1**: los seis principios siguen en **PASS**. No hay violaciones que justificar; el contrato sincronizado elimina los tipos “pendientes” y permite implementar DNI y Google con paridad exacta.

## Project Structure

### Documentation (this feature)

```text
specs/02-registro-de-cuenta-para-profesional/
├── plan.md              # Este plan de implementación
├── research.md          # Decisiones técnicas y hallazgos del backend
├── data-model.md        # DTOs, estado del formulario, validaciones y transiciones
├── quickstart.md        # Configuración y escenarios de validación manual/E2E
├── client-deltas.md     # Cambios de cliente: DNI y nuevo flujo de Google
├── contracts/
│   ├── auth-api.ts             # Contrato TypeScript exacto de la API
│   ├── backend-contract.md     # Contrato real, nullabilidad y discrepancias
│   ├── error-mapping.ts        # Firmas y retorno de mapProfessionalRegistrationError y mapClientRegistrationError
│   └── ui-contracts.md         # Componentes, props, copy, clases y accesibilidad
└── checklists/
    └── requirements.md  # Checklist de calidad de requisitos
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── auth/
│   │   ├── PasswordRequirementList.tsx              # + indicador explícito de carácter especial
│   │   ├── PasswordRequirementList.test.tsx
│   │   ├── ClientRegisterForm.tsx                   # + DNI, Google con formulario completo
│   │   ├── ClientRegisterForm.test.tsx
│   │   └── professional/
│   │       ├── ProfessionalAccountStep.tsx          # Paso 1: cuenta, DNI y oficios
│   │       ├── ProfessionalAccountStep.test.tsx
│   │       ├── GoogleRegisterButton.tsx             # Botón y estados de Google
│   │       ├── GoogleRegisterButton.test.tsx
│   │       ├── ProfessionalDeclarationStep.tsx      # Paso 2: declaración + aceptación
│   │       ├── ProfessionalDeclarationStep.test.tsx
│   │       ├── ProfessionalVerificationNotice.tsx   # Email pendiente + cuenta activa Google
│   │       ├── ProfessionalVerificationNotice.test.tsx
│   │       ├── TradeMultiSelect.tsx                 # Menú múltiple accesible de oficios
│   │       └── TradeMultiSelect.test.tsx
│   └── layout/
│       ├── Header.tsx                               # Acceso diferenciado a profesional
│       └── Header.test.tsx
├── hooks/
│   ├── useTradesCatalog.ts                          # Carga, error, vacío y reintento
│   └── useTradesCatalog.test.tsx
├── pages/
│   ├── ProfessionalRegisterPage.tsx                 # Orquestación de /registro/profesional
│   ├── VerifyAccountPage.tsx                        # Copy neutro para ambos roles
│   ├── ProfessionalRegisterPage.test.tsx
│   ├── ProfessionalRegisterPage.errors.test.tsx
│   └── VerifyAccountPage.test.tsx
├── services/
│   ├── apiClient.ts                                 # Sin cambios
│   ├── authService.ts                               # + listTrades, + registerProfessional,
│   │                                                # + registerProfessionalWithGoogle,
│   │                                                #   registerWithGoogle con dni/password
│   └── authService.test.ts
├── types/
│   ├── auth.ts                                      # + DTOs profesionales, DNI y Google
│   └── professionalRegistration.ts                  # Estado interno del flujo
├── utils/
│   ├── authErrorMessages.ts                         # Traducción de errores a copy español
│   ├── authErrorMessages.test.ts
│   ├── dni.ts                                       # sanitizeDni + validateDni
│   ├── dni.test.ts
│   ├── googleIdentity.ts                            # Decodificación de id_token para nombre/email
│   ├── googleIdentity.test.ts
│   ├── professionalRegistration.ts                  # Validaciones y texto de declaración
│   └── professionalRegistration.test.ts
├── App.tsx                                          # + ruta /registro/profesional
└── index.css                                        # + clases de la referencia no portadas
```

**Structure Decision**: SPA React con la separación existente `pages/` → `components/` → `hooks/` → `services/` → `types/`. La lógica de red queda en `services/authService.ts`; el estado asíncrono del catálogo en `hooks/useTradesCatalog.ts`; las reglas puras de DNI en `utils/dni.ts`; la decodificación no verificada del `id_token` en `utils/googleIdentity.ts`; y las reglas de validación y composición de la declaración en `utils/professionalRegistration.ts`.

## Implementation Strategy

### Fase A — Contrato, tipos y servicio

1. Extender `src/types/auth.ts` con el contrato real:
   - `Trade`.
   - `ProfessionalRegisterRequest` con `full_name`, `email`, `password`, `dni`, `trades: string[]`, `declaration_accepted: true`.
   - `ProfessionalRegisterResponse` con `user_id`, `professional_id`, `email`, `message`, `verification_required: true`.
   - `ProfessionalGoogleRegisterRequest` con `id_token`, `dni`, `password`, `trades`, `declaration_accepted: true`.
   - `ProfessionalGoogleRegisterResponse` con `user_id`, `professional_id`, `full_name`, `email`, `profile_photo_url?`, `access_token`, `message`, `verification_required: false`.
   - `RegisterClientRequest` con `dni`.
   - `RegisterGoogleRequest` con `id_token`, `dni`, `password`.
   - `RegisterGoogleResponse` con `profile_photo_url?`.
   - `AuthErrorCode` con `INVALID_DNI` y `DNI_ALREADY_REGISTERED`.
   - Extender `AuthServiceContract` con `listTrades()`, `registerProfessional()` y `registerProfessionalWithGoogle()`.
2. Agregar en `src/services/authService.ts`:
   - `listTrades(): Promise<Trade[]>` → `GET /api/v1/trades`.
   - `registerProfessional(data): Promise<ProfessionalRegisterResponse>` → `POST /api/v1/register/professional`.
   - `registerProfessionalWithGoogle(data): Promise<ProfessionalGoogleRegisterResponse>` → `POST /api/v1/register/professional/google`.
   - `registerWithGoogle(data: { id_token, dni, password }): Promise<RegisterGoogleResponse>` → `POST /api/v1/register/google`.
   - Mantener `registerClient`, `verifyEmail` y `resendVerification`; `registerClient` acepta `dni`.
   - Reutilizar `mapError`, `AuthApiError` y los helpers existentes.

### Fase B — Estado, validaciones y errores

1. Crear `src/types/professionalRegistration.ts` con:
   - `ProfessionalRegistrationStep = 1 | 2`.
   - `ProfessionalRegistrationMethod = 'email' | 'google'`.
   - `ProfessionalAccountValues` (`full_name`, `email`, `password`, `dni`).
   - `ProfessionalFieldErrors` para `full_name`, `email`, `password`, `dni`, `trades` y `declaration_accepted`.
   - `GoogleAuthState` con `status: 'idle' | 'authorizing' | 'ready' | 'expired' | 'unavailable' | 'error'`, `idToken`, `identity`, `emailLocked`.
   - Estado de catálogo (`loading | success | empty | error`) y feedback de reenvío.
2. Crear `src/utils/dni.ts`:
   - `sanitizeDni(raw: string): string` → `raw.replace(/[^0-9]/g, '')`.
   - `validateDni(value: string): string` → exige `^[0-9]{7,8}$` sobre el valor limpio.
   - `normalizeDni(raw: string): string` → sanitiza y devuelve el valor a enviar.
3. Crear `src/utils/professionalRegistration.ts`:
   - `normalizeEmail`, `normalizeName`.
   - Validadores de nombre, correo, contraseña, DNI y oficios.
   - `buildDeclarationText(fullName, selectedTrades)` con el texto exacto del servidor.
4. Crear `src/utils/googleIdentity.ts`:
   - `decodeGoogleIdToken(idToken): GoogleIdentity | null` decodifica el payload base64url **sin validar la firma**, solo para mostrar `name`/`email`. No se usa como dato de confianza.
   - No expone `picture` al estado de UI; la foto se ignora.
5. Crear `src/utils/authErrorMessages.ts`:
   - Mapear códigos y campos a copy en español.
   - `400 VALIDATION_ERROR` por campo; `400 INVALID_DNI` a `dni`; `409 DNI_ALREADY_REGISTERED` a `dni`; `400 INVALID_DECLARATION` a `declaration_accepted`/`trades[i]`.
   - `409 EMAIL_ALREADY_REGISTERED` de profesional con `fields: []` como duplicado; reenvío secundario siempre.
   - `403 GOOGLE_INVALID_TOKEN` con `isGoogleTokenInvalid` y `requiresGoogleReauth`.
   - `503 GOOGLE_NOT_CONFIGURED` con `isGoogleNotConfigured`.
   - Exponer `mapProfessionalRegistrationError(error: unknown): ProfessionalRegistrationErrorMapping` y `mapClientRegistrationError(error: unknown): ClientRegistrationErrorMapping` según `contracts/error-mapping.ts`.
6. Crear `src/hooks/useTradesCatalog.ts`:
   - Cargar al montar, exponer `{ status, trades, error, reload }`.
   - Evitar actualizaciones después del desmontaje.
   - Tratar respuesta vacía como `empty`.

### Fase C — UI del flujo profesional

1. Crear `ProfessionalRegisterPage`:
   - Renderizar `.reg-page.reg-pro`, `.reg-lay`, `.reg-info` y `.card-wrap` con `.peek`.
   - Mantener `values`, `step`, `method`, `selectedCodes`, `declarationAccepted`, `google`, errores y estados de envío.
   - Paso 1 “Datos de cuenta”: validar (incluido DNI limpio) y avanzar sin petición.
   - Paso 2: construir la declaración con el nombre de la cuenta; exigir aceptación; enviar una sola vez por el método elegido.
   - Email: `201` → `ProfessionalVerificationNotice` con el correo devuelto; no llamar a `setAuthToken`.
   - Google: `201` → guardar `access_token` con `setAuthToken`, mostrar cuenta activa y CTA a `/`; no mostrar verificación pendiente.
   - `403 GOOGLE_INVALID_TOKEN` → conservar datos, marcar `google.status = 'expired'`, mostrar el mensaje para volver a tocar Google y bloquear el reenvío hasta renovar el token.
   - `503 GOOGLE_NOT_CONFIGURED` → volver a método email, desbloquear email y conservar el resto.
   - 409: mostrar error principal, señalar correo o DNI, ofrecer “Corregir” y reenvío secundario.
   - Al recargar el catálogo, eliminar de `selectedCodes` los códigos que ya no existan y mostrar el error correspondiente.
2. Crear `ProfessionalAccountStep`:
   - Título “Datos de cuenta”.
   - Nombre, correo, contraseña, `PasswordRequirementList`, “Mostrar contraseña”, DNI y `TradeMultiSelect`.
   - DNI: `inputMode="numeric"`, `autoComplete="off"`, `maxLength={20}`, `onChange`/`onPaste` con `sanitizeDni`; label, ayuda y error accesibles.
   - Con Google: nombre y email `readOnly`/`aria-readonly`; contraseña y DNI siguen editables y obligatorios.
   - `PasswordRequirementList` debe mostrar por separado el carácter especial (`/ # $ %`) y el conjunto de caracteres permitidos; actualizar su test y validar regresión de cliente.
   - Botón “Continuar”. Sin formulario externo de declaración.
3. Crear `GoogleRegisterButton`:
   - Cargar Google Identity Services con `VITE_GOOGLE_CLIENT_ID`.
   - Estados `idle`, `authorizing`, `ready`, `expired`, `unavailable` y `error`.
   - Al recibir el `id_token`, decodificar nombre/email y llamar a `onIdentity`; no crear cuenta ni sesión.
   - Si el token estaba vencido, permitir reintentar y reemplazar solo el `id_token`.
   - Manejar cancelación, script no disponible y `GOOGLE_NOT_CONFIGURED` (este último llega del backend, no del script).
4. Crear `TradeMultiSelect`:
   - Botón `.dd` con chips `.chips/.chip` o placeholder `.ph`.
   - Lista `.list` con checkboxes; máximo 8; al llegar a 8, deshabilitar los oficios no seleccionados; sin texto libre; orden de selección estable.
   - Estados de carga, error con “Reintentar” y catálogo vacío.
5. Crear `ProfessionalDeclarationStep`:
   - Chips de oficios, texto exacto de la declaración, checkbox de aceptación y nota.
   - Botones “Volver” y “Crear cuenta”.
   - El botón de envío queda deshabilitado hasta aceptar, mientras hay una solicitud en curso o cuando Google requiere reautorización.
   - Bloque de correo duplicado con “Corregir correo” y reenvío secundario.
6. Crear `ProfessionalVerificationNotice`:
   - Variante email: correo, estado pendiente, vista de correo, reenvío con cooldown y “Volver al inicio”.
   - Variante Google activa: “Tu cuenta profesional ya está activa”, CTA “Continuar a la aplicación” y “Volver al inicio”.
   - Manejar `ACCOUNT_ALREADY_VERIFIED` como cuenta activa, `TOO_MANY_RESENDS` y error de red.
7. Agregar la ruta `/registro/profesional` en `App.tsx`.
8. Agregar en `Header.tsx` un acceso visible y diferenciado “Soy profesional” sin alterar “Crear cuenta” de cliente.
9. Agregar en `index.css`:
   - Modificador `.reg-page.reg-pro`.
   - Clases de la referencia aún ausentes: `.dd`, `.list`, `.list.open`, `.list label`, `.chips`, `.chip`, `.ph`.
   - Ajustes scoped `.reg-pro` para los checks de contraseña y el botón outline.
   - No introducir estilos arbitrarios fuera de los tokens de `base.html`.

### Fase D — Verificación compartida

1. En `VerifyAccountPage.tsx`, neutralizar el copy:
   - Éxito: “Tu cuenta ya está activa y tu sesión se inició automáticamente. Ya podés continuar en AlToque.”; conservar el botón “Continuar a la aplicación” con navegación a `/`.
   - Error: reemplazar **solo el CTA de error** “Ir al registro de cliente” por “Volver al inicio” con navegación a `/`, y el texto previo por “También podés volver al inicio.”
   - No cambiar el endpoint, el procesamiento del token, `setAuthToken` ni la lógica de reenvío.
2. Mantener el manejo de `INVALID_TOKEN`, `TOKEN_EXPIRED`, red y 500, con copy en español y sin rol:
   - `INVALID_TOKEN` (400): “El enlace de verificación no es válido.”
   - `TOKEN_EXPIRED` (410): “El enlace venció o ya fue utilizado…”
   - Red/500: mensaje amigable de reintento.
3. En el reenvío de esta pantalla, manejar `ACCOUNT_ALREADY_VERIFIED` (409) con “La cuenta ya está activa. No es necesario reenviar la verificación.”, además de `TOO_MANY_RESENDS` (429) y error de red.
4. Guardar siempre `accessToken`: es obligatorio en ambos contratos (cliente y profesional).
5. Actualizar `VerifyAccountPage.test.tsx` para comprobar copy neutro, `INVALID_TOKEN` en español, `TOKEN_EXPIRED`, `ACCOUNT_ALREADY_VERIFIED` y regresión.

### Fase E — Deltas de cliente (DNI y Google)

1. Usar el `RegisterClientRequest` con `dni` definido en la Fase A y agregar el campo al formulario `ClientRegisterForm`:
   - Mismo `sanitizeDni` en `onChange`/`onPaste`, `inputMode="numeric"`, `maxLength={20}` y mensajes que profesional.
   - Enviar `full_name`, `email`, `password` y `dni` en `POST /api/v1/register`.
2. Cambiar el flujo de Google de cliente:
   - El botón solo obtiene el `id_token` y autocompleta nombre/email.
   - Nombre y email de solo lectura; foto no renderizada.
   - El formulario completo exige contraseña y DNI.
   - Al confirmar, enviar `id_token`, `dni` y `password` a `POST /api/v1/register/google`.
   - El `201` devuelve `access_token`; guardar sesión y mostrar cuenta activa.
   - No crear cuenta ni sesión al tocar el botón.
3. Manejar en cliente los errores reales:
   - `400 INVALID_DNI` / `400 VALIDATION_ERROR` bajo DNI o campos.
   - `409 DNI_ALREADY_REGISTERED` bajo DNI.
   - `409 EMAIL_ALREADY_REGISTERED` con `resend_verification` → reenvío disponible.
   - `403 GOOGLE_INVALID_TOKEN` → conservar datos, pedir nuevo token.
   - `503 GOOGLE_NOT_CONFIGURED` → volver a email y desbloquear correo.
   - Red/500 → reintento.
4. No modificar `specs/01-registro-de-cuenta-para-cliente`.
5. Actualizar los tests de cliente, incluida la regresión del alta con email y de verificación.

### Fase F — Pruebas y cierre

1. Pruebas unitarias de validaciones, normalización, DNI (limpieza y límites), decodificación del `id_token`, composición de la declaración, mapeo de errores y los cinco indicadores de contraseña.
2. Pruebas de `authService` para catálogo, alta profesional con email y Google, alta cliente con email y Google, incluyendo `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, `GOOGLE_INVALID_TOKEN` y `INVALID_DECLARATION`.
3. Pruebas de integración en `ProfessionalRegisterPage.test.tsx` y `ProfessionalRegisterPage.errors.test.tsx`: paso 1 sin petición, declaración exacta, envío único, éxito email y Google, `403` por token vencido con datos conservados, 409 y reenvío, `ACCOUNT_ALREADY_VERIFIED`, catálogo, red y doble clic.
4. Pruebas de que tras un `201` de email no se llama a `setAuthToken`, y de que tras un `201` de Google se guarda `access_token`.
5. Pruebas de reconciliación de `selectedCodes` cuando el catálogo se recarga y un código seleccionado desaparece.
6. Pruebas de regresión del registro de clientes, de `PasswordRequirementList`, de `Header` y de `/verificar-cuenta`.
7. Ejecutar `npm run test`, `npm run typecheck`, `npm run lint` y `npm run build`.
8. Verificación manual de SC-005 con 20 registros válidos y la pestaña Network/Performance, según `quickstart.md`.

## API and Error Decisions

### Registro con email (profesional)

- `POST /api/v1/register/professional`
- Request exacto:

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

- No se envía el texto de la declaración. El servidor lo genera y lo persiste.
- Response `201`:

```json
{
  "user_id": 101,
  "professional_id": 55,
  "email": "ana@example.com",
  "message": "Registro exitoso. Revisá tu correo para verificar la cuenta.",
  "verification_required": true
}
```

- El alta con email no devuelve token de sesión. La sesión se inicia al verificar el correo.

### Registro con Google (profesional)

- `POST /api/v1/register/professional/google`
- Request exacto:

```json
{
  "id_token": "<google-id-token>",
  "dni": "12345678",
  "password": "Password1#",
  "trades": ["electricidad", "plomeria"],
  "declaration_accepted": true
}
```

- Response `201`:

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

- El frontend no envía `full_name`, `email` ni `photo` como datos de confianza. El backend deriva la identidad del `id_token`.
- `profile_photo_url` es opcional y nullable; no se renderiza.
- La cuenta nace verificada y activa; se guarda `access_token`.

### Registro de cliente (delta)

- `POST /api/v1/register`:

```json
{
  "full_name": "Martín Gómez",
  "email": "martin@example.com",
  "password": "Altoque#2026",
  "dni": "12345678"
}
```

Response `201`: `{ "user_id": 201, "message": "Verification email sent" }`. La cuenta queda pendiente.

- `POST /api/v1/register/google`:

```json
{
  "id_token": "<google-id-token>",
  "dni": "12345678",
  "password": "Altoque#2026"
}
```

Response `201`:

```json
{
  "user_id": 202,
  "full_name": "Martín Gómez",
  "email": "martin@example.com",
  "profile_photo_url": "https://lh3.googleusercontent.com/...",
  "access_token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

La cuenta nace verificada y activa; se guarda `access_token`. El botón de Google no crea nada por sí solo.

### Catálogo

- `GET /api/v1/trades` es público.
- Response `200`: array de `{ "code": string, "name": string }`, solo oficios activos y ordenados por nombre.
- No se hardcodean los ocho códigos ni los nombres; la UI usa la respuesta.
- El máximo de selección es 8, aunque el catálogo devuelva más.

### Errores exactos

| HTTP | Código | Forma relevante | Tratamiento en UI |
|---:|---|---|---|
| 400 | `VALIDATION_ERROR` | `fields` con campos; `dni` ausente/vacío | Mapear a campos en español; no mostrar “Validation failed”. |
| 400 | `INVALID_DNI` | `fields: [{ field: 'dni' }]` | Asociar al campo DNI; no crear cuenta. |
| 400 | `INVALID_DECLARATION` | `fields` con `declaration_accepted`, `trades` o `trades[i]` | Mostrar en aceptación u oficios; permitir corregir. |
| 403 | `GOOGLE_INVALID_TOKEN` | `fields: [] \| null` | Token inválido o vencido: conservar datos, pedir nuevo token; no crear cuenta ni sesión. |
| 409 | `EMAIL_ALREADY_REGISTERED` | `fields: []` en profesional; `resend_verification` en cliente | Error principal de correo existente; reenvío secundario. |
| 409 | `DNI_ALREADY_REGISTERED` | `fields: [{ field: 'dni' }]` | Error bajo DNI; no crear cuenta duplicada. |
| 409 | `ACCOUNT_ALREADY_VERIFIED` | `fields: [] \| null` | Informar que la cuenta ya está activa. |
| 410 | `TOKEN_EXPIRED` | `fields: [] \| null` | Enlace vencido o ya utilizado; ofrecer reenvío. |
| 429 | `TOO_MANY_RESENDS` | `fields: [] \| null` | Informar límite de reenvíos. |
| 500 | `INTERNAL_ERROR` | `fields: [] \| null` | Mensaje amigable de reintento. |
| 503 | `GOOGLE_NOT_CONFIGURED` | `fields: [] \| null` | Informar y ofrecer continuar con email; conservar datos. |
| — | Error de red | Sin respuesta | Mensaje de conexión y reintento. |

Notas críticas:
- El 409 profesional de email llega con `fields: []`, no con `resend_verification`. No usar `hasResendVerificationAvailable()` para decidir el reenvío en profesional.
- El 409 de cliente sí incluye `resend_verification`; usar el helper existente.
- `POST /api/v1/verify` responde `410 TOKEN_EXPIRED` tanto para token vencido como ya utilizado; no se debe prometer “cuenta ya verificada” desde ese endpoint.
- `POST /api/v1/verify` responde `{ "message", "accessToken" }` en camelCase.
- Todos los mensajes visibles se redactan en español en el frontend.

### Manejo del `id_token` vencido

- Código único: `403 GOOGLE_INVALID_TOKEN` (no hay `401` ni `410` para Google).
- Al recibirlo:
  1. conservar `values.password`, `values.dni`, `selectedCodes`, `declarationAccepted`, `step` y la identidad mostrada;
  2. marcar `google.status = 'expired'` y `google.idToken = null`;
  3. mostrar el mensaje “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.”;
  4. deshabilitar “Crear cuenta” hasta obtener un `id_token` nuevo;
  5. al reintentar, reemplazar solo el token y la identidad si cambió; no borrar el resto.
- No se reenvía el token viejo ni se simula el alta.

### Normalización del DNI

- `sanitizeDni` quita todo lo que no sea `[0-9]`.
- `maxLength={20}` en el input permite pegar la representación formateada de un DNI de 9 dígitos (`123.456.789`) antes de limpiar; un límite de 10 la truncaría a 8 dígitos y la aceptaría por error.
- El valor enviado es `normalizeDni(raw)`; nunca se convierte a `number`.
- Validación: `^[0-9]{7,8}$`. Se conservan ceros a la izquierda.
- No se trunca un valor de 9 dígitos: se muestra el error.

### Configuración del enlace

- Backend: `APP_VERIFICATION_BASE_URL=http://localhost:4173/verificar-cuenta`.
- No se agrega alias `/verify` en el frontend.
- Para desarrollo, servir el frontend en el puerto 4173 con `npm run dev` (`vite.config.ts` ya fija `server.port: 4173`) o usar `npm run build && npm run preview`.
- `VITE_API_BASE_URL` se mantiene en `http://localhost:8080`; los métodos usan rutas absolutas `/api/v1/...`.
- `VITE_GOOGLE_CLIENT_ID` debe coincidir con el `GOOGLE_CLIENT_ID` del backend para que el `id_token` sea aceptado.

## Testing Strategy

### Unitarias

- `dni.test.ts`: limpieza de puntos, espacios, guiones y letras; 7 y 8 dígitos válidos; 6/9 inválidos; ceros a la izquierda; no truncar.
- `professionalRegistration.test.ts`: nombre, correo, contraseña, oficios, normalización y texto exacto de la declaración con uno y varios oficios.
- `googleIdentity.test.ts`: decodificación de payload base64url, `name`/`email`, token malformado, ausencia de foto en el estado.
- `authErrorMessages.test.ts`: `VALIDATION_ERROR`, `INVALID_DECLARATION`, `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, `EMAIL_ALREADY_REGISTERED` con `fields: []`, `GOOGLE_INVALID_TOKEN` con `requiresGoogleReauth`, `GOOGLE_NOT_CONFIGURED`, `ACCOUNT_ALREADY_VERIFIED`, `TOO_MANY_RESENDS`, red y 500.
- `useTradesCatalog.test.tsx`: éxito, vacío, error y reintento.
- `authService.test.ts`: catálogo, alta profesional con email y Google, alta cliente con email y Google; payloads exactos y mapeo de errores.

### Integración

- La página muestra el catálogo y permite seleccionar hasta 8 oficios; al llegar a 8 se deshabilitan los no seleccionados.
- “Continuar” con datos válidos (incluido DNI limpio) avanza al paso 2 sin llamar al alta.
- “Volver” conserva datos, DNI y oficios.
- La declaración generada coincide exactamente con el texto del servidor.
- Sin aceptación no se habilita el envío.
- El envío válido con email hace una única llamada y muestra la confirmación con el correo; no llama a `setAuthToken`.
- El envío válido con Google hace una única llamada, guarda `access_token` y muestra la cuenta activa.
- Un doble clic no duplica la solicitud.
- 409 de email muestra el mensaje principal, permite corregir el correo y ofrece reenvío secundario.
- `409 DNI_ALREADY_REGISTERED` se asocia al DNI.
- `400 INVALID_DNI` se asocia al DNI.
- Reenvío exitoso, `ACCOUNT_ALREADY_VERIFIED` y `TOO_MANY_RESENDS`.
- `INVALID_DECLARATION` se asocia a oficios o aceptación.
- Catálogo vacío o con error bloquea el avance y ofrece reintento.
- Al recargar el catálogo, los códigos desaparecidos se eliminan de `selectedCodes` y se muestra el error.
- Error de red conserva datos y permite reintentar.
- `403 GOOGLE_INVALID_TOKEN` conserva el formulario, deshabilita el envío y pide renovar el token; al renovarlo se puede reintentar.
- `503 GOOGLE_NOT_CONFIGURED` vuelve a email, desbloquea el correo y conserva el resto.
- Con Google, el clic no crea cuenta ni guarda sesión; autocompleta nombre/email; ambos de solo lectura; foto no renderizada.
- Con Google, el formulario exige contraseña, DNI y, en profesional, oficios y declaración.
- El envío con Google incluye `id_token`, `dni`, `password` y, en profesional, `trades` y `declaration_accepted`; no incluye nombre, email ni foto.
- No existe pantalla de “completar perfil”.
- Cliente: DNI en email y Google; Google no crea cuenta ni sesión al tocar el botón; el alta completa guarda `access_token`; errores reales asociados a campos.

### Regresión

- `ClientRegisterPage.test.tsx`, `ClientRegisterForm.test.tsx`, `PasswordRequirementList.test.tsx`, `VerifyAccountPage.test.tsx` y `App.test.tsx` deben seguir pasando.
- El copy neutro de `/verificar-cuenta` no debe mencionar “cliente” ni “profesional”.
- Los tests de cliente se actualizan para el DNI y el nuevo flujo de Google conforme a `client-deltas.md`; `specs/01-registro-de-cuenta-para-cliente` no se modifica.
- La verificación manual de SC-005 se registra en `quickstart.md` y se ejecuta en la fase Polish.

## Risks and Mitigations

| Riesgo | Mitigación |
|---|---|
| Confundir el 409 de profesional (`fields: []`) con el de cliente (`resend_verification`). | La página profesional detecta `EMAIL_ALREADY_REGISTERED` y ofrece reenvío siempre como opción secundaria; no usa el helper de cliente. |
| Enviar un DNI con puntos o espacios y recibir `400 INVALID_DNI`. | `sanitizeDni` se aplica en `onChange` y antes de enviar; se prueba con puntos, espacios y guiones. |
| Truncar un DNI de 9 dígitos y crear una cuenta con un valor incorrecto. | No se trunca; se conserva el valor limpio y se muestra el error. |
| Perder ceros a la izquierda al convertir el DNI a número. | `dni` es `string` en todo el flujo. |
| Mostrar un nombre editable con Google que el backend ignora. | Nombre y email de solo lectura; la declaración usa el nombre del `id_token`, igual que el servidor. |
| Reenviar un `id_token` vencido tras `403 GOOGLE_INVALID_TOKEN`. | Se marca `google.status = 'expired'`, se anula el token y se exige renovarlo antes de reintentar; los demás datos se conservan. |
| Perder el formulario al vencer el token de Google. | El estado vive en la página, no en el componente del botón; el 403 no reinicia `values`, `selectedCodes`, `declarationAccepted` ni `step`. |
| Prometer “cuenta ya verificada” al reutilizar un enlace. | El verify real devuelve `410 TOKEN_EXPIRED` para usado o vencido; el copy dice “enlace vencido o ya utilizado”. |
| Mostrar mensajes del backend en inglés. | `authErrorMessages.ts` centraliza copy español por código/campo; no se renderiza `message` técnico. |
| Romper el registro de clientes al tocar componentes compartidos. | Cambios aditivos; se usa un aviso profesional propio; el delta de cliente se cubre con regresión. |
| Depender de una lista hardcodeada de oficios. | El catálogo se carga desde `GET /api/v1/trades` con estados de error/vacío; no hay constantes de oficios en la UI. |
| Desalinear el texto mostrado con el registrado por el servidor. | `buildDeclarationText` replica exactamente la composición de `DeclarationValidator`; con Google usa el nombre del token. |
| El enlace del correo apunta a un puerto/ruta incorrectos. | `APP_VERIFICATION_BASE_URL` se documenta en 4173/`/verificar-cuenta`; no se crea alias. |
| Ajustar `PasswordRequirementList` para el carácter especial rompe el flujo de cliente. | Agregar el indicador de forma aditiva, actualizar su test y ejecutar la regresión de cliente. |
| Guardar `authToken` por error tras el alta profesional con email. | Probar explícitamente que un `201` de email no llama a `setAuthToken`; el de Google sí lo hace con `access_token`. |
| Diferencia de `maxLength` de email entre contratos (255 vs 254). | Validar con 254 en ambos roles. |
| Cambiar el Google de cliente y romper el flujo actual. | Se aísla en la fase de deltas de cliente, se documenta en `client-deltas.md` y se cubre con tests de regresión. |
| Enviar nombre, email o foto como datos de confianza. | Los payloads de Google solo incluyen `id_token`, `dni`, `password` y, en profesional, `trades` y `declaration_accepted`; la foto no se renderiza. |
| Introducir una pantalla de “completar perfil”. | El formulario completo es el único paso; se prueba que tras el alta no hay una segunda captura. |
| El paso 2 se pierde al recargar. | Es el comportamiento especificado: recarga vuelve al paso 1 y no crea datos. |

## Complexity Tracking

*No hay violaciones constitucionales ni patrones innecesarios. Se reutilizan React Router, Axios, Vitest, React Testing Library y las clases de `docs/ui-reference/base.html`.*

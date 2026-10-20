# Tasks: Registro de Profesionales en Frontend

**Input**: Design documents from `/specs/02-registro-de-cuenta-para-profesional/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Contrato**: sincronizado con `altoque_backend` (`01-registro-de-cuenta-para-cliente` v1.1.0 y `02-registro-de-cuenta-para-profesional` v1.1.0). **No hay tareas bloqueadas ni marcadas como dependencia de backend.**

**Tests**: Incluidos porque el plan, el quickstart y los criterios de aceptación requieren cobertura automatizada y regresión del registro de clientes. Escribir las pruebas antes de la implementación correspondiente y verificar que fallan.

**Organization**: Tareas agrupadas por historia de usuario para permitir implementación y validación independiente. El MVP es la Historia 1 (P1).

> **Alcance**: DNI y Google profesional están integrados en Phase 1–4; los deltas de cliente, en Phase 7; el cierre, en Phase 8. El documento termina en T050.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencia de tareas incompletas).
- **[Story]**: historia de usuario a la que pertenece la tarea (`[US1]`, `[US2]`, `[US3]`, `[US4]`, `[DELTA]`).
- Todas las rutas son relativas a la raíz del repositorio.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Tipos base, estado interno y estilos compartidos necesarios para todas las historias.

- [x] T001 [P] Agregar a `src/types/auth.ts` los DTOs reales: `Trade { code: string; name: string }`; `ProfessionalRegisterRequest { full_name; email; password; dni; trades: string[]; declaration_accepted: true }`; `ProfessionalRegisterResponse { user_id; professional_id; email; message; verification_required: true }`; `ProfessionalGoogleRegisterRequest { id_token; dni; password; trades; declaration_accepted: true }`; `ProfessionalGoogleRegisterResponse { user_id; professional_id; full_name; email; profile_photo_url?: string | null; access_token; message; verification_required: false }`; `RegisterClientRequest` con `dni`; `RegisterGoogleRequest { id_token; dni; password }`; `RegisterGoogleResponse` con `profile_photo_url?: string | null`; `VerifyEmailResponse { message; accessToken: string }`. Agregar `INVALID_DNI` y `DNI_ALREADY_REGISTERED` a `AuthErrorCode` y extender `AuthServiceContract` con `listTrades()`, `registerProfessional()` y `registerProfessionalWithGoogle()`.
- [x] T002 [P] Crear `src/types/professionalRegistration.ts` con `ProfessionalRegistrationStep = 1 | 2`, `ProfessionalRegistrationMethod = 'email' | 'google'`, `ProfessionalAccountValues` (incluye `dni`), `ProfessionalFieldErrors` (`full_name`, `email`, `password`, `dni`, `trades`, `declaration_accepted`), `GoogleStatus` (`idle | authorizing | ready | expired | unavailable | error`), `GoogleAuthState`, `GoogleIdentity`, `TradesCatalogStatus`, `TradesCatalogState` y `ResendFeedback`.
- [x] T003 [P] Agregar en `src/index.css` el modificador `.reg-page.reg-pro` (`--accent: var(--cblue)`, `--on-accent: #ffffff`, `--ctint: var(--tint-b)`, `--cdeep: var(--blue)`) y portar desde `docs/ui-reference/base.html` las clases `.dd`, `.list`, `.list.open`, `.list label`, `.chips`, `.chip` y `.ph`, más los ajustes scoped `.reg-pro .req` y `.reg-pro .btn.out.c`. `.req` ya existe en `src/index.css`; no se porta desde `base.html`.

**Checkpoint**: Tipos y estilos base listos; no hay aún flujo visible.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Servicio, validaciones, DNI, decodificación de Google, mapeo de errores, catálogo y confirmación compartida que bloquean las historias.

**⚠️ CRITICAL**: Ninguna historia de usuario puede comenzar hasta completar esta fase.

### Tests first

- [x] T004 [P] Agregar pruebas en `src/services/authService.test.ts`: `GET /api/v1/trades`; `POST /api/v1/register/professional` con `dni`; `POST /api/v1/register/professional/google` con `id_token`, `dni`, `password`, `trades` y `declaration_accepted`; `POST /api/v1/register` con `dni`; `POST /api/v1/register/google` con `id_token`, `dni` y `password`. Verificar payloads exactos, respuestas `201`, `profile_photo_url` opcional y mapeo de `400 INVALID_DNI`, `400 INVALID_DECLARATION`, `403 GOOGLE_INVALID_TOKEN` y `409 DNI_ALREADY_REGISTERED`.
- [x] T005 [P] Crear `src/utils/dni.test.ts`: `sanitizeDni` elimina puntos, espacios, guiones y letras; acepta 7 y 8 dígitos; rechaza 6 y 9; conserva ceros a la izquierda; no trunca un valor de 9 dígitos; `normalizeDni` devuelve solo dígitos.
- [x] T006 [P] Agregar pruebas en `src/utils/professionalRegistration.test.ts`: nombre recortado y máximo 255; correo recortado, minúsculas y máximo 254; contraseña 8–20 con mayúscula, minúscula y `/ # $ %`; oficios 1–8; texto exacto de la declaración con uno y varios oficios en orden de selección.
- [x] T007 [P] Crear `src/utils/googleIdentity.test.ts`: decodificación base64url del payload; obtención de `name` o `given_name` + `family_name` y `email`; token malformado devuelve `null`; `picture` no forma parte del resultado.
- [x] T008 [P] Agregar pruebas del mapeo de errores en `src/utils/authErrorMessages.test.ts`: `VALIDATION_ERROR` con `dni`; `INVALID_DNI`; `DNI_ALREADY_REGISTERED` con `isDuplicateDni`; `INVALID_DECLARATION` con `declaration_accepted` y `trades[i]`; `EMAIL_ALREADY_REGISTERED` con `fields: []`; `GOOGLE_INVALID_TOKEN` con `isGoogleTokenInvalid` y `requiresGoogleReauth`; `GOOGLE_NOT_CONFIGURED`; `ACCOUNT_ALREADY_VERIFIED`; `TOO_MANY_RESENDS`; error de red e `INTERNAL_ERROR`.
- [x] T009 [P] Agregar pruebas de `useTradesCatalog` en `src/hooks/useTradesCatalog.test.tsx`: carga exitosa, respuesta vacía, error de red, `500` y reintento.

### Implementation

- [x] T010 [P] Implementar en `src/services/authService.ts`: `listTrades()` (`GET /api/v1/trades`), `registerProfessional()` (`POST /api/v1/register/professional`), `registerProfessionalWithGoogle()` (`POST /api/v1/register/professional/google`) y `registerWithGoogle()` con `id_token` + `dni` + `password` (`POST /api/v1/register/google`). `registerClient` acepta `dni`. Reutilizar `mapError`/`AuthApiError` y conservar `verifyEmail` y `resendVerification`.
- [x] T011 [P] Implementar `src/utils/dni.ts`: `sanitizeDni(raw)` con `raw.replace(/[^0-9]/g, '')`, `validateDni(value)` con `^[0-9]{7,8}$` y `normalizeDni(raw)`.
- [x] T012 [P] Implementar en `src/utils/professionalRegistration.ts` `normalizeName`, `normalizeEmail`, validadores de nombre/correo/contraseña/DNI/oficios y `buildDeclarationText(fullName, trades)` con el texto exacto: `Yo, {nombre}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: {nombres separados por coma y espacio}.`
- [x] T013 [P] Implementar `src/utils/googleIdentity.ts`: decodificar el payload del `id_token` sin validar la firma, devolver `{ full_name, email }` o `null`, ignorar `picture` y no usarlo como dato de confianza.
- [x] T014 [P] Implementar en `src/utils/authErrorMessages.ts` el mapeo a español por código y campo, incluyendo `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, el 409 profesional con `fields: []`, `GOOGLE_INVALID_TOKEN` con `requiresGoogleReauth`, `GOOGLE_NOT_CONFIGURED` y sin renderizar mensajes técnicos en inglés. Exponer `mapProfessionalRegistrationError(error: unknown): ProfessionalRegistrationErrorMapping` y `mapClientRegistrationError(error: unknown): ClientRegistrationErrorMapping` según `contracts/error-mapping.ts`, ambos con `fieldErrors`, `formError`, `code`, `status`, `isDuplicateEmail`, `isDuplicateDni`, `isGoogleTokenInvalid`, `requiresGoogleReauth` e `isGoogleNotConfigured`.
- [x] T015 [P] Implementar `useTradesCatalog` en `src/hooks/useTradesCatalog.ts`: carga al montar, estados `loading/success/empty/error`, `reload()` y protección contra actualizaciones tras el desmontaje.
- [x] T016 Implementar `ProfessionalVerificationNotice` en `src/components/auth/professional/ProfessionalVerificationNotice.tsx` con dos variantes: email pendiente (correo, estado pendiente, vista `.mail`, reenvío con cooldown de 30 s, `ACCOUNT_ALREADY_VERIFIED`, `TOO_MANY_RESENDS`, error de red y “Volver al inicio”) y cuenta activa de Google (“Tu cuenta profesional ya está activa”, “Continuar a la aplicación” → `/` y “Volver al inicio”). No mostrar el texto de la declaración.

**Checkpoint**: Fundación lista: servicio, DNI, Google, catálogo, validaciones, errores y confirmación disponibles.

---

## Phase 3: User Story 1 — Registro de Profesional en dos pasos con declaración jurada (Priority: P1) 🎯 MVP

**Goal**: Permitir que un visitante complete los datos de cuenta, DNI y oficios, revise la declaración generada, la acepte y cree la cuenta con una única solicitud, con email o con Google.

**Independent Test**: Completar el paso 1 “Datos de cuenta” con datos válidos, DNI y un oficio, avanzar al paso 2, verificar el texto exacto de la declaración, aceptarla y confirmar. Con email debe mostrarse la confirmación de cuenta pendiente y no debe existir ninguna llamada de registro antes del paso 2 ni haberse guardado sesión. Con Google, el botón no debe crear cuenta ni sesión, el 201 debe devolver `access_token`, guardarse la sesión y mostrarse la cuenta activa.

### Tests for User Story 1

- [x] T017 [P] [US1] Crear `src/components/auth/professional/TradeMultiSelect.test.tsx` y probar: opciones del catálogo, chips en orden de selección, máximo 8, deshabilitado de no seleccionados al llegar a 8, estados loading/error/empty con reintento y ausencia de texto libre.
- [x] T018 [P] [US1] Crear `src/components/auth/professional/GoogleRegisterButton.test.tsx` y probar: estado `authorizing`, obtención del `id_token`, autocompletado de nombre/email, ausencia de alta y de `setAuthToken`, cancelación, script no disponible y estado `expired` con reintento.
- [x] T019 [P] [US1] Crear `src/components/auth/professional/ProfessionalAccountStep.test.tsx` y probar: título “Datos de cuenta”; campos nombre/correo/contraseña/DNI; limpieza de DNI con puntos, espacios y guiones; pegado de `123.456.789` conserva 9 dígitos y muestra el error sin truncar; DNI de 7 y 8 dígitos; errores de 6/9 dígitos; cinco indicadores de contraseña; “Mostrar contraseña”; normalización al continuar; bloqueo con oficios vacíos; con Google, nombre y email de solo lectura y contraseña/DNI editables y obligatorios.
- [x] T020 [P] [US1] Crear `src/components/auth/professional/ProfessionalDeclarationStep.test.tsx` y probar: texto exacto, chips de oficios, checkbox obligatorio, botón deshabilitado sin aceptación, “Volver”, envío, bloqueo por `google.status === 'expired'` y bloque de correo/DNI duplicado.
- [x] T021 [P] [US1] Crear `src/pages/ProfessionalRegisterPage.test.tsx` y probar: paso 1 no llama al alta; avance al paso 2; declaración exacta; payload de email `{ full_name, email, password, dni, trades, declaration_accepted: true }`; payload de Google `{ id_token, dni, password, trades, declaration_accepted: true }`; una sola llamada; éxito email sin `setAuthToken`; éxito Google con `setAuthToken(access_token)`; “Volver” conserva datos; doble clic no duplica.

### Implementation for User Story 1

- [x] T022 [P] [US1] Implementar `src/components/auth/professional/TradeMultiSelect.tsx` con botón `.dd`, chips `.chips/.chip`, placeholder `.ph`, lista `.list` de checkboxes, máximo 8, deshabilitado de no seleccionados al llegar a 8, cierre con Escape/clic fuera, `aria-expanded`/`aria-controls` y estados de catálogo.
- [x] T023 [P] [US1] Ajustar `src/components/auth/PasswordRequirementList.tsx` para mostrar cinco indicadores separados (longitud, mayúscula, minúscula, carácter especial `/ # $ %` y conjunto de caracteres permitidos), actualizar `src/components/auth/PasswordRequirementList.test.tsx` y validar la regresión del registro de clientes; el cambio debe ser aditivo.
- [x] T024 [P] [US1] Implementar `src/components/auth/professional/GoogleRegisterButton.tsx`: cargar Google Identity Services con `VITE_GOOGLE_CLIENT_ID`, estados `idle/authorizing/ready/expired/unavailable/error`, decodificar nombre/email con `googleIdentity`, no crear cuenta ni sesión, permitir renovar el token tras `403 GOOGLE_INVALID_TOKEN` y manejar cancelación/script no disponible.
- [x] T025 [P] [US1] Implementar `src/components/auth/professional/ProfessionalAccountStep.tsx` con el título “Datos de cuenta”, nombre, correo, contraseña, `PasswordRequirementList`, “Mostrar contraseña”, DNI (`inputMode="numeric"`, `autoComplete="off"`, `maxLength={20}`, `onChange`/`onPaste` con `sanitizeDni`), `GoogleRegisterButton` y `TradeMultiSelect`, y botón “Continuar”. Con Google, nombre y email `readOnly`/`aria-readonly`; contraseña y DNI siguen editables.
- [x] T026 [P] [US1] Implementar `src/components/auth/professional/ProfessionalDeclarationStep.tsx` con chips, texto generado, checkbox “Acepto la declaración jurada”, nota, “Volver” y “Crear cuenta” deshabilitado sin aceptación, durante el envío o cuando Google requiere reautorización.
- [x] T027 [US1] Implementar `src/pages/ProfessionalRegisterPage.tsx`: layout `.reg-page.reg-pro`/`.reg-lay`/`.reg-info`/`.card-wrap`/`.peek`; estado de los dos pasos con el paso 1 titulado “Datos de cuenta”; catálogo; validación del paso 1; construcción de la declaración; envío único por email o Google; `isSubmitting`; confirmación email con `ProfessionalVerificationNotice` y sin `setAuthToken`; confirmación Google con `setAuthToken(access_token)` y cuenta activa. Al recargar el catálogo, eliminar de `selectedCodes` los códigos que ya no existan y mostrar el error correspondiente.
- [x] T028 [US1] Registrar `/registro/profesional` en `src/App.tsx` dentro de `AppRoutes`, sin alterar las rutas existentes.

**Checkpoint**: La Historia 1 debe funcionar de punta a punta en `/registro/profesional` con registro exitoso por email y por Google.

---

## Phase 4: User Story 2 — Validaciones y manejo de errores del servidor (Priority: P2)

**Goal**: Mostrar errores locales y del backend en el campo o paso correcto, conservar datos y ofrecer recuperación ante correo duplicado, DNI duplicado, declaración inválida, token de Google vencido, Google no configurado, catálogo no disponible y fallas de red.

**Independent Test**: Provocar cada error y comprobar que el mensaje aparece en el campo/paso correcto, que los datos se conservan y que se puede reintentar sin duplicar cuentas.

### Tests for User Story 2

- [x] T029 [P] [US2] Crear `src/pages/ProfessionalRegisterPage.errors.test.tsx` y probar: `400 INVALID_DNI` bajo DNI; `409 DNI_ALREADY_REGISTERED` bajo DNI; `409 EMAIL_ALREADY_REGISTERED` con `fields: []` y reenvío secundario; `ACCOUNT_ALREADY_VERIFIED`; `TOO_MANY_RESENDS`; `INVALID_DECLARATION` con `declaration_accepted` y `trades[0]`; `VALIDATION_ERROR` de cuenta; `403 GOOGLE_INVALID_TOKEN` con datos conservados y bloqueo del reenvío; `503 GOOGLE_NOT_CONFIGURED`; red/500; catálogo vacío con bloqueo; reconciliación de `selectedCodes` al recargar el catálogo con un código eliminado; y “Corregir correo”.
- [x] T030 [US2] Integrar `mapProfessionalRegistrationError` en `src/pages/ProfessionalRegisterPage.tsx` según `contracts/error-mapping.ts`: asociar `fieldErrors` a `full_name`, `email`, `password`, `dni`, `trades` y `declaration_accepted`, usar `formError` para el error general, conservar `step` y ofrecer “Corregir datos” cuando el error sea de cuenta.
- [x] T031 [P] [US2] Implementar en `src/components/auth/professional/ProfessionalDeclarationStep.tsx` el bloque de correo duplicado: mensaje principal “Ya existe una cuenta de AlToque con ese correo.”, acción “Corregir correo”, reenvío como opción secundaria y error de DNI duplicado asociado al campo.
- [x] T032 [US2] Implementar en `src/pages/ProfessionalRegisterPage.tsx` el handler de reenvío para el 409 y la confirmación: llamada a `authService.resendVerification`, feedback de éxito, `ACCOUNT_ALREADY_VERIFIED`, `TOO_MANY_RESENDS` y error de red; conectar `ProfessionalVerificationNotice` y el bloque de duplicado.
- [x] T033 [US2] Implementar el manejo de `403 GOOGLE_INVALID_TOKEN` en `ProfessionalRegisterPage` y `GoogleRegisterButton`: conservar `values`, `selectedCodes`, `declarationAccepted` y `step`; marcar `google.status = 'expired'` y `idToken = null`; mostrar “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.”; deshabilitar “Crear cuenta” hasta renovar; al reintentar, reemplazar solo el token/identidad. Cubrir con tests de integración.
- [x] T034 [US2] Implementar el manejo de `503 GOOGLE_NOT_CONFIGURED`: informar que Google no está disponible, volver a `method = 'email'`, desbloquear el correo y conservar nombre, contraseña, DNI, oficios y aceptación. Cubrir con tests de integración.

**Checkpoint**: Los errores principales se muestran en español, sin perder datos; DNI y token de Google vencido tienen recuperación específica.

---

## Phase 5: User Story 3 — Confirmación y verificación de la cuenta por correo (Priority: P2)

**Goal**: Confirmar que la cuenta creada con email quedó pendiente, permitir el reenvío y activar la cuenta desde `/verificar-cuenta` con copy neutro para clientes y profesionales. Las cuentas con Google no pasan por esta pantalla.

**Independent Test**: Registrarse con email, ver el correo de confirmación, abrir el enlace, verificar que se guarda la sesión y que el copy no menciona un rol; probar enlace inválido/vencido y cuenta ya activa. Registrarse con Google y comprobar que se muestra la cuenta activa y no se envía correo.

### Tests for User Story 3

- [x] T035 [P] [US3] Crear `src/components/auth/professional/ProfessionalVerificationNotice.test.tsx` y probar: correo visible, reenvío exitoso con cooldown, `ACCOUNT_ALREADY_VERIFIED`, `TOO_MANY_RESENDS`, error de red, “Volver al inicio” y variante de cuenta activa de Google con “Continuar a la aplicación”.
- [x] T036 [P] [US3] Extender `src/pages/VerifyAccountPage.test.tsx` para comprobar: copy de éxito sin “cliente”/“profesional”, “Volver al inicio” solo en error, éxito conserva “Continuar a la aplicación”, `INVALID_TOKEN` en español, `TOKEN_EXPIRED`, `accessToken` obligatorio y reenvío con `ACCOUNT_ALREADY_VERIFIED`.

### Implementation for User Story 3

- [x] T037 [US3] Actualizar `src/pages/VerifyAccountPage.tsx`: copy de éxito neutro, “Volver al inicio” **solo como CTA de error**, éxito conserva “Continuar a la aplicación”, traducción de `INVALID_TOKEN`/`TOKEN_EXPIRED`/red/500, guardado de `accessToken` (obligatorio en ambos roles) y manejo de `ACCOUNT_ALREADY_VERIFIED` en el reenvío. No cambiar el endpoint, el procesamiento del token ni la lógica de reenvío.

**Checkpoint**: La verificación funciona igual para ambos roles y los errores visibles están en español.

---

## Phase 6: User Story 4 — Acceso visible al registro de Profesional (Priority: P3)

**Goal**: Ofrecer un acceso visible y diferenciado al registro profesional sin afectar el acceso de clientes.

**Independent Test**: Desde el header, encontrar “Soy profesional” y navegar a `/registro/profesional`; comprobar que “Crear cuenta” sigue llevando a `/registro/cliente`.

### Tests for User Story 4

- [x] T038 [P] [US4] Crear `src/components/layout/Header.test.tsx` y probar que “Soy profesional” apunta a `/registro/profesional` y que “Crear cuenta” conserva `/registro/cliente`.
- [x] T039 [P] [US4] Extender `src/App.test.tsx` para comprobar que `/registro/profesional` renderiza la página profesional y que las rutas existentes siguen funcionando.

### Implementation for User Story 4

- [x] T040 [US4] Agregar en `src/components/layout/Header.tsx` el enlace “Soy profesional” con estilo outline diferenciado y `aria-label` “Registrarme como profesional”, manteniendo intacto “Crear cuenta”.

**Checkpoint**: El acceso profesional es descubrible y el flujo de cliente permanece igual.

---

## Phase 7: Deltas de cliente — DNI y flujo completo con Google (Priority: P2)

**Goal**: Incorporar al registro de cliente el DNI obligatorio y el nuevo flujo de Google con formulario completo, sin crear cuenta ni sesión al tocar el botón y sin modificar `specs/01-registro-de-cuenta-para-cliente`.

**Independent Test**: En `/registro/cliente`, completar el alta con email y DNI; tocar Google y comprobar que solo autocompleta nombre/email; completar contraseña y DNI; confirmar y verificar que el 201 devuelve `access_token`, que se guarda la sesión y que la cuenta queda activa. Probar `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, `EMAIL_ALREADY_REGISTERED`, `403 GOOGLE_INVALID_TOKEN` y `503 GOOGLE_NOT_CONFIGURED`.

### Tests for User Story 5 (delta)

- [x] T041 [P] [DELTA] Reescribir las expectativas de Google de `src/components/auth/ClientRegisterForm.test.tsx` y `src/pages/ClientRegisterPage.test.tsx` (los tests actuales afirman el alta inmediata) y ampliar: DNI con limpieza de puntos/espacios/guiones; pegado de `123.456.789` conserva 9 dígitos y muestra error sin truncar; 7 y 8 dígitos válidos; 6/9 inválidos; payload de email con `dni`; al tocar Google no se registra ni se guarda sesión; nombre/email de solo lectura; foto no renderizada; contraseña y DNI obligatorios; payload de Google con `id_token` + `dni` + `password`; `access_token` guardado al confirmar; probar el copy de `mapClientRegistrationError` para `INVALID_DNI`, `DNI_ALREADY_REGISTERED`, `GOOGLE_INVALID_TOKEN` y `GOOGLE_NOT_CONFIGURED`; sin pantalla de “completar perfil”.
- [x] T042 [DELTA] Agregar el campo DNI a `src/components/auth/ClientRegisterForm.tsx` usando el `RegisterClientRequest` ya actualizado en T001, con `sanitizeDni` en `onChange`/`onPaste`, `inputMode="numeric"`, `maxLength={20}`, label, ayuda y errores accesibles. Enviar `full_name`, `email`, `password` y `dni` en el alta con email.
- [x] T043 [DELTA] Implementar en cliente el estado de Google: `id_token` solo autocompleta nombre/email; ambos de solo lectura; foto ignorada; contraseña y DNI obligatorios; el formulario completo es el único paso; no crear cuenta ni sesión al tocar el botón.
- [x] T044 [DELTA] Integrar en `ClientRegisterPage` el `authService.registerWithGoogle` ya actualizado en T010 (`id_token` + `dni` + `password`), guardar la sesión recién al recibir el `201` y mostrar la cuenta activa.
- [x] T045 [DELTA] Integrar `mapClientRegistrationError` en `ClientRegisterForm`/`ClientRegisterPage` y reemplazar los renders de `serverError.message` por copy mapeado: `400 INVALID_DNI`/`VALIDATION_ERROR`, `409 DNI_ALREADY_REGISTERED`, `409 EMAIL_ALREADY_REGISTERED` con `resend_verification`, `403 GOOGLE_INVALID_TOKEN` (conservar datos y pedir nuevo token), `503 GOOGLE_NOT_CONFIGURED` (volver a email y desbloquear correo) y red/500. Mostrar la cuenta activa al confirmar con Google y no mostrar verificación pendiente.

**Checkpoint**: El cliente registra con DNI y Google según el contrato real; el alta con email y la verificación siguen funcionando; `specs/01-registro-de-cuenta-para-cliente` no se modifica.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validación final, regresión y consistencia.

- [x] T046 [P] Ejecutar `npm run test` usando los scripts de `package.json` y corregir cualquier regresión en suites de cliente, verificación, `PasswordRequirementList` y registro profesional.
- [x] T047 [P] Ejecutar `npm run typecheck` usando los scripts de `package.json` y resolver errores de tipos estrictos en `src/types/`, `src/services/`, `src/hooks/`, `src/utils/`, `src/components/` y `src/pages/`.
- [x] T048 [P] Ejecutar `npm run lint` usando los scripts de `package.json` y resolver advertencias/errores en los archivos nuevos y modificados.
- [x] T049 [P] Ejecutar `npm run build` usando los scripts de `package.json` y verificar que la aplicación compila para producción.
- [x] T050 Revisar copy, accesibilidad y documentación: sin inglés, sin menciones de rol en la verificación compartida, sin texto de declaración expuesto tras el registro, sin formulario externo de declaración y sin pantalla de “completar perfil”; DNI con `inputMode="numeric"` y limpieza; mensaje de token de Google vencido; `contracts/ui-contracts.md`, `quickstart.md`, `research.md` y `checklists/requirements.md` sincronizados. Ejecutar la validación manual de `quickstart.md` (incluidos DNI y Google) y registrar SC-005 con 20 registros válidos.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias; puede comenzar de inmediato.
- **Foundational (Phase 2)**: depende de Phase 1 y bloquea todas las historias.
- **US1 (Phase 3)**: depende de Phase 2.
- **US2 (Phase 4)**: depende de US1 (extiende la página y el paso 2).
- **US3 (Phase 5)**: depende de Phase 2 (aviso) y puede integrarse con US2; la página compartida es independiente.
- **US4 (Phase 6)**: depende de US1 para que la ruta exista.
- **Deltas de cliente (Phase 7)**: depende de Phase 2 (DNI, Google y mapeo de errores) y de la ruta de cliente existente; puede ejecutarse en paralelo con US2/US3.
- **Polish (Phase 8)**: depende de todas las fases anteriores.

### User Story Dependencies

- **US1 (P1)**: independiente tras Foundational. Es el MVP.
- **US2 (P2)**: requiere US1 para tener página, formulario y envío sobre los que mostrar errores.
- **US3 (P2)**: el aviso profesional se implementa en Foundational; la página `/verificar-cuenta` puede trabajarse en paralelo con US2.
- **US4 (P3)**: requiere la ruta de US1; solo agrega el acceso en header.
- **DELTA (P2)**: requiere DNI y Google de Foundational; no depende de US2/US3 para el formulario, pero sí comparte el mapeo de errores.

### Within Each Story

- Pruebas primero; verificar que fallan antes de implementar.
- Tipos/modelos antes de servicios.
- Servicios/utilidades antes de componentes.
- Componentes antes de la página.
- Página antes de la ruta/acceso.
- No iniciar US2 hasta que US1 pase su prueba independiente.

---

## Parallel Opportunities

### Foundational

```text
T004, T005, T006, T007, T008, T009  # pruebas en archivos distintos
T010, T011, T012, T013, T014, T015  # implementaciones en archivos distintos
```

### US1

```text
T017, T018, T019, T020, T021  # pruebas de componentes y página
T022, T023, T024, T025, T026  # componentes/ajuste independientes
```

### US2

```text
T029, T031  # suite de errores y bloque de duplicado
```

### US3

```text
T035, T036  # pruebas de aviso y verificación
```

### US4

```text
T038, T039  # pruebas de header y ruta
```

### Delta de cliente

```text
T041  # suite de cliente
T042, T043  # DNI y estado de Google
```

### Polish

```text
T046, T047, T048, T049  # test, typecheck, lint y build
```

---

## Parallel Example: User Story 1

```text
Task: "T017 TradeMultiSelect tests"
Task: "T018 GoogleRegisterButton tests"
Task: "T019 ProfessionalAccountStep tests"
Task: "T020 ProfessionalDeclarationStep tests"
Task: "T021 ProfessionalRegisterPage integration tests"

Task: "T022 TradeMultiSelect implementation"
Task: "T023 PasswordRequirementList indicator"
Task: "T024 GoogleRegisterButton implementation"
Task: "T025 ProfessionalAccountStep implementation"
Task: "T026 ProfessionalDeclarationStep implementation"
```

Luego, en secuencia: T027 (página) → T028 (ruta) → validar US1.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1 (tipos y estilos).
2. Completar Phase 2 (servicio, DNI, Google, validaciones, errores, catálogo, aviso).
3. Completar Phase 3 (US1).
4. **STOP and VALIDATE**: probar el flujo de dos pasos, la declaración exacta, el payload único con DNI, el éxito por email sin token y el éxito por Google con `access_token`.
5. Demostrar el MVP en `/registro/profesional`.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. US1 → registro exitoso por email y Google (MVP).
3. US2 → errores y recuperación, incluido token de Google vencido.
4. US3 → verificación compartida neutral.
5. US4 → acceso desde header.
6. Deltas de cliente → DNI y Google en cliente.
7. Polish → regresión, tipos, lint, build, SC-005 y quickstart.

### Parallel Team Strategy

1. Todo el equipo completa Setup + Foundational.
2. Una persona toma US1; otra puede preparar pruebas de US3 (aviso/verificación) sin tocar la página de registro.
3. Al terminar US1: una persona toma US2, otra US4 y otra el delta de cliente.
4. US3 se integra al final; Polish valida todo junto.

---

## Notes

- `[P]` indica archivos distintos y sin dependencia de una tarea incompleta.
- Cada tarea debe dejar el repositorio compilable cuando corresponda.
- No se modifican `specs/01-registro-de-cuenta-para-cliente`, el backend ni `docs/ui-reference/base.html`; los cambios de cliente se implementan según `client-deltas.md`.
- El 409 profesional de email usa `fields: []`; no reutilizar la lógica de `resend_verification` del cliente. El 409 de cliente sí incluye la marca.
- La declaración nunca se envía como texto; solo `declaration_accepted: true`.
- La URL de verificación se configura en el backend, no se agrega `/verify` en el frontend.
- `PasswordRequirementList` debe conservar el comportamiento de cliente y mostrar el carácter especial separado del conjunto permitido.
- Tras un `201` de email no se guarda `authToken`; la sesión se inicia al verificar el correo. Tras un `201` de Google se guarda `access_token` y la cuenta queda activa.
- DNI: el frontend limpia puntos, espacios y guiones; valida `^[0-9]{7,8}$`; conserva ceros a la izquierda y no trunca valores de 9 dígitos.
- Con Google, el botón no crea cuenta ni guarda sesión; el formulario completo es obligatorio, nombre y email son de solo lectura y la foto no se muestra.
- El alta con Google envía `id_token`, `dni`, `password` (+ `trades` y `declaration_accepted`); no envía nombre, email ni foto como datos de confianza.
- `403 GOOGLE_INVALID_TOKEN` significa token inválido **o vencido**: conservar datos, pedir un token nuevo y no reenviar el viejo.
- No existe una pantalla de “completar perfil”.
- Evitar tareas vagas y conflictos de edición simultánea sobre el mismo archivo.

# UI Contracts — Registro de Profesionales

**Referencia visual obligatoria**: `docs/ui-reference/AlToque_flujo_completo_v2.html`.
**Rutas**: `/registro` (selector de rol y formulario en una misma vista); accesos directos `/registro/cliente` y `/registro/profesional` con el rol preseleccionado.
**Identidad**: Cliente (verde `--cred`) y Profesional (azul `--cblue`) en la misma ventana.
**Contrato**: sincronizado con `altoque_backend` v1.1.0 (`contracts/backend-contract.md`). DNI y Google forman parte del flujo normal; no hay dependencias pendientes.

---

## 1. Estructura de pantalla

```text
App
└── /registro
    └── RegisterPage
        ├── RoleChooser (misma vista, sin recarga)
        │   ├── h1                           "¿Cómo querés usar AlToque?"
        │   ├── div.cards[data-a]
        │   │   ├── article.k.c              "Soy cliente" + "Crear cuenta de cliente →"
        │   │   └── article.k.p              "Soy profesional" + "Crear cuenta de profesional →"
        │   └── button.back
        └── /registro/cliente | /registro/profesional (mismo RegisterPage)
            └── div.reg-view[.reg-pro]
                ├── button.back
                ├── div.brand-bar > div.logo.inv
                └── div.reg-wrap > div.reg-lay
                    ├── div.reg-info
                    │   ├── span.lb              "Soy cliente" / "Soy profesional"
                    │   ├── h2                   título del rol
                    │   └── ul > li              tres beneficios
                    └── div.card-wrap
                        ├── span.peek svg        casa o maletín
                        └── ClientRegistrationFlow | ProfessionalRegistrationFlow
                            ├── ClientRegisterForm
                            ├── ProfessionalAccountStep   (step 1)
                            ├── ProfessionalDeclarationStep (step 2)
                            └── VerificationNotice / ProfessionalVerificationNotice
```

El selector de rol y el formulario comparten la misma vista de pantalla completa. El botón “Volver” regresa al selector y conserva la alternancia de rol; no hay dos pantallas independientes.

---

## 2. Tokens y clases

### 2.1 Tokens de Profesional

| Token | Valor | Uso |
|---|---|---|
| `--cblue` | `#035C97` | Acento principal de Profesional. |
| `--cblued` | `#024A7A` | Variante oscura. |
| `--tint-b` | `#E4EEF8` | Fondo suave de chips, badges y estados. |
| `--blue` | `#035C97` | Texto/outline sobre fondo claro. |
| `--card` | `#FFFFFF` | Fondo de la tarjeta. |
| `--muted` | `#5C6670` | Texto secundario. |
| `--line` | `#E2E9F0` | Bordes. |
| `--red` | `#D92D20` | Errores. |

Modificador requerido:

```css
.reg-page.reg-pro {
  --accent: var(--cblue);
  --on-accent: #ffffff;
  --ctint: var(--tint-b);
  --cdeep: var(--blue);
}
```

### 2.2 Clases reutilizadas de `AlToque_flujo_completo_v2.html`

| Clase | Uso |
|---|---|
| `.reg-page`, `.reg-lay`, `.reg-info`, `.card-wrap`, `.peek`, `.card` | Layout y tarjeta. |
| `.lb` | Badge “Soy profesional”. |
| `.fl`, `.f` | Etiquetas y campos. |
| `.hint` | Ayuda de contraseña y DNI. |
| `.req` | Requisitos de contraseña. Ya existe en `src/index.css`; no se porta desde la referencia visual. |
| `.showpw` | Mostrar contraseña y checkbox de aceptación. |
| `.dd`, `.list`, `.chips`, `.chip`, `.ph` | Selector múltiple de oficios. |
| `.gbtn`, `.or` | Botón de Google y separador. |
| `.go` | Botón primario. |
| `.btn`, `.btn.out.c`, `.btn.sm` | Botón secundario/outline. |
| `.err`, `.note`, `.ok` | Mensajes. |
| `.check-badge`, `.mail`, `.stack` | Confirmación y reenvío. |
| `.spin` | Indicador de carga. |

Las clases `.dd`, `.list`, `.list.open`, `.list label`, `.chips`, `.chip` y `.ph` existen en la referencia visual pero no en `src/index.css`; se portan sin alterar sus valores visuales.

### 2.3 Ajustes scoped

```css
.reg-pro .req li[data-state="met"] {
  color: var(--cdeep);
}

.reg-pro .req li[data-state="met"]::before {
  color: var(--accent);
}

.reg-pro .btn.out.c {
  color: var(--cdeep);
  border-color: var(--cdeep);
}
```

No se agregan colores, sombras, radios o tipografías fuera de los tokens de la referencia visual.

---

## 3. Componentes y props

### 3.1 `RegisterPage` y flujos de rol

Orquesta la vista unificada: selector de rol, layout de registro y confirmación. Los flujos `ClientRegistrationFlow` y `ProfessionalRegistrationFlow` contienen el estado y las llamadas a `authService`; `RegisterPage` solo aporta la ventana y la alternancia de rol.

```ts
export type RegistrationRole = 'client' | 'professional';

export interface RegisterPageProps {
  /** Rol preseleccionado por acceso directo. Sin rol se muestra el selector. */
  initialRole?: RegistrationRole;
}

export function RegisterPage(props: RegisterPageProps): JSX.Element;
```

`ProfessionalRegistrationFlow` es el único punto que llama a `authService.registerProfessional`, `authService.registerProfessionalWithGoogle` y `authService.resendVerification`. No llama directamente a axios.

Responsabilidades del flujo profesional:
- Mantener `step`, `method`, `values`, `selectedCodes`, `declarationAccepted`, `google`, errores y estados.
- Cargar el catálogo con `useTradesCatalog`; al recargar, eliminar de `selectedCodes` los códigos que ya no existan y mostrar el error correspondiente.
- Validar el paso 1 (incluido el DNI limpio) y avanzar sin request.
- Construir la declaración y enviar una sola vez por el método elegido.
- Email: mostrar la confirmación con el correo de la respuesta; no llamar a `setAuthToken`.
- Google: guardar `access_token` con `setAuthToken` y mostrar la cuenta activa.
- `403 GOOGLE_INVALID_TOKEN`: conservar todos los datos, marcar `google.status = 'expired'`, mostrar el mensaje para volver a tocar Google y bloquear el reenvío hasta renovar el token.
- `503 GOOGLE_NOT_CONFIGURED`: volver a email, desbloquear el correo y conservar los datos.
- Gestionar 409 de email y DNI, reenvío y errores.
- No renderizar la foto de Google ni una pantalla de “completar perfil”.
- No renderizar el formulario externo de declaración.

### 3.2 `ProfessionalAccountStep`

```ts
export interface ProfessionalAccountStepProps {
  values: ProfessionalAccountValues;
  errors: ProfessionalFieldErrors;
  catalog: TradesCatalogState;
  selectedCodes: string[];
  method: 'email' | 'google';
  google: GoogleAuthState;
  onChange: (field: 'full_name' | 'email' | 'password' | 'dni', value: string) => void;
  onBlur: (field: 'full_name' | 'email' | 'password' | 'dni') => void;
  onToggleTrade: (code: string) => void;
  onRetryCatalog: () => void;
  onContinue: () => void;
  onGoogleClick: () => void;
  googleNotice?: { type: 'info' | 'error'; message: string } | null;
}
```

Renderiza un `<form className="card" noValidate>` con:
- `<h2>Datos de cuenta</h2>`
- `<p className="sub">Elegí los oficios que realizás. Después vas a completar una declaración jurada.</p>`
- Botón `.gbtn` “Registrarme con Google”, con aviso `.note`/`.err` si no está disponible o si falla. Al obtener el `id_token`, autocompleta nombre y email; **no crea cuenta ni guarda sesión**.
- Separador `.or` “o completá tus datos”.
- Campos: “Nombre completo”, “Email”, “Contraseña”.
- Con Google, “Nombre completo” y “Email” se muestran de solo lectura (`readOnly`, `aria-readonly="true"`). La contraseña sigue editable.
- `<p className="hint">` con la política de contraseña.
- `<PasswordRequirementList password={values.password} />` con cinco indicadores separados: longitud, mayúscula, minúscula, carácter especial (`/ # $ %`) y conjunto de caracteres permitidos. Si se ajusta el componente compartido, actualizar sus tests y validar regresión de cliente.
- `<label className="showpw">` para “Mostrar contraseña”.
- Campo “DNI”, después de “Mostrar contraseña” y antes del selector de oficios, igual que el mockup. Es obligatorio con email y con Google.
  - `<input type="text" inputMode="numeric" autoComplete="off" maxLength={20} />`.
  - `onChange` aplica `sanitizeDni` (solo dígitos) y `onPaste` sanitiza el texto pegado antes de insertarlo, para que el límite del input no recorte separadores ni pierda dígitos.
  - `aria-invalid` y `aria-describedby` cuando hay error.
  - Ayuda: “Ingresá 7 u 8 números, sin puntos ni espacios.”
- `<TradeMultiSelect />`.
- `<p className="err" role="alert">` para errores generales.
- `<button className="go" type="submit">Continuar</button>`.

No incluye formulario externo de declaración.

#### 3.2.1 Comportamiento del flujo con Google

1. El botón “Registrarme con Google” inicia el consentimiento. Mientras está en curso, muestra estado de carga y se deshabilita.
2. Al recibir el `id_token`, se decodifica el payload (sin validar firma) y se autocompletan nombre y email. En ese momento **no se crea la cuenta ni se guarda sesión**.
3. Nombre y email quedan de solo lectura. La foto de Google no se muestra.
4. La persona completa contraseña, DNI y, en profesional, oficios y declaración. No hay campos opcionales.
5. “Continuar” valida el formulario completo y avanza al paso 2 sin enviar el alta.
6. “Crear cuenta” envía `id_token`, `dni`, `password`, `trades` y `declaration_accepted`; no envía nombre, email ni foto como datos de confianza.
7. Si Google se cancela, el script no está disponible o el proveedor no está configurado, se muestra un aviso, se conservan los datos y no se crea cuenta ni sesión.
8. Si el backend responde `403 GOOGLE_INVALID_TOKEN`, se conserva todo, se marca el token como vencido y se pide volver a tocar el botón.
9. No existe una pantalla de “completar perfil” después del alta.

### 3.3 `GoogleRegisterButton`

```ts
export interface GoogleRegisterButtonProps {
  status: GoogleStatus;
  disabled?: boolean;
  notice?: GoogleNotice | null;
  onIdentity: (idToken: string, identity: GoogleIdentity) => void;
  onStatusChange: (status: GoogleStatus, notice?: GoogleNotice | null) => void;
}
```

- Carga Google Identity Services con `VITE_GOOGLE_CLIENT_ID`.
- Texto: “Registrarme con Google”; en curso, “Conectando con Google…” con `.spin`.
- En `expired`, el botón sigue habilitado para renovar el token y el aviso explica que no se perdió nada.
- En `unavailable`, muestra el aviso de no disponible y permite continuar con email.
- No crea cuenta ni guarda sesión al obtener el `id_token`.

### 3.4 `TradeMultiSelect`

```ts
export interface TradeMultiSelectProps {
  trades: Trade[];
  selectedCodes: string[];
  status: TradesCatalogStatus;
  error: string | null;
  disabled?: boolean;
  onToggle: (code: string) => void;
  onRetry: () => void;
}
```

Comportamiento:
- `status="loading"`: botón `.dd` deshabilitado con “Cargando oficios…”.
- `status="error"`: aviso `.err` y botón “Reintentar”.
- `status="empty"`: aviso “No hay oficios disponibles.” y “Reintentar”.
- `status="success"`: botón `.dd` con `aria-expanded` y lista `.list` (abierta/cerrada).
- Si hay selección, el botón muestra chips `.chips` con `.chip` por cada nombre.
- Sin selección, muestra `<span className="ph">Elegí tus oficios</span>`.
- Cada checkbox está asociado a su label.
- Los no seleccionados se deshabilitan al llegar a 8.
- El orden de `selectedCodes` es el orden de selección.
- Cierra con `Escape` y con clic fuera.
- `aria-controls` apunta al id de la lista; `aria-describedby` al error.

No permite texto libre ni códigos fuera del catálogo.

### 3.5 `ProfessionalDeclarationStep`

```ts
export interface ProfessionalDeclarationStepProps {
  fullName: string;
  email: string;
  selectedTrades: Trade[];
  declarationText: string;
  accepted: boolean;
  errors: ProfessionalFieldErrors;
  formError: string | null;
  isDuplicateEmail: boolean;
  isDuplicateDni: boolean;
  isSubmitting: boolean;
  requiresGoogleReauth: boolean;
  onAcceptedChange: (accepted: boolean) => void;
  onBack: () => void;
  onCorrectEmail: () => void;
  onSubmit: () => void;
  onResendVerification?: (email: string) => Promise<void>;
  resendFeedback?: ResendFeedback;
  isResending?: boolean;
}
```

Renderiza:
- `<h2>Un paso más</h2>`
- `<p className="sub">Para activar tu perfil, revisá y aceptá la declaración jurada sobre los oficios que elegiste.</p>`
- Chips con los oficios seleccionados.
- `<p className="note">` con el texto exacto de la declaración.
- `<label className="showpw">` con el checkbox “Acepto la declaración jurada”.
- `<p className="err">` si no aceptó o si hay error de declaración.
- Error general con `role="alert"`.
- Acciones: “Volver” (`.btn.out.c.sm`) y “Crear cuenta” (`.go`).
- “Crear cuenta” deshabilitado si `!accepted`, `isSubmitting` o `requiresGoogleReauth`.
- Si el error es 409 de email, se muestra el bloque de correo duplicado con “Corregir correo” y “Reenviar verificación” como opción secundaria.
- Si el error es `DNI_ALREADY_REGISTERED`, se muestra el conflicto bajo el DNI y se permite corregirlo; no se crea una cuenta nueva.
- Con Google, el conflicto de email se informa sin ofrecer editar el correo (es de solo lectura); se ofrece reenvío como opción secundaria.

### 3.6 `ProfessionalVerificationNotice`

```ts
export interface ProfessionalVerificationNoticeProps {
  variant: 'email-pending' | 'google-active';
  email?: string;
  onResend?: (email: string) => Promise<void>;
  onContinue?: () => void;
  onBackHome: () => void;
}
```

Variante `email-pending`:
- `<h2>Revisá tu correo</h2>`
- “Te enviamos un enlace de verificación a **{email}**. Tu cuenta de profesional queda pendiente hasta que confirmes tu correo.”
- `.mail`: “Verificá tu cuenta de AlToque” y “Abrí el enlace que te enviamos para activar tu cuenta.”
- Botón “Reenviar verificación” con cooldown.
- Botón “Volver al inicio”.

Variante `google-active`:
- `<h2>Tu cuenta ya está activa</h2>`
- “Tu cuenta profesional se creó con Google y ya está verificada. Podés continuar en AlToque.”
- Botón “Continuar a la aplicación” → `/`.
- Botón “Volver al inicio”.
- No muestra reenvío de verificación.

No muestra el texto de la declaración ni datos privados.

---

## 4. Copy obligatorio

| Contexto | Texto |
|---|---|
| Badge | “Soy profesional” |
| Título del panel | “Ofrezco mis servicios de oficio” |
| Beneficios | “Mostrá tu experiencia y tus trabajos realizados”; “Recibí solicitudes cercanas a tu zona y oficio”; “Construí reputación con reseñas de clientes reales” |
| Título paso 1 | “Datos de cuenta” |
| Subtítulo paso 1 | “Elegí los oficios que realizás. Después vas a completar una declaración jurada.” |
| Botón de Google | “Registrarme con Google” |
| Campo DNI | “DNI” |
| Ayuda de DNI | “Ingresá 7 u 8 números, sin puntos ni espacios.” |
| Error de DNI vacío | “Ingresá tu DNI.” |
| Error de formato de DNI | “El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.” |
| Google no disponible | “El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.” |
| Google autocompletado | “Completá contraseña y DNI para terminar tu registro. El nombre y el email de Google no se pueden editar.” |
| Email de Google de solo lectura | “Email de tu cuenta de Google” |
| Nombre de Google de solo lectura | “Nombre de tu cuenta de Google” |
| Error de Google | “No pudimos completar el registro con Google. Intentá nuevamente o continuá con email.” |
| Token de Google vencido | “El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.” |
| DNI ya registrado | “Ya existe una cuenta con ese DNI.” |
| Formulario incompleto con Google | “Completá todos los campos para crear tu cuenta.” |
| Botón paso 1 | “Continuar” |
| Título paso 2 | “Un paso más” |
| Subtítulo paso 2 | “Para activar tu perfil, revisá y aceptá la declaración jurada sobre los oficios que elegiste.” |
| Checkbox | “Acepto la declaración jurada” |
| Botón de envío | “Crear cuenta” |
| Botón volver | “Volver” |
| Error de aceptación | “Debés aceptar la declaración jurada para crear tu cuenta.” |
| Error de oficios | “Elegí al menos un oficio.” |
| Límite de oficios | “Podés elegir hasta 8 oficios.” |
| Éxito email | “Revisá tu correo” |
| Éxito Google | “Tu cuenta ya está activa” |
| Correo duplicado | “Ya existe una cuenta de AlToque con ese correo.” |
| Reenvío secundario | “Si la cuenta es tuya, podés reenviar la verificación.” |
| Cuenta activa | “La cuenta ya está activa. No es necesario reenviar la verificación.” |
| Límite de reenvíos | “Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.” |
| Error de red | “No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.” |

### 4.1 Declaración exacta

```text
Yo, {nombre completo}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: {nombres separados por coma y espacio}.
```

En email, el nombre está recortado y proviene de `full_name`. En Google, proviene del `id_token` y se muestra de solo lectura. Los oficios se muestran en el orden de selección.

### 4.2 Verificación compartida

En `/verificar-cuenta`:
- Éxito: “¡Cuenta verificada!” y “Tu cuenta ya está activa y tu sesión se inició automáticamente. Ya podés continuar en AlToque.”; el botón de éxito sigue siendo “Continuar a la aplicación” y navega a `/`.
- Error: “También podés volver al inicio.” y botón **de error** “Volver al inicio” con navegación a `/`; no reemplaza el CTA de éxito.
- `INVALID_TOKEN` (400): “El enlace de verificación no es válido.”
- `TOKEN_EXPIRED` (410): “El enlace venció o ya fue utilizado…”
- Reenvío con `ACCOUNT_ALREADY_VERIFIED` (409): “La cuenta ya está activa. No es necesario reenviar la verificación.”
- Sin menciones a “cliente” ni “profesional” en el copy de éxito/error.
- El comportamiento funcional (endpoint, token, sesión y reenvío) no cambia; solo se ajusta el copy aprobado y el aviso de cuenta activa.
- Las cuentas creadas con Google no pasan por esta pantalla.

---

## 5. Accesibilidad

- Todos los inputs tienen `<label>` asociado y `aria-invalid`/`aria-describedby` cuando hay error.
- El campo DNI usa `inputMode="numeric"`, `autoComplete="off"`, `maxLength={20}` y muestra su error con `role="alert"`.
- Con Google, nombre y email se renderizan como campos de solo lectura (`readOnly`, `aria-readonly="true"`); la contraseña y el DNI siguen editables.
- El botón de Google comunica con texto el estado de carga, el error, el token vencido y el aviso de no disponible.
- La foto de Google no se renderiza; no hay `<img>` ni texto alternativo asociado.
- Errores de campo con `role="alert"`.
- Mensajes de éxito/estado con `role="status"`.
- El selector de oficios usa `aria-expanded`, `aria-controls` y labels nativos.
- El botón de envío deshabilitado usa `disabled` y el motivo visible.
- El spinner tiene `aria-hidden="true"` y el texto del botón comunica el estado.
- No se depende solo del color para indicar errores.
- El foco se mantiene en el campo o botón relevante al mostrar errores. Tras `403 GOOGLE_INVALID_TOKEN`, el foco vuelve al botón de Google sin perder los valores.

---

## 6. Responsive

- `.reg-lay` de tres columnas en escritorio; una columna centrada por debajo de 1100 px, siguiendo la referencia visual.
- `.card-wrap` conserva el margen superior y el `.peek`; en móvil se reduce el ícono según la referencia visual.
- Los chips se envuelven con `flex-wrap`.
- La lista de oficios no debe desbordar la tarjeta; usa scroll interno si es necesario.
- Los botones se apilan en pantallas angostas.

---

## 7. Restricciones de implementación

- El DNI se envía limpio (solo dígitos) y como string; no se convierte a número ni se trunca.
- No se envía el texto de la declaración.
- No se envía nombre, email ni foto como datos de confianza en el alta con Google.
- No se crea cuenta ni se guarda sesión al tocar “Registrarme con Google”; el `id_token` solo autocompleta nombre y email.
- No se reenvía un `id_token` tras `403 GOOGLE_INVALID_TOKEN`; se renueva.
- No se renderiza la foto de Google ni una pantalla de “completar perfil”.
- No se usa `multipart/form-data`.
- No se hardcodean oficios.
- No se muestran mensajes técnicos en inglés.
- El mapeo de errores cumple `contracts/error-mapping.ts`.
- Los cambios de cliente se implementan según `client-deltas.md`; no se modifica `specs/01-registro-de-cuenta-para-cliente` ni la referencia visual.
- No se agrega alias `/verify`.

---

## 8. DNI y Google: contrato aplicado

| Control | Contrato | UI |
|---|---|---|
| DNI | `dni` string, `^[0-9]{7,8}$`, obligatorio en email y Google, único. | Campo con limpieza a solo dígitos; validación local; errores `VALIDATION_ERROR`, `INVALID_DNI` y `DNI_ALREADY_REGISTERED` bajo el campo. |
| Google profesional | `POST /api/v1/register/professional/google` con `id_token`, `dni`, `password`, `trades`, `declaration_accepted`. | Botón solo obtiene token; formulario completo; 201 con `access_token`; cuenta activa. |
| Google cliente | `POST /api/v1/register/google` con `id_token`, `dni`, `password`. | Mismo patrón; nombre/email de solo lectura; 201 con `access_token`; cuenta activa. |
| Token Google vencido | `403 GOOGLE_INVALID_TOKEN`. | Conservar datos, pedir nuevo token, bloquear reenvío hasta renovarlo. |
| Google no configurado | `503 GOOGLE_NOT_CONFIGURED`. | Volver a email, desbloquear correo, conservar datos. |
| Verificación por correo | Solo cuentas con email. | No mostrar aviso de verificación para Google. |

- La ausencia de Google no bloquea el flujo de email.
- Los códigos HTTP y las formas de `fields` están en `contracts/backend-contract.md`.
- Los cambios de cliente están en `client-deltas.md`.

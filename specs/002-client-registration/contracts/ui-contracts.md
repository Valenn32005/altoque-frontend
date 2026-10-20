# UI Component Contracts & Design Tokens

Este contrato especifica las propiedades, identificadores de accesibilidad y tokens de diseño extraídos de `docs/ui-reference/base.html` para la construcción de los componentes de registro en React.

---

## 1. Tokens de Diseño (`base.html`)

| Token CSS | Valor | Uso en Registro de Cliente |
|---|---|---|
| `--cred` | `#178052` | Color de acento primario de Cliente (`--accent`) |
| `--credd` | `#11663F` | Hover en botones primarios de Cliente |
| `--ctint` | `#E6F4EC` | Fondo de badges o acentos suaves de Cliente |
| `--on-c` | `#ffffff` | Texto sobre acento de Cliente (`--on-accent`) |
| `--card` | `#ffffff` | Fondo de la tarjeta contenedora |
| `--ink` | `#2B3137` | Texto principal |
| `--muted` | `#5C6670` | Texto secundario y subtítulos |
| `--line` | `#E2E9F0` | Bordes de inputs y separadores |
| `--field` | `#ffffff` | Fondo de inputs |
| `--red` | `#D92D20` / `#d03a3a` | Mensajes de error (`.err`) |

---

## 2. Componentes y Contratos de Props

### `ClientRegisterForm` (`src/components/auth/ClientRegisterForm.tsx`)
Formulario principal que encapsula los inputs, validaciones, botón de Google y submit.

```typescript
export interface ClientRegisterFormProps {
  onSubmit: (values: RegisterClientRequest) => Promise<void>;
  onGoogleSuccess: (idToken: string) => Promise<void>;
  onResendVerification?: (email: string) => Promise<void>;
  isLoading?: boolean;
  serverError?: ApiErrorResponse | null;
}
```

**Estructura HTML / Clases CSS requeridas de `base.html`**:
- Contenedor: `<div className="card">`
- Título: `<h2>Registro de cliente</h2>`
- Subtítulo: `<p className="sub">Creá tu cuenta para publicar solicitudes y contratar profesionales.</p>`
- Botón Google: `<button type="button" className="gbtn">` con SVG oficial de Google y texto `Registrarme con Google`
- Separador: `<div className="or"><span>o completá tus datos</span></div>`
- Campos: `<label className="fl">` conteniendo el span del label e `<input>` (para Nombre, Email, Contraseña)
- Checkbox de Contraseña: `<label className="showpw"><input type="checkbox" /> Mostrar contraseña</label>`
- Botón Crear Cuenta: `<button type="submit" className="go" disabled={isLoading}>`
- Mensaje de Error: `<p className="err" role="alert">`

---

### `PasswordRequirementList` (`src/components/auth/PasswordRequirementList.tsx`)
Lista interactiva que valida dinámicamente las reglas de contraseña en tiempo real mientras el usuario tipea.

```typescript
export interface PasswordRequirementListProps {
  password: string;
}
```

**Criterios visualizados**:
- `8 a 20 caracteres`: `password.length >= 8 && password.length <= 20`
- `Al menos una mayúscula`: `/[A-Z]/.test(password)`
- `Al menos una minúscula`: `/[a-z]/.test(password)`
- `Solo caracteres permitidos (/ # $ %)`: `password.length > 0 && /^[A-Za-z0-9/#$%]+$/.test(password)`

---

### `VerificationNotice` (`src/components/auth/VerificationNotice.tsx`)
Pantalla que se muestra tras un registro exitoso con email/contraseña, informando que se envió un correo de verificación.

```typescript
export interface VerificationNoticeProps {
  email: string;
  onResend: (email: string) => Promise<void>;
  onBackToLogin: () => void;
}
```

---

### `VerifyAccountPage` (`src/pages/VerifyAccountPage.tsx`)
Página en la ruta `/verificar-cuenta` encargada de procesar el token de activación que llega en la URL (`?token=...`).

**Estados**:
- `verifying`: Spinner / indicador visual de verificación en progreso.
- `success`: Mensaje de cuenta activada exitosamente y botón para continuar a la plataforma.
- `error`: Mensaje informando si el token es inválido o expiró, con opción para solicitar un reenvío.

# Data Model & UI State: Rediseño de Login (v2)

**Feature Branch**: `specs/03-rediseno-login`  
**Date**: 2026-10-23  
**Status**: Completed  

---

## 1. Entidades y Modelos de Datos

Esta funcionalidad involucra únicamente **estado de presentación en cliente** y manipulación de interfaces visuales. No se introducen nuevos modelos ni entidades en la base de datos ni en el backend.

### 1.1 Entidades Existentes Preservadas (Sin Modificaciones)

- **`LoginRequest`** (`src/types/auth.ts`):
  ```typescript
  export interface LoginRequest {
    email: string;
    password: string;
  }
  ```
- **`LoginResponse`** (`src/types/auth.ts`):
  ```typescript
  export interface LoginResponse {
    id: number;
    fullName: string;
    email: string;
    profilePhotoUrl: string | null;
    token: string;
  }
  ```
- **`StatusFeedback`** (`src/types/auth.ts`):
  ```typescript
  export interface StatusFeedback {
    type: 'idle' | 'submitting' | 'invalid_credentials' | 'unverified_account' | 'rate_limited' | 'network_error' | 'resend_success';
    message: string;
  }
  ```
- **`LoginFormErrors`** (`src/types/auth.ts`):
  ```typescript
  export interface LoginFormErrors {
    email?: string;
    password?: string;
    general?: string;
  }
  ```

---

## 2. Estado de Interfaz de Usuario (UI Presentation State)

### 2.1 Estado en `LoginForm.tsx`

| Estado | Tipo | Valor Inicial | Descripción |
| :--- | :--- | :--- | :--- |
| `email` | `string` | `initialEmail \|\| ''` | Valor ingresado en el campo de correo electrónico. |
| `password` | `string` | `''` | Valor ingresado en el campo de contraseña. |
| `showPassword` | `boolean` | `false` | **Nuevo estado**: determina si el campo de contraseña se renderiza con `type="text"` (`true`) o `type="password"` (`false`). |
| `errors` | `LoginFormErrors` | `{}` | Errores de validación sincrónicos por campo o generales. |
| `feedback` | `StatusFeedback` | `{ type: 'idle', message: '' }` | Estado asíncrono y mensajes globales de alerta (error 401, 403, 429, red). |
| `isSubmitting` | `boolean` | `false` | Indicador de envío en curso (bloquea botón y inputs). |
| `isResendingVerification` | `boolean` | `false` | Indicador de envío de correo de activación. |

### 2.2 Estado en `LoginPage.tsx` (Modal Wrapper)

| Elemento / Prop | Tipo | Descripción |
| :--- | :--- | :--- |
| `onClose` | `() => void` | Rutina de descarte del modal; navega hacia `/` (`navigate('/')`). |
| `backdropClick` | Event Handler | Captura clics en el overlay oscuro para disparar `onClose()`. |
| `keyListener` | Keyboard Handler | Escucha el evento `keydown` con `key === 'Escape'` para disparar `onClose()`. |
| `bodyLock` | Effect Lifecycle | Aplica `overflow: hidden` al elemento `document.body` al montarse y lo restaura al desmontarse. |

---

## 3. Diagrama de Transición de Estados de la UI

```mermaid
stateDiagram-v2
    [*] --> Closed: Usuario en HomePage (/)
    Closed --> ModalOpen: Clic en "Iniciar Sesión" o navega a /login
    
    state ModalOpen {
        [*] --> PasswordHidden: showPassword = false
        PasswordHidden --> PasswordVisible: Checkbox marcado
        PasswordVisible --> PasswordHidden: Checkbox desmarcado
        
        state FormSubmission {
            Idle --> Submitting: Clic en "Ingresar"
            Submitting --> ErrorFeedback: Credenciales erróneas / 401 / 403 / 429
            ErrorFeedback --> Submitting: Reintento
            Submitting --> Success: 200 OK
        }
    }
    
    ModalOpen --> Closed: Clic en '×' / Clic fuera / Escape (navega a /)
    ModalOpen --> RedirectDashboard: Login exitoso (navega a /dashboard)
    ModalOpen --> RedirectRegister: Clic en "¿No tenés una cuenta? Registrate" (navega a /registro)
```

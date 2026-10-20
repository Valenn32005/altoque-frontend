# UI Component Contracts & Service Signatures

**Feature**: `004-login-de-cuenta`  
**Date**: 2026-10-19  

---

## 1. Contratos de la Capa de Servicios (`src/services/authService.ts`)

La capa de servicio es responsable exclusiva de interactuar con la API backend y el almacenamiento local de sesión, abstrayendo a los componentes de UI y hooks de los detalles de red.

```typescript
import type {
  LoginRequest,
  LoginResponse,
  GoogleLoginRequest,
  ResendVerificationResponse,
  UserSession,
} from '../types/auth';

export interface AuthService {
  /**
   * Envía las credenciales tradicionales al backend para autenticación.
   * Lanza un error estructurado ante respuestas HTTP 400, 401, 403, 429 o fallas de red.
   */
  login(credentials: LoginRequest): Promise<LoginResponse>;

  /**
   * Envía el ID Token obtenido de Google Identity Services para autenticación federada.
   */
  loginWithGoogle(request: GoogleLoginRequest): Promise<LoginResponse>;

  /**
   * Solicita el reenvío del correo de activación para una cuenta no verificada.
   */
  resendVerificationEmail(email: string): Promise<ResendVerificationResponse>;

  /**
   * Almacena de forma persistente la sesión del usuario en localStorage.
   */
  saveSession(session: UserSession): void;

  /**
   * Recupera la sesión almacenada en localStorage, o retorna null si no existe o es inválida.
   */
  getStoredSession(): UserSession | null;

  /**
   * Elimina la sesión activa de localStorage.
   */
  clearSession(): void;
}
```

---

## 2. Contrato de Contexto y Hook de Autenticación (`src/context/AuthContext.tsx`, `src/hooks/useAuth.ts`)

Provee el estado reactivo global y las funciones de control de sesión para toda la aplicación.

```typescript
import type { LoginRequest, UserSession } from '../types/auth';

export interface AuthContextType {
  /** Datos del usuario logueado o null si es visitante */
  user: UserSession | null;
  /** Booleano que indica si la sesión está activa */
  isAuthenticated: boolean;
  /** Indica si el contexto aún está leyendo el estado inicial desde almacenamiento local */
  isInitializing: boolean;
  /** Indica si se está ejecutando una petición de login (tradicional o Google) */
  isAuthenticating: boolean;
  /**
   * Inicia sesión con credenciales tradicionales.
   * Actualiza el estado reactivo global y persiste en localStorage.
   */
  login: (credentials: LoginRequest) => Promise<void>;
  /**
   * Inicia sesión utilizando el ID token de Google OAuth.
   */
  loginWithGoogle: (idToken: string) => Promise<void>;
  /**
   * Cierra la sesión activa, remueve las credenciales y limpia el estado.
   */
  logout: () => void;
}

/** Hook de acceso al contexto de autenticación */
export declare function useAuth(): AuthContextType;
```

---

## 3. Contratos de Componentes de Presentación Visual

### 3.1. `LoginForm` (`src/components/auth/LoginForm.tsx`)
Formulario interactivo de acceso por correo y contraseña con validaciones en tiempo real, control de concurrencia y despliegue de alertas según el código de respuesta.

```typescript
export interface LoginFormProps {
  /** Callback ejecutado tras un inicio de sesión exitoso */
  onSuccess?: () => void;
  /** Permite inyectar una dirección de correo prellenada (opcional) */
  initialEmail?: string;
}
```

* **Comportamiento Interno**:
  - Valida en tiempo real (`onBlur` / `onChange`) la presencia y formato de los campos.
  - Al hacer `submit`, ejecuta validación cliente completa antes de llamar a `login()`.
  - Muestra alertas específicas:
    - 401: Alerta roja con mensaje genérico.
    - 403: Alerta amarilla con botón para reenviar activación.
    - 429: Alerta naranja notificando espera por límite de intentos.
    - Red / Timeout: Alerta roja de fallo de conexión.

---

### 3.2. `GoogleLoginButton` (`src/components/auth/GoogleLoginButton.tsx`)
Botón de inicio de sesión con Google que integra Google Identity Services (GIS).

```typescript
export interface GoogleLoginButtonProps {
  /** Callback ejecutado tras el procesamiento exitoso en backend */
  onSuccess?: () => void;
  /** Callback ante errores de autenticación con Google o backend */
  onError?: (error: Error) => void;
  /** Texto personalizado para el botón (por defecto: "Continuar con Google") */
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  /** Ancho del botón en píxeles */
  width?: string;
  /** Deshabilita el botón si otra operación está en curso */
  disabled?: boolean;
}
```

---

### 3.3. `Input` Reutilizable (`src/components/ui/Input.tsx`)
Componente de campo de texto del sistema de diseño AlToque con soporte para labels, mensajes de error accesibles y estados deshabilitados.

```typescript
import type React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
  id: string;
}
```

---

### 3.4. `Header` Adaptativo (`src/components/layout/Header.tsx`)
Actualización del Header para reflejar el estado de autenticación del usuario.

```typescript
export interface HeaderProps {
  /** Permite sobrescribir el manejador de navegación hacia el login */
  onNavigateLogin?: () => void;
}
```

* **Renderizado Condicional**:
  - Si `isAuthenticated === false`: Muestra botón / enlace "Iniciar Sesión" con destino a `/login`.
  - Si `isAuthenticated === true`: Muestra el nombre del usuario (`user.fullName`), avatar/iniciales y botón para "Cerrar Sesión" (`logout()`).

---

### 3.5. `LoginPage` (`src/pages/LoginPage.tsx`)
Página contenedora de autenticación con tarjeta centrada, marca AlToque, formulario `LoginForm`, separador visual y botón `GoogleLoginButton`.

```typescript
export interface LoginPageProps {
  /** Navegación de retorno al Home */
  onNavigateHome?: () => void;
}
```

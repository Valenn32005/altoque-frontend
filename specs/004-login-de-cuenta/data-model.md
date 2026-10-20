# Data Model: Inicio de Sesión de Usuario

**Feature**: `004-login-de-cuenta`  
**Date**: 2026-10-19  
**Status**: Ready for Implementation  

---

## 1. Entidades DTO (Paridad Estricta con Backend API)

Estas interfaces representan la estructura exacta de datos intercambiada a través de HTTP con la API de AlToque, cumpliendo con el **Principio Constitucional II (Strict Type Safety & Backend DTO Parity)**.

### 1.1. `LoginRequest`
Payload enviado por el cliente para el inicio de sesión tradicional.

```typescript
export interface LoginRequest {
  /** Dirección de correo electrónico del usuario (normalizada, en minúsculas y sin espacios) */
  email: string;
  /** Contraseña en texto plano suministrada por el usuario */
  password: string;
}
```

* **Reglas de Validación**:
  - `email`: Obligatorio, sintaxis válida de correo electrónico (`^[^\s@]+@[^\s@]+\.[^\s@]+$`), normalizado con `trim().toLowerCase()`.
  - `password`: Obligatorio, longitud mínima de 8 caracteres y máxima de 128 caracteres.

---

### 1.2. `LoginResponse`
Respuesta exitosa devuelta por el servidor (HTTP 200 OK) tanto para login tradicional como federado con Google.

```typescript
export interface LoginResponse {
  /** Identificador único del usuario en el sistema */
  id: number;
  /** Nombre y apellido o nombre completo del usuario */
  fullName: string;
  /** Correo electrónico registrado y verificado */
  email: string;
  /** URL pública de la foto de perfil o avatar (opcional / nullable) */
  profilePhotoUrl?: string | null;
  /** Token JWT de sesión activa generado por el backend */
  token: string;
}
```

---

### 1.3. `GoogleLoginRequest`
Payload enviado por el cliente para el inicio de sesión federado con Google OAuth.

```typescript
export interface GoogleLoginRequest {
  /** Token de identidad JWT (ID Token) emitido por Google Identity Services */
  idToken: string;
}
```

* **Reglas de Validación**:
  - `idToken`: Obligatorio, cadena no vacía.

---

### 1.4. `ResendVerificationRequest` & `ResendVerificationResponse`
Payload y respuesta para solicitar un nuevo enlace de activación cuando la cuenta no está verificada (HTTP 403 en login).

```typescript
export interface ResendVerificationRequest {
  /** Correo electrónico al cual reenviar el enlace de activación */
  email: string;
}

export interface ResendVerificationResponse {
  /** Mensaje de confirmación del reenvío */
  message: string;
}
```

---

### 1.5. `AuthErrorResponse`
Estructura estándar de errores devuelta por el backend ante respuestas 400, 401, 403, 429 o 500.

```typescript
export interface AuthFieldError {
  field: string;
  message: string;
}

export interface AuthErrorResponse {
  status: number;
  message: string;
  errors?: AuthFieldError[];
}
```

---

## 2. Modelos de Dominio y Estado del Cliente (Frontend State)

### 2.1. `UserSession`
Entidad almacenada en `localStorage` y en el estado global para representar al usuario con sesión activa.

```typescript
export interface UserSession {
  id: number;
  fullName: string;
  email: string;
  profilePhotoUrl: string | null;
  token: string;
  /** Timestamp en milisegundos en el que se inició la sesión local */
  authenticatedAt: number;
}
```

---

### 2.2. `AuthState`
Estado global reactivo gestionado por `AuthContext`.

```typescript
export interface AuthState {
  /** Datos del usuario autenticado o null si es visitante */
  user: UserSession | null;
  /** Indica si existe una sesión activa y válida */
  isAuthenticated: boolean;
  /** Indica si la sesión está siendo inicializada (ej. verificando localStorage al montar la app) */
  isInitializing: boolean;
  /** Indica si hay una operación asíncrona de autenticación en curso */
  isAuthenticating: boolean;
  /** Mensaje de error global de autenticación si ocurre alguno */
  authError: string | null;
}
```

---

### 2.3. `LoginFormState` & `LoginFormErrors`
Estado local reactivo del formulario de inicio de sesión (`LoginForm`).

```typescript
export interface LoginFormErrors {
  email?: string;
  password?: string;
  general?: string;
}

export type AuthFeedbackType =
  | 'idle'
  | 'submitting'
  | 'invalid_credentials'   // 401
  | 'unverified_account'     // 403
  | 'rate_limited'           // 429
  | 'network_error'          // Error de red / 5xx
  | 'resend_success';        // Correo de activación reenviado

export interface StatusFeedback {
  type: AuthFeedbackType;
  message: string;
  canResendVerification?: boolean;
}

export interface LoginFormState {
  email: string;
  password: string;
  errors: LoginFormErrors;
  feedback: StatusFeedback;
  isSubmitting: boolean;
  isResendingVerification: boolean;
}
```

---

## 3. Máquina de Estados y Transiciones de Autenticación

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated: Carga Inicial de la Aplicación
    
    state Unauthenticated {
        [*] --> Idle
        Idle --> ValidatingClient: Usuario envía formulario
        ValidatingClient --> FormError: Falla validación cliente (campos vacíos/formato)
        FormError --> Idle: Usuario corrige inputs
        ValidatingClient --> RequestDispatched: Pasa validación cliente
    }

    state RequestDispatched {
        [*] --> AwaitingResponse
        AwaitingResponse --> Success: HTTP 200 OK
        AwaitingResponse --> InvalidCredentials: HTTP 401 Unauthorized
        AwaitingResponse --> UnverifiedAccount: HTTP 403 Forbidden
        AwaitingResponse --> RateLimited: HTTP 429 Too Many Requests
        AwaitingResponse --> NetworkError: Falla de red / Timeout
    }

    Success --> Authenticated: Guardar en localStorage y actualizar AuthContext
    
    InvalidCredentials --> Unauthenticated: Muestra mensaje genérico de error
    UnverifiedAccount --> Unauthenticated: Muestra alerta con opción de reenvío
    RateLimited --> Unauthenticated: Bloqueo temporal y mensaje informativo
    NetworkError --> Unauthenticated: Muestra mensaje de reconexión

    state Authenticated {
        [*] --> SessionActive
        SessionActive --> SessionActive: Navegación / Recarga de página
        SessionActive --> Unauthenticated: Logout o Token expirado
    }
```

### Tabla de Transiciones de Estado

| Estado Actual | Evento / Acción | Siguiente Estado | Efecto Colateral / Acción en UI |
|---|---|---|---|
| **Unauthenticated (Idle)** | Usuario ingresa credenciales y hace submit | **ValidatingClient** | Ejecuta validadores en tiempo real. |
| **ValidatingClient** | Campo vacío o formato inválido | **FormError (Idle)** | Muestra errores bajo los inputs (< 100ms). |
| **ValidatingClient** | Campos válidos | **RequestDispatched** | Activa spinner en botón y deshabilita inputs. |
| **RequestDispatched** | Servidor responde 200 OK | **Authenticated** | Almacena `UserSession` en `localStorage`, redirige a `/` (Home). |
| **RequestDispatched** | Servidor responde 401 | **Unauthenticated** | Despliega alerta: *"Correo electrónico o contraseña incorrectos"*. |
| **RequestDispatched** | Servidor responde 403 | **Unauthenticated** | Despliega alerta: *"Cuenta no verificada"* con botón para reenviar. |
| **RequestDispatched** | Servidor responde 429 | **Unauthenticated** | Despliega alerta: *"Demasiados intentos fallidos. Intente más tarde"*. |
| **RequestDispatched** | Falla de conexión o timeout | **Unauthenticated** | Despliega alerta: *"No fue posible conectar con el servidor"*. |
| **UnverifiedAccount** | Usuario presiona "Reenviar correo" | **ResendingVerification** | Despacha `POST /api/v1/auth/resend-verification`. |
| **ResendingVerification**| Servidor responde 200 OK | **Unauthenticated** | Notifica: *"Nuevo enlace de activación enviado a su correo"*. |
| **Authenticated** | Usuario presiona "Cerrar sesión" | **Unauthenticated** | Limpia `localStorage` y redirige a `/login`. |
| **Authenticated** | Usuario intenta acceder a `/login` | **Authenticated** | Redirección inmediata a `/` (Home). |

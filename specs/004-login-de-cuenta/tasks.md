# Tasks: Inicio de Sesión de Usuario

**Branch**: `004-login-de-cuenta` | **Date**: 2026-10-19  
**Spec**: [specs/004-login-de-cuenta/spec.md](spec.md) | **Plan**: [specs/004-login-de-cuenta/plan.md](plan.md)  
**Input**: Documentos de diseño desde `/specs/004-login-de-cuenta/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialización del entorno, configuración de variables y preparación de tipados globales.

- [x] T001 [P] Actualizar archivo `.env.example` con la variable `VITE_GOOGLE_CLIENT_ID` según `contracts/env-contract.md` en `.env.example`
- [x] T002 [P] Crear tipado de variables de entorno para `VITE_API_BASE_URL` y `VITE_GOOGLE_CLIENT_ID` en `src/vite-env.d.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestructura transversal, DTOs inmutables, componentes atómicos UI y utilidades de validación requeridas por todas las historias de usuario.

**⚠️ CRITICAL**: Ningún desarrollo de historias de usuario puede comenzar hasta completar esta fase.

- [x] T003 [P] Crear interfaces de DTOs y modelos de sesión (`LoginRequest`: email normalizado trim/lowercase y password minLength 8; `LoginResponse`: id, fullName, email, profilePhotoUrl opcional/nullable, token; `GoogleLoginRequest`: idToken; `ResendVerificationRequest`; `ResendVerificationResponse`; `AuthErrorResponse`: status, message, errors; `UserSession`) en `src/types/auth.ts`
- [x] T004 [P] Implementar utilidades puras de validación de correo y contraseña (regex sintaxis RFC 5322 `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, obligatoriedad, minLength 8) en `src/utils/validation.ts`
- [x] T005 [P] Crear pruebas unitarias para utilidades de validación en `src/utils/validation.test.ts`
- [x] T006 [P] Configurar interceptor de request en Axios para inyectar `Authorization: Bearer <token>` cuando exista una sesión activa en `src/services/apiClient.ts`
- [x] T007 [P] Crear pruebas unitarias del interceptor de autenticación en `src/services/apiClient.test.ts`
- [x] T008 [P] Crear componente de formulario reutilizable `Input` con soporte para labels, mensajes de error accesibles y estilos de foco en `src/components/ui/Input.tsx`
- [x] T009 [P] Crear componente visual `Alert` para despliegue de mensajes informativos, de error, advertencia y éxito en `src/components/ui/Alert.tsx`
- [x] T010 [P] Implementar hook de navegación liviano y control de rutas SPA basadas en History API nativo (`useNavigation`) en `src/hooks/useNavigation.ts`

**Checkpoint**: Base foundational completa. La implementación de historias de usuario puede comenzar de forma independiente.

---

## Phase 3: User Story 1 - Inicio de sesión exitoso con email y contraseña (Priority: P1) 🎯 MVP

**Goal**: Permitir que un usuario registrado y verificado ingrese su email y contraseña, obtenga su sesión activa persistida en `localStorage`, sea redirigido a Home y visualice su nombre y estado autenticado.

**Independent Test**: Navegar a `/login`, ingresar credenciales válidas (`usuario@ejemplo.com` / `Password123#`), enviar el formulario y verificar que la aplicación almacena la sesión en `localStorage` (clave `al_toque_session`), redirige a la pantalla principal (`/`), preserva la sesión tras recargar (F5) y muestra los datos del usuario en el Header.

### Tests for User Story 1

- [x] T011 [P] [US1] Crear pruebas unitarias para el servicio de autenticación `authService` (login tradicional con `POST /api/v1/login` y persistencia en `localStorage` con clave `al_toque_session`) en `src/services/authService.test.ts`
- [x] T013 [P] [US1] Crear pruebas unitarias e integración para `AuthContext` (login exitoso, persistencia de sesión al recargar y función logout) en `src/context/AuthContext.test.tsx`
- [x] T016 [P] [US1] Crear pruebas de componentes para `LoginForm` verificando envío exitoso de credenciales y ejecución del callback `onSuccess` en `src/components/auth/LoginForm.test.tsx`

### Implementation for User Story 1

- [x] T012 [US1] Implementar `authService` con métodos `login`, `saveSession`, `getStoredSession` y `clearSession` consumiendo `apiClient` en `src/services/authService.ts`
- [x] T014 [US1] Implementar `AuthContext` y `AuthProvider` para gestión global reactiva de sesión (`user`, `isAuthenticated`, `login`, `logout`) en `src/context/AuthContext.tsx`
- [x] T015 [P] [US1] Implementar hook personalizado `useAuth` para exponer el contexto de autenticación en `src/hooks/useAuth.ts`
- [x] T017 [US1] Implementar componente `LoginForm` con campos de correo y contraseña, estado de carga visual en el botón de submit y llamada a `login()` en `src/components/auth/LoginForm.tsx`
- [x] T018 [US1] Crear vista `LoginPage` que renderice la tarjeta de autenticación con `LoginForm` y maneje la redirección a Home tras login exitoso en `src/pages/LoginPage.tsx`
- [x] T019 [US1] Integrar `AuthProvider` y renderizado condicional de rutas (`/` vs `/login`) en `src/App.tsx`

**Checkpoint**: User Story 1 funcional y testeable como MVP independiente.

---

## Phase 4: User Story 2 - Validación previa en cliente y rechazo seguro de credenciales (Priority: P1)

**Goal**: Proveer validación de formularios en el cliente (< 100ms) para campos vacíos y formatos inválidos de correo, deshabilitar envíos concurrentes y rechazar credenciales erróneas con mensaje genérico ("Correo electrónico o contraseña incorrectos") protegiendo contra enumeración.

**Independent Test**: Enviar el formulario con campos vacíos o con formato de correo sintácticamente incorrecto y comprobar que aparecen advertencias visuales sin despachar peticiones HTTP. Luego, enviar credenciales inexistentes o contraseña errónea y verificar que se muestra la alerta roja con mensaje genérico uniforme.

### Tests for User Story 2

- [x] T020 [P] [US2] Crear pruebas unitarias en `LoginForm.test.tsx` para validar campos vacíos (< 100ms), advertencias de email mal formado, prevención de doble submit y mensaje uniforme ante código 401 en `src/components/auth/LoginForm.test.tsx`

### Implementation for User Story 2

- [x] T021 [US2] Añadir validación en tiempo real (`onChange` / `onBlur`) y bloqueo de submit con feedback visual de errores bajo los inputs en `src/components/auth/LoginForm.tsx`
- [x] T022 [US2] Implementar mapeo de error HTTP 401 en `authService` para retornar mensaje uniforme *"Correo electrónico o contraseña incorrectos"* sin revelar la existencia de la cuenta en `src/services/authService.ts`
- [x] T023 [US2] Desplegar alerta visual de credenciales inválidas en `LoginForm` y deshabilitar botón durante el estado `isSubmitting` en `src/components/auth/LoginForm.tsx`

**Checkpoint**: User Stories 1 y 2 funcionando armónicamente. Validación de seguridad e interfaz en tiempo real verificadas.

---

## Phase 5: User Story 3 - Notificación y asistencia para cuentas no verificadas (Priority: P2)

**Goal**: Detectar cuando un usuario registrado intenta ingresar con cuenta no activada (HTTP 403), mostrar una alerta clara sobre el estado de la cuenta y ofrecer un botón interactivo para reenviar el correo de activación.

**Independent Test**: Intentar iniciar sesión con las credenciales de una cuenta no verificada; comprobar que el sistema bloquea el acceso, muestra la alerta informativa y habilita la acción para solicitar un nuevo enlace de activación a su correo.

### Tests for User Story 3

- [x] T024 [P] [US3] Crear pruebas unitarias en `authService.test.ts` para captura de código 403 y método `resendVerificationEmail` en `src/services/authService.test.ts`
- [x] T026 [P] [US3] Crear pruebas en `LoginForm.test.tsx` para verificar despliegue de alerta de cuenta no verificada y botón de reenvío en `src/components/auth/LoginForm.test.tsx`

### Implementation for User Story 3

- [x] T025 [US3] Implementar método `resendVerificationEmail(email)` con llamada `POST /api/v1/auth/resend-verification` y tipado en `src/services/authService.ts`
- [x] T027 [US3] Integrar detección de código 403 en `LoginForm` con alerta informativa amarilla y botón interactivo para disparar `resendVerificationEmail` con feedback visual de confirmación en `src/components/auth/LoginForm.tsx`

**Checkpoint**: Flujo de cuentas no verificadas completo y asistido.

---

## Phase 6: User Story 5 - Inicio de sesión federado con Google (Priority: P2)

**Goal**: Permitir el inicio de sesión rápido mediante Google Identity Services, enviando el ID token obtenido al endpoint `POST /api/v1/login/google` para autenticar al usuario y redirigirlo a Home.

**Independent Test**: Hacer clic en el botón "Continuar con Google", autorizar el acceso en la ventana emergente y constatar que el usuario obtiene una sesión activa en AlToque y es redirigido a Home con su nombre y foto de perfil.

### Tests for User Story 5

- [x] T028 [P] [US5] Crear pruebas unitarias en `authService.test.ts` para método `loginWithGoogle` en `src/services/authService.test.ts`
- [x] T032 [P] [US5] Crear pruebas para `GoogleLoginButton` verificando callback `onSuccess` y captura de errores/cancelación en `src/components/auth/GoogleLoginButton.test.tsx`

### Implementation for User Story 5

- [x] T029 [US5] Implementar método `loginWithGoogle(request: GoogleLoginRequest)` con llamada `POST /api/v1/login/google` en `src/services/authService.ts`
- [x] T030 [US5] Integrar método `loginWithGoogle` en `AuthContext` y hook `useAuth` en `src/context/AuthContext.tsx`
- [x] T031 [P] [US5] Crear componente `GoogleLoginButton` con carga asíncrona del script GIS, manejo de credencial ID token y botón visual en `src/components/auth/GoogleLoginButton.tsx`
- [x] T033 [US5] Incorporar `GoogleLoginButton` con separador visual ("O continúa con") en la vista `LoginPage` en `src/pages/LoginPage.tsx`

**Checkpoint**: Autenticación dual (credenciales + Google) completamente operativa.

---

## Phase 7: User Story 4 - Manejo de bloqueo por intentos fallidos y contingencia de red (Priority: P3)

**Goal**: Informar al usuario cuando el sistema aplica limitación de tasa (HTTP 429 Too Many Requests) o cuando ocurre una interrupción de comunicación con el servidor, presentando mensajes comprensibles sin perder el contexto.

**Independent Test**: Simular una respuesta 429 tras 5 intentos fallidos o interrumpir la red; comprobar que la interfaz despliega los avisos descriptivos correspondientes sin romperse ni recargar la pantalla.

### Tests for User Story 4

- [x] T034 [P] [US4] Crear pruebas en `authService.test.ts` para captura de error 429 Too Many Requests y errores de red en `src/services/authService.test.ts`
- [x] T036 [P] [US4] Crear pruebas en `LoginForm.test.tsx` para verificar despliegue de alertas de rate limiting y timeout/red en `src/components/auth/LoginForm.test.tsx`

### Implementation for User Story 4

- [x] T035 [US4] Implementar captura y mapeo de errores HTTP 429 (*"Demasiados intentos fallidos. Por favor espere unos momentos antes de reintentar"*) y errores de conexión en `src/services/authService.ts`
- [x] T037 [US4] Integrar visualización de alertas ante código 429 y errores de conexión sin perder datos del formulario en `src/components/auth/LoginForm.tsx`

**Checkpoint**: Resiliencia y manejo robusto de excepciones completado.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Mejoras transversales, navegación del Header, protección de rutas y validación integral de la feature.

- [x] T038 [P] Actualizar componente `Header` para mostrar nombre de usuario logueado, avatar y botón "Cerrar Sesión", o enlace "Iniciar Sesión" para visitantes en `src/components/layout/Header.tsx`
- [x] T039 [P] Crear pruebas unitarias para `Header` con estados autenticado y no autenticado en `src/components/layout/Header.test.tsx`
- [x] T040 Implementar redirección automática al Home (`/`) si un usuario con sesión activa intenta navegar directamente a `LoginPage` en `src/pages/LoginPage.tsx`
- [x] T041 [P] Actualizar documentación en `README.md` con variables de entorno y flujo de inicio de sesión en `README.md`
- [x] T042 Ejecutar validación completa de escenarios descritos en `quickstart.md` y verificar suite de pruebas automatizadas con `npm test`

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    Setup["Phase 1: Setup"] --> Foundational["Phase 2: Foundational (Blocking)"]
    Foundational --> US1["Phase 3: US1 - Email/Password Login (P1 MVP)"]
    Foundational --> US2["Phase 4: US2 - Client Validation & Security (P1)"]
    US1 --> US2
    US1 --> US3["Phase 5: US3 - Unverified Accounts (P2)"]
    US1 --> US5["Phase 6: US5 - Google OAuth Login (P2)"]
    US2 --> US4["Phase 7: US4 - Rate Limit & Network Contingency (P3)"]
    US1 & US2 & US3 & US5 & US4 --> Polish["Phase 8: Polish & Header/Route Integration"]
```

### User Story Dependencies

- **US1 (P1)**: Depende únicamente de Foundational (Fase 2). Establece el MVP principal de autenticación.
- **US2 (P1)**: Extiende el formulario y servicio de US1 agregando validación reactiva en tiempo real y rechazo seguro 401.
- **US3 (P2)**: Se integra sobre la detección de errores de US1 agregando la acción de reenvío ante código 403.
- **US5 (P2)**: Se integra en `LoginPage` junto a `LoginForm`, compartiendo el `AuthContext`.
- **US4 (P3)**: Añade las alertas de contingencia (429 y errores de red) sobre el servicio y formulario de US1/US2.
- **Polish (Fase 8)**: Se ejecuta con todas las historias completadas para conectar el Header, la redirección de usuarios logueados y la validación final.

---

## Parallel Opportunities

### Parallel Setup & Foundational
```bash
# Lanzar en paralelo tareas de infraestructura sin dependencias mutuas:
T001: ".env.example con VITE_GOOGLE_CLIENT_ID"
T002: "Tipado en src/vite-env.d.ts"
T003: "Interfaces en src/types/auth.ts"
T004: "Validadores en src/utils/validation.ts"
T006: "Interceptor Axios en src/services/apiClient.ts"
T008: "Componente Input en src/components/ui/Input.tsx"
T009: "Componente Alert en src/components/ui/Alert.tsx"
T010: "Hook useNavigation en src/hooks/useNavigation.ts"
```

### Parallel Tests & Components in User Stories
```bash
# En User Story 1:
T011 (authService.test.ts) y T013 (AuthContext.test.tsx) pueden desarrollarse en paralelo con T016 (LoginForm.test.tsx).
T015 (useAuth.ts) puede desarrollarse en paralelo con T012 (authService.ts).

# En User Story 5:
T031 (GoogleLoginButton.tsx) puede desarrollarse en paralelo con T029 (authService.loginWithGoogle).
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Completar **Fase 1: Setup** y **Fase 2: Foundational**.
2. Implementar **Fase 3: User Story 1**.
3. **VALIDAR MVP**: Verificar que un usuario puede ingresar credenciales válidas, obtener sesión activa y ver su nombre en la aplicación.

### Entrega Incremental
1. Base lista → US1 (Login MVP) → Demostración.
2. Añadir US2 (Validaciones y seguridad anti-enumeración) → Feedback inmediato al usuario.
3. Añadir US3 (Manejo de cuentas no verificadas) → Coherencia con registro.
4. Añadir US5 (Google OAuth) → Reducción de fricción para usuarios federados.
5. Añadir US4 (Rate limit y fallos de red) → Robustez ante caídas y fuerza bruta.
6. Fase 8 (Polish) → Header integrado y checklist de entrega cerrado.

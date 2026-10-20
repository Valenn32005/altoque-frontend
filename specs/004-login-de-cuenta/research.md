# Research & Technical Decisions: Inicio de Sesión de Usuario

**Feature**: `004-login-de-cuenta`  
**Date**: 2026-10-19  
**Status**: Completed  

---

## 1. Gestión de Sesión y Almacenamiento de Token en el Cliente

### Decisión
Almacenar el token JWT de autenticación y los datos mínimos de perfil (`id`, `fullName`, `email`, `profilePhotoUrl`) en `localStorage` del navegador, sincronizados con el estado reactivo global mediante un `AuthContext`. Adicionalmente, configurar un interceptor en `src/services/apiClient.ts` que adjunte el encabezado `Authorization: Bearer <token>` a todas las peticiones salientes cuando exista una sesión activa.

### Rationale
- **Persistencia entre recargas y pestañas**: Cumple directamente con el escenario de aceptación US1.3 ("la sesión activa se preserva al recargar la página o navegar entre pantallas públicas sin solicitar nuevamente credenciales").
- **Compatibilidad con arquitectura SPA**: AlToque es una Single Page Application desacoplada de una API REST stateless en Spring Boot. El backend emite tokens JWT firmados en la respuesta de login (`POST /api/v1/login`).
- **Desacoplamiento arquitectónico**: Toda la interacción con `localStorage` queda encapsulada exclusivamente en `src/services/authService.ts` y gestionada por `AuthContext`. Ningún componente visual accede a `localStorage` de forma directa, preservando el Principio Constitucional I.
- **Limpieza atómica de sesión**: Al cerrar sesión o al recibir una respuesta de token expirado (401), se remueven las credenciales de almacenamiento local y se resetea el estado en memoria.

### Alternativas Consideradas
- **Solo memoria (React State / In-Memory)**:
  - *Pros*: Máxima protección teórica contra ataques XSS.
  - *Contras*: La sesión se destruye inmediatamente al recargar la página (F5) o abrir una nueva pestaña, obligando al usuario a iniciar sesión repetidamente. Viola los criterios de usabilidad del MVP y requeriría una infraestructura de Refresh Tokens en cookies HttpOnly no disponible actualmente en el backend.
- **Cookies HttpOnly desde el cliente**:
  - *Pros*: Protección contra lectura por JavaScript.
  - *Contras*: JavaScript en el cliente no puede escribir ni leer cookies marcadas como `HttpOnly`. Es el backend quien debe configurarlas en la cabecera `Set-Cookie`. Dado que el contrato backend (`auth-api.yaml`) retorna el token en el payload JSON (`LoginResponse.token`), el cliente debe gestionar su almacenamiento.

---

## 2. Gestión del Estado Global de Autenticación (Auth State)

### Decisión
Utilizar la **Context API nativa de React** (`AuthContext` + `AuthProvider`) y exponer un hook personalizado `useAuth()` en `src/hooks/useAuth.ts`.

### Rationale
- **Cero dependencias adicionales**: No requiere librerías externas de estado (como Redux, Zustand o MobX), manteniendo el bundle ligero y el `package.json` limpio.
- **Alcance adecuado**: El estado de autenticación en este frontend se compone de: `user` (datos del usuario logueado o `null`), `isAuthenticated` (booleano), `isLoading` (booleano para inicialización y verificación de sesión al montar la app) y los métodos `login`, `loginWithGoogle` y `logout`.
- **Integración con la Constitución**: Cumple con el Principio I y Principio II; `useAuth` actúa como el conector orquestador entre `authService.ts` y la capa de vistas.

### Alternativas Consideradas
- **Zustand**:
  - *Pros*: Sintaxis concisa y rendimiento optimizado ante re-renders.
  - *Contras*: Añadiría una dependencia de terceros para un requerimiento que React Context resuelve de forma nativa e idiomática sin sobrecosto de mantenimiento.
- **Redux Toolkit**:
  - *Pros*: Muy robusto para aplicaciones con grafos de estado extremadamente complejos.
  - *Contras*: Exceso de boilerplate (slices, reducers, dispatchers) totalmente desproporcionado para la escala actual del frontend de AlToque.

---

## 3. Navegación y Transición entre Vistas (Routing)

### Decisión
Implementar un esquema de navegación liviano y declarativo basado en el estado de la URL (`window.location.pathname` y la History API nativa del navegador mediante `window.history.pushState`), encapsulado en un hook o despachador de navegación (`src/hooks/useNavigation.ts` o componente de enrutamiento simple), permitiendo renderizar condicionalmente `HomePage` o `LoginPage`.

### Rationale
- **Independencia de dependencias pesadas**: `react-router-dom` no está instalado en el repositorio actualmente. Utilizar un despachador basado en el API nativo del navegador permite redirigir al usuario al Home (`/`) tras un login exitoso (FR-006, FR-014) y navegar a `/login` al presionar "Iniciar Sesión" en el Header.
- **Facilidad de migración futura**: La abstracción `useNavigation()` expone métodos como `navigate('/home')` y `currentPath`, los cuales tienen una interfaz idéntica a `useNavigate` de `react-router-dom`, permitiendo una sustitución directa y transparente si el proyecto incorpora un router de terceros más adelante.
- **Redirección protegida**: Si un usuario con sesión activa accede a `/login`, el hook de autenticación lo redirige de inmediato a `/` (cumpliendo FR-014).

### Alternativas Consideradas
- **Instalar `react-router-dom` v6/v7**:
  - *Pros*: Estándar de facto en el ecosistema React.
  - *Contras*: Requiere alterar dependencias del proyecto y configuración global que excede el alcance puntual de la historia de login. Se deja como propuesta evolutiva.
- **Manejo exclusivo por pestañas/modales sin cambio de URL**:
  - *Pros*: Fácil de implementar con un booleano en `App.tsx`.
  - *Contras*: No permite enlaces directos (deep linking) a `/login` ni soporta los botones de avance/retroceso del navegador.

---

## 4. Validación de Formularios en el Cliente

### Decisión
Implementar validaciones directas en TypeScript con funciones puras de validación (`src/utils/validation.ts` o `LoginForm.validation.ts`) que evalúen los campos en tiempo real (`onChange` / `onBlur`) y antes del envío (`onSubmit`).

### Rationale
- **Principio Constitucional III (NON-NEGOTIABLE)**: Exige validación exhaustiva en el cliente antes de despachar solicitudes HTTP para garantizar feedback inmediato (< 100ms) y evitar tráfico innecesario al backend.
- **Reglas a validar**:
  - **Email**: Campo obligatorio, sintaxis RFC 5322 básica mediante expresión regular estándar (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), sanitización automática (trim y lowercase).
  - **Contraseña**: Campo obligatorio, longitud mínima de 8 caracteres (alineado a las políticas de seguridad del backend).
- **Tipado estricto**: Errores modelados mediante la interfaz `LoginFormErrors` (`{ email?: string; password?: string; general?: string; }`).
- **Control de concurrencia**: El estado `isSubmitting` inhabilita el botón de envío y despliega un spinner visual mientras la promesa de red esté pendiente (FR-005).

### Alternativas Consideradas
- **React Hook Form + Zod**:
  - *Pros*: Excelente validación basada en esquemas declarativos.
  - *Contras*: Requiere instalar dos librerías externas. Para un formulario de login con solo 2 campos, validadores nativos en TypeScript son más ligeros, directos y sin dependencias.

---

## 5. Integración con Google OAuth (Inicio de Sesión Federado)

### Decisión
Integrar el SDK oficial de **Google Identity Services (GIS)** (`https://accounts.google.com/gsi/client`) a través de un componente modular `GoogleLoginButton.tsx`. Al autorizar en Google, el callback del cliente recibe el `idToken` y lo delega a `authService.loginWithGoogle(idToken)`, el cual despacha la petición al endpoint del backend `/api/v1/login/google`.

### Rationale
- **Paridad estricta con Backend**: El backend de AlToque expone el endpoint `POST /api/v1/login/google` esperando `{ idToken: string }` y retornando `LoginResponse` (mismo formato que el login tradicional).
- **Seguridad**: El frontend nunca maneja secretos de cliente de Google (`client_secret`), únicamente el ID público (`VITE_GOOGLE_CLIENT_ID`).
- **Resiliencia y Modo Desarrollo**: Si `VITE_GOOGLE_CLIENT_ID` no está configurado en el entorno local, el componente `GoogleLoginButton` muestra un estado informativo o simulado seguro para permitir pruebas sin bloquear el desarrollo de la aplicación.
- **Manejo de errores**: Si el usuario cierra el popup de Google o rechaza los permisos, se captura el evento sin lanzar excepciones no controladas y se despliega un mensaje amigable (US5 Escenario 2).

### Alternativas Consideradas
- **Librería `@react-oauth/google`**:
  - *Pros*: Wrapper de React para GIS.
  - *Contras*: Dependencia de terceros adicional. Cargar el script de GIS de forma asíncrona mediante un hook nativo (`useGoogleAuth`) provee el mismo control con cero dependencias en `package.json`.

---

## 6. Mapeo de Errores del Backend a Respuestas de Usuario

### Decisión
Definir un transformador de errores en `src/services/authService.ts` que interprete las respuestas HTTP de error del backend y las mapee a mensajes amigables y seguros para el usuario final:

| Código HTTP | Causa Backend | Mensaje Presentado en UI | Acción / Comportamiento UI |
|---|---|---|---|
| **400 Bad Request** | Error de formato o campos vacíos | Mensaje de validación bajo el campo respectivo | Resalta campo en rojo. |
| **401 Unauthorized** | Email inexistente o contraseña incorrecta | *"Correo electrónico o contraseña incorrectos"* | Mensaje genérico de alerta; no revela si el email existe (US2). |
| **403 Forbidden** | Cuenta no verificada | *"Tu cuenta requiere activación previa. Por favor revisa tu correo electrónico."* | Despliega alerta informativa con botón *"Reenviar correo de activación"* (US3). |
| **429 Too Many Requests** | Exceso de intentos fallidos (Rate limit) | *"Demasiados intentos fallidos. Por favor espera unos momentos antes de reintentar."* | Despliega alerta de advertencia y deshabilita temporalmente el reintento (US4). |
| **0 / Network Error** | Backend caído o falla de conexión | *"No fue posible conectar con el servidor. Revisa tu conexión a internet o intenta más tarde."* | Alerta de contingencia sin recargar la pantalla (US4). |

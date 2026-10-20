# Research: Registro de Clientes en Frontend

Este documento consolida las decisiones técnicas, patrones de diseño y alternativas evaluadas para la implementación del registro de clientes en el frontend de AlToque, integrando con los endpoints del backend en la rama `dev` de `altoque_backend` y adoptando como estándar visual estricto `docs/ui-reference/base.html` (Principio VI de la Constitución).

---

## 1. Integración del Sistema de Diseño Visual (`docs/ui-reference/base.html`)

- **Decision**: Adoptar directamente la estructura visual, jerarquía semántica, paleta de tokens CSS y clases de diseño de `docs/ui-reference/base.html` para la pantalla de registro (`/registro/cliente`) y verificación (`/verificar-cuenta`).
  - Layout: Contenedor con fondo en color acento de cliente (`--accent: var(--cred) = #178052`), barra superior de marca fija (`.brand-bar`), grilla responsiva `.reg-lay` dividida en panel informativo `.reg-info` (badge "Cliente", título, lista con tildes) y tarjeta principal `.card-wrap` con ícono asomado `.peek svg` y `.card` blanca centrada.
  - Tipografía: Fuentes `Poppins` (500, 600, 700) para títulos y `Figtree` (400, 600, 700) para cuerpo, inputs y etiquetas.
  - Componentes de formulario: Clases `.fl` y `.f` para etiquetas e inputs (`height: 46px`, `border-radius: 10px`, `background: var(--field)`), botón primario `.go` (`height: 52px`, `background: var(--accent)`), botón de Google `.gbtn`, divisor `.or` con línea, checkbox `.showpw` con `accent-color`, mensajes `.err` y `.hint`.
- **Rationale**: El Principio VI de la Constitución exige conformidad estricta con `base.html`, garantizando consistencia visual absoluta y reutilización de estilos probados sin introducir estilos ad-hoc.
- **Alternatives considered**:
  - *Generar componentes UI genéricos con Tailwind arbitrario*: Rechazado por violar directamente el Principio VI y generar disparidad visual respecto al mockup de referencia.

---

## 2. Paridad de DTOs y Servicios API (`src/services/` y `src/types/`)

- **Decision**: Crear el servicio `src/services/authService.ts` encapsulando los endpoints del backend definidos en el contrato OpenAPI `specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml`:
  - `POST /register`: `registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse>`
  - `POST /register/google`: `registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse>`
  - `POST /verify`: `verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse>`
  - `POST /resend-verification`: `resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse>`
  - Modelos TypeScript en `src/types/auth.ts`: Interfaces exactas para Request y Response DTOs, más la estructura estándar de error `ApiErrorResponse` (`code`, `message`, `fields`).
  - Al recibir `access_token` en `registerWithGoogle` o `verifyEmail`, invocar `setAuthToken(token)` de `src/services/apiClient.ts` para persistir la sesión en `localStorage` y memoria.
- **Rationale**: Cumple rigurosamente los Principios I (Separación Componente/Servicio) y II (Type Safety y Paridad DTO) de la Constitución.
- **Alternatives considered**:
  - *Llamadas Axios directas en los componentes de página*: Descartado rotundamente por violar el Principio I.

---

## 3. Validación de Formulario y Retroalimentación de Contraseña

- **Decision**: Implementar validación integral en el cliente antes del envío (Principio III):
  - Nombre completo: No vacío, mínimo 2 caracteres.
  - Correo electrónico: Expresión regular RFC-compliant `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, con trim automático de espacios y normalización a minúsculas.
  - Contraseña: Reglas estrictas:
    1. Longitud entre 8 y 20 caracteres (`p.length >= 8 && p.length <= 20`).
    2. Al menos una letra mayúscula (`/[A-Z]/.test(p)`).
    3. Al menos una letra minúscula (`/[a-z]/.test(p)`).
    4. Caracteres especiales permitidos exclusivamente `/ # $ %` (`/^[A-Za-z0-9/#$%]+$/.test(p)` y al menos un símbolo presente).
  - Retroalimentación interactiva: Lista dinámica de checks debajo del input de contraseña que se actualiza en tiempo real al tipear (conforme a la clarificación de spec).
  - Mapeo de errores de backend: Si el backend responde `400` con `fields`, se asocian a los inputs correspondientes; si responde `409` con `resend_verification: true`, se muestra la opción de reenviar correo de activación.
- **Rationale**: Proporciona UX inmediata, previene solicitudes inválidas al backend y respeta las restricciones de seguridad ratificadas.
- **Alternatives considered**:
  - *Validar únicamente al hacer submit*: Rechazado porque genera frustración en contraseñas complejas.

---

## 4. Integración con Google Identity Services (OAuth2)

- **Decision**: Soportar Google Sign-In mediante Google Identity Services (GIS).
  - Se lee `VITE_GOOGLE_CLIENT_ID` desde variables de entorno.
  - Si `VITE_GOOGLE_CLIENT_ID` no está configurado (entorno de pruebas/desarrollo local), se muestra un aviso amistoso al intentar usarlo ("Registro con Google no configurado en este entorno") sin romper la aplicación, reflejando el status `503` del backend.
  - Al obtener el `id_token` de Google, se despacha a `POST /api/v1/register/google`.
- **Rationale**: Alineado con las notas del contrato OpenAPI del backend y con la experiencia fluida de un solo clic.
- **Alternatives considered**:
  - *Redirección completa con Backend OAuth callback*: Descartado porque el backend ya implementó la validación directa del token ID de Google (`POST /api/v1/register/google` con `{ id_token }`).

---

## 5. Arquitectura de Rutas y Componentes en Frontend

- **Decision**:
  - Rutas en `AppRoutes` (`src/App.tsx`):
    - `/registro/cliente` -> `ClientRegisterPage`
    - `/verificar-cuenta` -> `VerifyAccountPage` (recibe query param `?token=...`)
  - Componentes en `src/components/auth/`:
    - `ClientRegisterForm.tsx`: Formulario con inputs, checks dinámicos de contraseña y botón Google.
    - `PasswordRequirementList.tsx`: Indicadores visuales de cumplimiento de reglas de contraseña.
    - `VerificationNotice.tsx`: Vista de éxito tras registro indicando revisar el correo, con botón de reenvío.
  - En `src/components/layout/Header.tsx`:
    - Agregar enlace/botón destacado "Crear cuenta" hacia `/registro/cliente`.
- **Rationale**: Modularidad, reusabilidad de vistas de autenticación y fácil testeo unitario.
- **Alternatives considered**:
  - *Colocar todo el formulario en una sola función en `ClientRegisterPage.tsx`*: Descartado por restar mantenibilidad y dificultar testing aislado de componentes.

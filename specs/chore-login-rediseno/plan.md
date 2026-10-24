# Implementation Plan: Rediseño de Login según Prototipo v2

**Branch**: `specs/03-rediseno-login` | **Date**: 2026-10-23 | **Spec**: [specs/03-rediseno-login/spec.md](spec.md)

**Input**: Feature specification from `specs/03-rediseno-login/spec.md`

## Summary

Implementación en el frontend de AlToque del **Rediseño de Login según Prototipo v2**. La funcionalidad transforma la pantalla actual de inicio de sesión (actualmente renderizada como una página completa y aislada con fondo blanco) en un **diálogo modal centrado con backdrop/overlay semitransparente** montado directamente sobre la portada (`HomePage`). 

El rediseño actualiza la identidad visual de acuerdo a la referencia oficial (`docs/ui-reference/AlToque_flujo_completo_v2.html`):
- Modal con esquinas redondeadas (`20px`), sombra `0 24px 60px rgba(0,0,0,.3)` y overlay `rgba(0,0,0,.55)`.
- Botón principal verde institucional (`#178052`, token `brand-green`) con el texto exacto **"Ingresar"**.
- Checkbox interactivo **"Mostrar contraseña"** para alternar la visibilidad de los caracteres.
- Pie con enlace directo **"¿No tenés una cuenta? Registrate"**.
- Controles de cierre: botón con cruz superior derecha ("×"), clic en el backdrop exterior y tecla `Escape`.
- Modal routing en `App.tsx` usando rutas anidadas con `<Outlet />` en `RootRoute`, manteniendo la portada de fondo activa sin desmontarla.
- **Alcance estricto**: Preservación total de la lógica de autenticación, validaciones en cliente, flujo de Google OAuth y servicios API existentes sin alterar endpoints ni backend.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022  
**Primary Dependencies**:
- React 19.x (`react`, `react-dom`)
- Tailwind CSS 3.4 (`tailwindcss`, `@tailwind base/components/utilities`)
- React Router DOM 7 (`react-router-dom`)
- Axios (`axios` versión 1.x) - cliente HTTP en `src/services/apiClient.ts`
- Google Identity Services (GIS) - integrado en `GoogleLoginButton.tsx`

**Build Tool / Bundler**: Vite (`vite`, `@vitejs/plugin-react`)  
**Package Manager**: npm (con `package-lock.json`)  
**Testing**: Vitest (`vitest`), React Testing Library (`@testing-library/react`), jsdom  
**Target Platform**: Navegadores Web Modernos (desktop y responsive mobile desde 320px)  
**Project Type**: Single Page Application (SPA / React)  

**Performance Goals**:
- Apertura y cierre instantáneo del modal (< 50ms) con animaciones CSS fluidas.
- 0 Cumulative Layout Shift (CLS) en la portada de fondo.
- Ninguna duplicación de llamadas a servicios ni solicitudes HTTP redundantes.

**Constraints**:
- Cumplimiento estricto del Principio VI de la Constitución: fidelidad visual exacta con el archivo de prototipo v2.
- No alterar contratos DTOs de autenticación (`LoginRequest`, `LoginResponse`, `UserSession`).
- No modificar endpoints ni la capa de servicios (`src/services/authService.ts`).

---

## Constitution Check

*GATE: Evaluado antes y después del diseño técnico.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :--- | :--- |
| **I. Component & Service Separation** | **PASÓ** | Los componentes `LoginPage.tsx` y `LoginForm.tsx` manejan exclusivamente presentación, eventos de teclado y visibilidad. Las llamadas HTTP continúan centralizadas en `useAuth` y `authService.ts`. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASÓ** | No se introducen nuevos tipos de red ni se alteran los existentes. Se preserva el tipado estricto en `src/types/auth.ts`. Cero uso de `any`. |
| **III. Client-Side Form & State Validation** | **PASÓ** | Toda la lógica de validación cliente existente (`validateLoginForm`, validaciones reactivas `< 100ms`, formato email y password obligatorios) se mantiene idéntica. |
| **IV. Environment-Driven Configuration** | **PASÓ** | No se agregan variables nuevas; la configuración existente mediante `VITE_` se mantiene sin modificaciones. |
| **V. Developer Experience & Local Readiness** | **PASÓ** | La suite completa de tests de Vitest (`npm test`) y la ejecución local (`npm run dev`) se mantienen operativas sin configuraciones manuales. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASÓ** | Implementación idéntica a los selectores `#login` y `.lbk` del prototipo v2: modal con radio 20px, sombra 0 24px 60px, color `#178052`, checkbox "Mostrar contraseña" y pie de registro. |

---

## Phase 0: Research & Key Technical Decisions

Todas las investigaciones y decisiones de diseño fueron resueltas y consolidadas en [`research.md`](research.md):

1. **Estrategia de Enrutamiento (Modal Routing)**:
   - Se adopta la configuración con rutas hijas y `<Outlet />` en `RootRoute` (`src/App.tsx`).
   - La ruta `/login` pasa a ser hija de `/`. `RootRoute` renderiza `<HomePage />` y debajo el `<Outlet />`.
   - Cuando la ruta es `/`, el `<Outlet />` no renderiza nada extra; cuando la ruta es `/login`, se monta `<LoginPage />` con su overlay fijo.
   - En `AppLayout`, se actualiza `isHome = location.pathname === '/' || location.pathname === '/login'` para evitar paddings laterales de contenedor en la portada mientras el modal está activo.

2. **Gestión de la Visibilidad de Contraseña**:
   - Se ubica como estado local en `LoginForm.tsx` (`const [showPassword, setShowPassword] = useState(false)`).
   - El input alterna dinámicamente entre `type="password"` y `type="text"`.
   - No se introduce hook independiente al tratarse de un detalle de presentación puramente local.

3. **Manejo de Scroll en Mobile y Viewports Reducidos**:
   - Se aplica `max-height: calc(100vh - 32px)` y `overflow-y: auto` al contenedor del diálogo modal.
   - En `LoginPage`, se bloquea el scroll del documento (`document.body.style.overflow = 'hidden'`) al abrir el modal y se restablece al cerrarlo.

4. **Matriz de Impacto en Pruebas Automatizadas**:
   - `GoogleLoginButton.test.tsx`: 100% preservado sin cambios.
   - `LoginForm.test.tsx`: Se actualiza la búsqueda del botón de submit de `/Iniciar Sesión/i` a `/Ingresar/i` (o expresión regular combinada). Se agregan pruebas unitarias para el checkbox "Mostrar contraseña" y la presencia del link a `/registro`. Las 18 pruebas de validación y respuestas de red se preservan intactas.
   - `LoginPage.test.tsx`: Se actualizan las aserciones para validar el renderizado del diálogo modal sobre la estructura base, el botón de cierre "×", el descarte por clic en backdrop y tecla `Escape`.

---

## Phase 1: Architecture & Design Artifacts

Los artefactos de diseño y contratos fueron generados en la carpeta del feature:

1. **Data Model & UI State**: [`data-model.md`](data-model.md)
   - Define el estado local del modal (`showPassword`, manejadores de descarte y lifecycle de body lock).
   - Documenta el diagrama de estados de la interfaz entre portada, modal abierto, alternancia de visibilidad y envío.

2. **UI & Component Contracts**: [`contracts/ui-contracts.md`](contracts/ui-contracts.md)
   - Especifica la interfaz del componente `LoginPage.tsx` (roles ARIA `dialog`, `aria-modal="true"`, backdrop `.lbk`, botón de cierre superior).
   - Especifica las extensiones en `LoginForm.tsx` (estilo de botón verde institucional `#178052`, checkbox "Mostrar contraseña", footer de registro).
   - Especifica la firma de enrutamiento en `src/App.tsx`.

3. **Quickstart & Validation Guide**: [`quickstart.md`](quickstart.md)
   - Guía paso a paso para verificar manualmente los cuatro escenarios clave (modal sobre portada, visibilidad de clave, mobile responsiveness y submit exitoso).
   - Comandos de prueba con Vitest y verificación de linter.

---

## Phase 2: Implementation Breakdown & Work Packages

La ejecución de la implementación se organizará en los siguientes paquetes de trabajo secuenciales:

### WP1: Soporte de Enrutamiento Modal en `src/App.tsx`
- Modificar `RootRoute` para renderizar `<HomePage />` y `<Outlet />`.
- Anidar la ruta `login` como hija de `/` (`<Route path="/" element={<RootRoute />}><Route path="login" element={<LoginPage />} /></Route>`).
- Actualizar `AppLayout` para que considere `isHome` cuando la ruta sea `/` o `/login`.

### WP2: Rediseño del Formulario en `src/components/auth/LoginForm.tsx`
- Agregar estado local `showPassword` (`useState(false)`).
- Vincular el tipo del input de contraseña a `showPassword ? 'text' : 'password'`.
- Insertar el checkbox estilizado `<label className="showpw">` con texto "Mostrar contraseña".
- Actualizar el botón de submit con estilos de la referencia v2 (color `bg-brand-green`, padding y texto "Ingresar").
- Asegurar que las alertas existentes (`Alert`) y el flujo de reenvío de activación se rendericen armónicamente dentro del nuevo layout.

### WP3: Rediseño del Contenedor Modal en `src/pages/LoginPage.tsx`
- Convertir la vista en una ventana modal flotante:
  - Overlay de fondo `.lbk` (`fixed inset-0 bg-black/55 backdrop-blur-[2px]`).
  - Contenedor modal centrado con esquinas `rounded-[20px]`, sombra prominente y `max-h-[calc(100vh-32px)] overflow-y-auto`.
  - Botón de cierre "×" en la esquina superior derecha que redirige a `/`.
  - Capturador de clics en backdrop para cerrar el diálogo.
  - Listener de teclado para tecla `Escape`.
  - Bloqueo de scroll en `document.body` mientras el modal está activo.
  - Título "Iniciar sesión", formulario `LoginForm`, separador, botón `GoogleLoginButton` y pie "¿No tenés una cuenta? Registrate".

### WP4: Actualización y Ampliación de Suites de Tests
- Actualizar consultas de botón de submit en `LoginForm.test.tsx` (`/Ingresar/i`).
- Agregar tests en `LoginForm.test.tsx` para probar la alternancia de tipo en el input de contraseña y el link de registro.
- Actualizar `LoginPage.test.tsx` para reflejar el comportamiento del modal, verificación de cierre por botón "×", clic exterior y `Escape`.
- Correr suite completa y verificar cero regresiones.

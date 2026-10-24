# Technical Research: Rediseño de Login según Prototipo v2

**Feature Branch**: `specs/03-rediseno-login`  
**Date**: 2026-10-23  
**Status**: Completed  

---

## 1. Estrategia de Enrutamiento para Diálogo Modal sobre la Portada

### Contexto
En la implementación actual, `/login` es una ruta de primer nivel en `src/App.tsx` que desmonta la aplicación base y monta `LoginPage` dentro del contenedor `<main>` estándar de `AppLayout`. En el prototipo v2 (`docs/ui-reference/AlToque_flujo_completo_v2.html`), el login no es una pantalla aislada, sino un diálogo modal con overlay semitransparente (`.lbk` y `#login`) suspendido sobre la portada (`HomePage`).

### Alternativas Evaluadas

1. **Opción A: Modal Routing jerárquico con rutas anidadas y `<Outlet />` (`react-router-dom`)**:
   - Estructurar la ruta `/` con un layout o envoltorio de portada que exponga un `<Outlet />`, configurando `/login` como ruta hija (`<Route path="/" element={<HomeLayout />}><Route index element={<HomePage />} /><Route path="login" element={<LoginPage />} /></Route>`).
   - *Pros*: Idiomático en React Router para rutas hijas.
   - *Contras*: Requiere alterar la jerarquía de `AppRoutes`, introducir un nuevo layout intermedio para la portada o mutar `RootRoute`. Además, la barra de navegación del `Header` contiene botones de navegación directa y `RootRoute` posee lógica condicional de hidratación (`isInitializing`, `isAuthenticated`). Forzar a `HomePage` a ser un layout contenedor agrega complejidad innecesaria en la jerarquía de rutas principales.

2. **Opción B: Rutas paralelas / Composición contextual en `RootRoute` o `HomePage` con subruta o modal de ruta**:
   - Conservar `/login` en el enrutador pero haciendo que la vista de login se renderice sobre la portada.
   - Si `location.pathname === '/login'`, se renderiza `HomePage` y sobre ella se monta el diálogo modal (bien sea delegándolo a `LoginPage` o un componente modal de login).
   - O alternativamente: En `AppRoutes`, la ruta `/login` renderiza `<LoginPage />`, y `LoginPage` compone directamente `<HomePage />` como fondo de capa base con el overlay y modal por encima (`position: fixed; inset: 0; z-index: 60`).

3. **Opción C: Modal Routing limpio mediante Rutas Hijas en `RootRoute` con `<Outlet />`**:
   - En `src/App.tsx`, `RootRoute` actúa como componente integrador: si está inicializando muestra loading; si está autenticado redirige a `/dashboard`; si no, renderiza `<HomePage />` y un `<Outlet />` para modales de autenticación sobre la home (`/login`).
   - Se declara en `AppRoutes`:
     ```tsx
     <Route path="/" element={<RootRoute />}>
       <Route path="login" element={<LoginPage />} />
     </Route>
     ```
   - Si la ruta es `/`, el `<Outlet />` en `RootRoute` es nulo y sólo se ve la portada. Si la ruta es `/login`, se renderiza `HomePage` y el `<Outlet />` renderiza `LoginPage`, el cual se despliega en un portal/capa fija con su overlay y modal.

### Decisión Seleccionada
**Opción C (Modal Routing con `<Outlet />` en `RootRoute`)**.
- **Justificación**: Es la forma estándar y declarativa en `react-router-dom 7`. Permite que la URL `/login` sea navegable directamente, compartible y recargable, conservando la portada de fondo viva sin duplicar renderizados ni instanciar manualmente `HomePage` dentro de `LoginPage`.
- **Comportamiento ante cierre**: Al hacer clic en "×", en el overlay exterior o presionar `Escape`, `LoginPage` ejecuta `navigate('/')`, lo que desmonta el modal fluidamente sin alterar el historial.
- **Trade-offs aceptados**: `RootRoute` debe incluir `<Outlet />` debajo de `<HomePage />`. Para mantener consistencia con los márgenes de `AppLayout`, cuando la ruta es `/login`, `AppLayout` debe tratarla con el mismo ancho completo que `/` (`isHome = location.pathname === '/' || location.pathname === '/login'`), garantizando que la portada de fondo ocupe el 100% del viewport sin el `max-w-7xl px-4 py-8` de las páginas internas.

---

## 2. Gestión del Estado de Visibilidad de la Contraseña

### Contexto
El prototipo v2 cuenta con una casilla de verificación `<label class="showpw"><input type="checkbox" id="lsp"> Mostrar contraseña</label>`. Actualmente, `LoginForm.tsx` tiene un input fijo `type="password"`.

### Alternativas Evaluadas

1. **Opción A: Hook personalizado `useTogglePassword`**:
   - Crear un hook independiente `src/hooks/useTogglePassword.ts`.
   - *Pros*: Reutilizable si otros formularios de login/registro necesitaran exactamente la misma lógica aislada.
   - *Contras*: Sobre-ingeniería innecesaria para un simple boolean (`const [showPassword, setShowPassword] = useState(false)`). Genera archivos adicionales sin valor agregado, dado que el registro ya implementa su propia visualización/requisitos en línea.

2. **Opción B: Estado local en `LoginForm.tsx`**:
   - Gestionar el boolean con `const [showPassword, setShowPassword] = useState(false)` directamente en `LoginForm.tsx`.
   - El input de contraseña evalúa: `type={showPassword ? 'text' : 'password'}`.
   - El checkbox asocia `checked={showPassword}` y `onChange={(e) => setShowPassword(e.target.checked)}`.

### Decisión Seleccionada
**Opción B (Estado local en `LoginForm.tsx`)**.
- **Justificación**: La visibilidad de la contraseña es puramente un detalle de presentación e interacción exclusivo de este formulario. Cumple el Principio I de la Constitución (el componente UI encapsula su estado de presentación) y no requiere ningún hook desacoplado.

---

## 3. Manejo de Scroll y Viewport en Pantallas Pequeñas / Mobile

### Contexto
En dispositivos móviles con pantallas de altura reducida (ej. pantallas en orientación apaisada o dispositivos de 320px-360px de ancho con teclados en pantalla virtuales), un diálogo modal centrado (`top: 50%; transform: translate(-50%, -50%)`) puede desbordar verticalmente la pantalla si su altura es mayor que el viewport, recortando el botón de envío o las alertas.

### Alternativas Evaluadas

1. **Opción A: Scroll en el documento completo (`body`)**:
   - Permitir que el body haga scroll mientras el modal flota.
   - *Contras*: Produce "scroll chaining" confuso, donde el usuario scrollea la portada de fondo en vez del modal.

2. **Opción B: Bloqueo de body (`overflow: hidden`) y contenedor de diálogo scrolleable (`max-height: calc(100% - 32px); overflow-y: auto`)**:
   - Configuración idéntica a la maqueta v2:
     - Overlay fijo `.lbk` en `inset: 0`, `position: fixed`, `background: rgba(0, 0, 0, 0.55)`, `z-index: 60`.
     - Contenedor modal `#login` en `position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%)`.
     - Reglas de contención: `width: 400px; max-width: calc(100% - 32px); max-height: calc(100% - 32px); overflow-y: auto;`.
     - Bloqueo de scroll en el fondo mientras el modal está abierto (`document.body.style.overflow = 'hidden'`).

### Decisión Seleccionada
**Opción B (Contenedor con `max-height` adaptativo, `overflow-y: auto` y bloqueo de scroll de fondo)**.
- **Justificación**: Idéntico a la implementación verificada en el prototipo v2. Garantiza que en pantallas ultrapequeñas el modal nunca exceda los límites de la pantalla y el usuario pueda scrollear internamente su contenido de forma suave.

---

## 4. Estrategia y Matriz de Pruebas Automatizadas

### Contexto
Existen suites de pruebas completas en Vitest para:
- `src/pages/LoginPage.test.tsx` (3 tests)
- `src/components/auth/LoginForm.test.tsx` (18 tests)
- `src/components/auth/GoogleLoginButton.test.tsx` (5 tests)

### Análisis de Impacto en Tests

1. **`GoogleLoginButton.test.tsx`**:
   - **Impacto**: Cero. El componente no sufre modificaciones de props ni lógica.
   - **Acción**: Se mantiene intacto al 100%.

2. **`LoginForm.test.tsx`**:
   - **Impacto**: Mínimo y localizado.
   - Los 18 tests actuales buscan el botón por texto `/Iniciar Sesión/i` (ej. `screen.getByRole('button', { name: /Iniciar Sesión/i })`).
   - Dado que el botón cambia su etiqueta a **"Ingresar"** (según prototipo v2), las consultas que busquen `/Iniciar Sesión/i` deben actualizarse para buscar `/Ingresar/i` o admitir ambas regex (`/Ingresar|Iniciar Sesión/i`).
   - **Nuevos tests a añadir**:
     - Test de casilla "Mostrar contraseña": verificar que el input cambia de `type="password"` a `type="text"` al marcar el checkbox.
     - Test de enlace al registro: verificar que el pie muestra "¿No tenés una cuenta? Registrate" y que el enlace/botón redirige o apunta a `/registro`.
   - **Lógica preservada**: Los 18 tests de validación cliente (email requerido, formato inválido, bloqueo anti-brute force, 401 anti-enumeración, 403 cuenta no verificada con reenvío, 429 rate limit, errores de red) permanecen vigentes.

3. **`LoginPage.test.tsx`**:
   - **Impacto**: Moderado.
   - Actualmente monta `<LoginPage />` aislado bajo `<MemoryRouter initialEntries={['/login']}>`. Al pasar a modal, los tests de redirección de sesión activa (FR-014) y de submit exitoso que navega a Dashboard siguen funcionando igual, actualizando únicamente la búsqueda del botón de submit de `/Iniciar Sesión/i` a `/Ingresar/i`.
   - **Nuevos tests a añadir**:
     - Cierre del modal al hacer clic en el botón de cerrar ("×").
     - Cierre del modal al hacer clic en el backdrop/overlay exterior.
     - Cierre del modal al presionar la tecla `Escape`.

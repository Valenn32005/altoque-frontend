# Tasks: Rediseño de Login según Prototipo v2

**Feature**: `03-rediseno-login`  
**Branch**: `specs/03-rediseno-login`  
**Input**: `specs/03-rediseno-login/spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/ui-contracts.md` y `quickstart.md`  
**Target Output**: Rediseño visual del inicio de sesión como diálogo modal centrado con overlay semitransparente sobre la portada (`HomePage`), botón verde `#178052` ("Ingresar"), checkbox "Mostrar contraseña", enlace a registro y cierre accesible por cruz, fondo exterior y Escape.

**Reglas de ejecución**:

- Cada tarea deja `npm run typecheck` y `npm test` en verde.
- Cada tarea incluye sus tests colocalizados.
- No se agregan dependencias a `package.json`.
- No se modifica lógica de autenticación, `authService` ni contratos del backend.
- `[P]` solo se aplica a tareas que tocan archivos distintos y no dependen entre sí.

---

## Phase 1: Routing y Soporte de Modal sobre Portada

**Purpose**: Habilitar el enrutamiento de `/login` como ruta anidada sobre la portada (`HomePage`) mediante `<Outlet />` en `RootRoute`, ajustando el layout para garantizar el ancho completo sin márgenes laterales en la vista base.

**Checkpoint**: `npm run typecheck` y `npm test` en verde. Acceder a `/login` renderiza `HomePage` como fondo y monta el contenedor hijo a través de `<Outlet />`.

- [x] T001 [US1] Configurar modal routing con `<Outlet />` y adaptar contenedor en `src/App.tsx`.
  - **Detalle**: En `RootRoute`, renderizar `<HomePage />` y debajo `<Outlet />` cuando el usuario no esté autenticado. En `AppRoutes`, anidar `/login` como ruta hija de `/` (`<Route path="/" element={<RootRoute />}><Route path="login" element={<LoginPage />} /></Route>`). En `AppLayout`, actualizar la condición `isHome` a `location.pathname === '/' || location.pathname === '/login'` para que la portada mantenga el ancho completo `w-full overflow-x-hidden` sin la restricción `max-w-7xl px-4 py-8`.
  - **Tests**: Verificar que las rutas existentes (`/`, `/registro`, etc.) y los tests que consumen `App.tsx` sigan compilando y pasando (`npm test`).
  - **Commit sugerido**: `feat(routing): enable modal routing for login over homepage`

---

## Phase 2: Rediseño Visual de LoginForm y Controles v2

**Purpose**: Adaptar el formulario a la identidad visual v2: botón verde institucional (`#178052`, token `brand-green`) con texto "Ingresar", casilla de verificación "Mostrar contraseña", enlace a registro al pie y actualización de la suite de pruebas colocalizada.

**Checkpoint**: `npm run typecheck` y `npm test src/components/auth/LoginForm.test.tsx` en verde con todas las validaciones de cliente y respuestas de red operativas.

- [ ] T002 [US2] Implementar nuevos controles visuales, checkbox de alternancia y pie en `src/components/auth/LoginForm.tsx`.
  - **Detalle**: Incorporar el estado local `const [showPassword, setShowPassword] = useState(false)`. Vincular el input de contraseña a `type={showPassword ? 'text' : 'password'}`. Añadir el checkbox `<label className="showpw"><input type="checkbox" ... /> Mostrar contraseña</label>` con estilos de token (`text-brand-muted`, `accent-color: var(--cred, #178052)`). Actualizar el botón principal de submit con clases Tailwind de marca: color verde `#178052` (`bg-brand-green hover:bg-brand-green-dark`), altura `52px`, texto en reposo `"Ingresar"` y en carga `"Ingresando..."`. Agregar al pie del formulario la línea de texto: `¿No tenés una cuenta?` con enlace hacia `/registro`. Preservar intacta la lógica de `validateLoginForm`, `useAuth`, feedback de errores (401, 403, 429, red) y reenvío de activación.
  - **Commit sugerido**: `feat(auth): update login form with v2 styling, show password toggle and register link`

- [ ] T003 [US2] Actualizar selectores y ampliar cobertura en `src/components/auth/LoginForm.test.tsx`.
  - **Detalle**: Actualizar las consultas del botón de submit que buscaban `/Iniciar Sesión/i` para buscar `/Ingresar/i` (o `/Ingresar|Iniciar Sesión/i`). Añadir test que valide la alternancia de visibilidad de la contraseña: escribir en el input, verificar `type="password"`, marcar el checkbox "Mostrar contraseña", verificar que cambia a `type="text"`, desmarcar y verificar retorno a `type="password"`. Añadir test que verifique la presencia del enlace/texto de registro al pie. Comprobar que los 18 tests existentes de validación cliente y manejo de errores continúan pasando.
  - **Commit sugerido**: `test(auth): update submit button selector and add show-password test cases in loginform`

---

## Phase 3: Diálogo Modal, Overlay y Accesibilidad en LoginPage

**Purpose**: Transformar `LoginPage.tsx` en un diálogo modal flotante con backdrop oscuro, esquinas redondeadas (`20px`), sombra `0 24px 60px rgba(0,0,0,.3)`, botón de cierre superior derecho ("×"), cierre por clic exterior o tecla Escape, bloqueo de scroll en el body y actualización de su suite de tests.

**Checkpoint**: `npm run typecheck` y `npm test src/pages/LoginPage.test.tsx` en verde. El diálogo se descarta correctamente retornando a `/`.

- [ ] T004 [US1] Implementar diálogo modal centrado, backdrop y listeners de cierre en `src/pages/LoginPage.tsx`.
  - **Detalle**: Reestructurar el componente para renderizar un overlay fijo `.lbk` (`fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50`) y el contenedor de diálogo centrado (`fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] max-w-[calc(100%-32px)] max-h-[calc(100%-32px)] overflow-y-auto rounded-[20px] bg-white p-8 shadow-[0_24px_60px_rgba(0,0,0,0.3)] z-60`). Agregar atributos de accesibilidad `role="dialog"`, `aria-modal="true"` y `aria-labelledby`. Incorporar botón de cierre con cruz `"×"` en la esquina superior derecha (`aria-label="Cerrar"`). Manejar descarte navegando a `'/'`: clic en la cruz, clic en el backdrop exterior y evento `keydown` con `key === 'Escape'`. En un efecto de ciclo de vida (`useEffect`), aplicar `document.body.style.overflow = 'hidden'` al montar y restaurarlo al desmontar. Preservar la redirección automática a `/dashboard` si el usuario ya cuenta con sesión activa (FR-014).
  - **Commit sugerido**: `feat(auth): redesign loginpage as accessible modal dialog with backdrop and escape dismiss`

- [ ] T005 [US1] [US3] Actualizar y ampliar suite de pruebas en `src/pages/LoginPage.test.tsx`.
  - **Detalle**: Actualizar la suite para verificar la estructura del diálogo modal: presencia de `role="dialog"`, botón de cierre `"×"`, botón de Google OAuth y botón `"Ingresar"`. Validar que al hacer clic en el botón de cerrar `"×"`, al hacer clic en el backdrop exterior o al presionar la tecla `Escape`, se dispare la navegación a `'/'`. Preservar y verificar las pruebas existentes de redirección automática si ya hay sesión activa (FR-014) y navegación al Dashboard tras un submit exitoso.
  - **Commit sugerido**: `test(auth): add modal layout and dismissal test cases in loginpage`

---

## Phase 4: Verificación Integral y Calidad

**Purpose**: Ejecutar la suite completa de tests de la aplicación, comprobación estricta de tipos TypeScript y validación de escenarios de aceptación definidos en quickstart.

**Checkpoint**: Cero errores de TypeScript, 100% de tests pasando en Vitest y fidelidad visual comprobada.

- [ ] T006 Ejecutar validación completa de la suite de pruebas y chequeo de tipos.
  - **Detalle**: Ejecutar `npm run typecheck` (o `npx tsc --noEmit`) y `npm test`. Comprobar que `src/pages/LoginPage.test.tsx`, `src/components/auth/LoginForm.test.tsx` y `src/components/auth/GoogleLoginButton.test.tsx` pasan limpiamente sin advertencias ni regresiones.
  - **Commit sugerido**: `test(auth): verify full test suite and type safety for login redesign`

---

## Dependencies & Execution Order

### Diagrama de Dependencias entre Fases

```mermaid
graph TD
    P1["Phase 1: Routing (App.tsx)"] --> P2["Phase 2: Formulario (LoginForm.tsx & test)"]
    P2 --> P3["Phase 3: Modal (LoginPage.tsx & test)"]
    P3 --> P4["Phase 4: Verificación Integral"]
```

### Dependencias Concretas
- **T001 (Routing)**: Sin dependencias de componentes previos; habilita que `/login` sea consumido como subruta modal sobre la home.
- **T002 (LoginForm UI)**: Requiere T001 para renderizarse en el contexto del modal.
- **T003 (LoginForm Tests)**: Depende de T002 para validar los nuevos selectores (`/Ingresar/i`) y el checkbox de clave.
- **T004 (LoginPage UI)**: Depende de T002 (formulario v2) para ensamblar el diálogo modal, backdrop y controles de salida.
- **T005 (LoginPage Tests)**: Depende de T004 para verificar los eventos de descarte (cruz, backdrop, Escape) y submit.
- **T006 (Verificación)**: Requiere la finalización de T001 a T005.

---

## User Story Mapping

| Historia de Usuario | Tareas Principales |
| :--- | :--- |
| **US1** · Diálogo modal sobre la portada con backdrop y salida accesible | T001, T004, T005 |
| **US2** · Fidelidad visual v2, botón verde "Ingresar", toggle de contraseña y pie | T002, T003 |
| **US3** · Preservación de alertas, validaciones cliente, Google OAuth y redirecciones | T002, T004, T005, T006 |

---

## Parallel Opportunities

- **T002 y T003**: Se desarrollan de manera acoplada en la capa de formulario (`LoginForm.tsx` y `LoginForm.test.tsx`).
- **T004 y T005**: Se desarrollan de manera colocalizada en la capa de diálogo modal (`LoginPage.tsx` y `LoginPage.test.tsx`).
- Dado que el alcance de la feature es conciso y está enfocado en 3 archivos principales de producción (`App.tsx`, `LoginForm.tsx`, `LoginPage.tsx`), la secuencia lineal ordenada por fase (Phase 1 → Phase 2 → Phase 3 → Phase 4) garantiza máxima estabilidad y cero conflictos entre archivos.

---

## Estrategia de Commits Atómicos

1. **Un commit por fase (o por tarea según necesidad)**, respetando la convención Angular/Conventional Commits en español o inglés técnico con lista de archivos explícita:
   - **Fase 1 (Routing)**:
     - Mensaje: `feat(routing): enable modal routing for login over homepage`
     - Archivos: `src/App.tsx`
   - **Fase 2 (Formulario)**:
     - Mensaje: `feat(auth): update login form with v2 styling, show password toggle and register link`
     - Archivos: `src/components/auth/LoginForm.tsx`, `src/components/auth/LoginForm.test.tsx`
   - **Fase 3 (Modal)**:
     - Mensaje: `feat(auth): redesign loginpage as accessible modal dialog with backdrop and escape dismiss`
     - Archivos: `src/pages/LoginPage.tsx`, `src/pages/LoginPage.test.tsx`
   - **Fase 4 (Verificación)**:
     - Si hay ajustes de formato/documentación: `test(auth): verify full test suite and type safety for login redesign`
2. Antes de cada commit, verificar que `npm run typecheck` y `npm test` estén completamente en verde.
3. No incluir en ningún commit archivos no relacionados ni artefactos transitorios.

---

## Notas Obligatorias

- **Selector de botón de submit en `LoginForm.test.tsx`**: Cambia de `/Iniciar Sesión/i` a `/Ingresar/i` para coincidir exactamente con el diseño v2.
- **`GoogleLoginButton.test.tsx`**: **NO se modifica**. El componente conserva íntegramente sus props, lógica de GIS y pruebas.
- **Sin dependencias nuevas**: Se utilizan exclusivamente Tailwind CSS, React 19 y React Router DOM 7 ya instalados.
- **Sin alteración de autenticación**: No se modifican `authService.ts`, `apiClient.ts`, tokens JWT, endpoints ni contratos DTOs del backend.

# Tasks: Soporte Dual Role en Frontend AlToque

**Feature**: `04-dual-role-frontend`  
**Branch**: `04-dual-role-frontend`  
**Input**: `specs/04-dual-role-frontend/spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/interfaces.md` y `quickstart.md`  
**Target Output**: Soporte completo para usuarios con doble rol activo (`CLIENT` y `PROFESSIONAL`) en el frontend de AlToque: selección obligatoria e ineludible de rol inicial al iniciar sesión mediante un diálogo modal bloqueante y acción de conmutación de rol en caliente desde el menú del Header (`POST /api/v1/me/switch-role`) con redirección a `/` y persistencia actualizada.

**Reglas de ejecución**:

- Cada tarea deja `npm run typecheck` y `npm test` en verde.
- Cada tarea incluye sus tests colocalizados.
- No se agregan dependencias a `package.json`.
- No se modifica lógica de autenticación fuera de lo que piden estas tareas.
- Sesiones viejas sin roles no rompen la app: `roles` es siempre opcional.
- `[P]` solo se aplica a tareas que tocan archivos distintos y no dependen entre sí.

---

## Phase 1: Tipos y DTOs

**Purpose**: Incorporar en el modelo de dominio y tipado TypeScript las colecciones de roles y los contratos de solicitud/respuesta para la conmutación de rol.

**Checkpoint**: `npm run typecheck` y `npm test` en verde. Las interfaces y tipos exportados satisfacen los contratos sin introducir `any`.

- [x] T001 [US1] [US2] Agregar campos `roles?: string[]`, DTOs de conmutación de rol y tipos de estado en `src/types/auth.ts`.
  - **Detalle**:
    - Agregar `roles?: string[]` como propiedad opcional en `LoginResponse` y `UserSession`.
    - Definir `export interface SwitchRoleRequest { role: UserRole; }`.
    - Definir `export interface SwitchRoleResponse { token: string; role: string; roles: string[]; message: string; }`.
    - Definir `export interface PendingRoleSelection { loginResponse: LoginResponse; availableRoles: UserRole[]; }`.
    - Actualizar `AuthContextType` y `AuthServiceContract` con las firmas necesarias (`switchRole`, `selectRole`, `pendingRoleSelection`).
  - **Tests**: Actualizar o incorporar assertions de tipos en `src/types/authRole.test.ts` (o suite equivalente) validando la opcionalidad de `roles` y la forma de `SwitchRoleResponse`.
  - **Commit sugerido**: `feat(auth): define dual-role DTOs, session types and context contract`

---

## Phase 2: Capa de Servicio (authService)

**Purpose**: Implementar la llamada a `POST /api/v1/me/switch-role`, adaptar el mapeo de sesión para propagar `roles` y garantizar la retrocompatibilidad con sesiones legadas en `isUserSession`.

**Checkpoint**: `npm run typecheck` y `npm test src/services/authService.test.ts` en verde.

- [x] T002 [US1] [US2] Implementar `switchRole`, mapeo de `roles` en `toUserSession` y validación opcional en `isUserSession` en `src/services/authService.ts`.
  - **Detalle**:
    - Modificar `toUserSession(response: LoginResponse)` para transferir `response.roles` hacia `session.roles` cuando esté definido (`...(response.roles !== undefined ? { roles: response.roles } : {})`).
    - Ajustar `isUserSession(value: unknown)` para verificar que si `value.roles` está presente, sea un arreglo de strings, pero manteniéndolo como opcional para no invalidar sesiones viejas guardadas en `localStorage`.
    - Implementar el método `switchRole(role: UserRole): Promise<SwitchRoleResponse>` que despacha `POST /api/v1/me/switch-role` enviando `{ role }` en el cuerpo de la solicitud a través de `apiClient`.
    - Capturar errores y mapearlos a `AuthServiceError` mediante `toAuthServiceError(error)`.
  - **Commit sugerido**: `feat(auth): add switchRole service method and preserve roles in user session mapping`

- [x] T003 [US1] [US2] Ampliar la suite de pruebas unitarias en `src/services/authService.test.ts`.
  - **Detalle**:
    - Agregar test para `toUserSession` validando que propaga `roles` cuando existe y no falla si no viene en `LoginResponse`.
    - Agregar test para `isUserSession` comprobando que acepta sesiones tanto con `roles` como sin él.
    - Agregar test para `authService.switchRole` verificando que realiza la llamada `POST /api/v1/me/switch-role` con `{ role: 'CLIENT' }` o `{ role: 'PROFESSIONAL' }` y retorna el `SwitchRoleResponse`.
    - Validar que un error HTTP 400, 401 o 403 en `switchRole` lanza un `AuthServiceError` normalizado.
  - **Commit sugerido**: `test(auth): add unit test coverage for switchRole and dual-role session mapping`

---

## Phase 3: Contexto de Autenticación (AuthContext)

**Purpose**: Incorporar en `AuthContext` el estado transitorio `pendingRoleSelection`, interceptar los inicios de sesión con rol dual para diferir la persistencia y proveer los métodos `selectRole` y `switchRole`.

**Checkpoint**: `npm run typecheck` y `npm test src/context/AuthContext.test.tsx` en verde.

- [x] T004 [US1] [US2] Incorporar estado intermedio `pendingRoleSelection`, `selectRole` y `switchRole` en `src/context/AuthContext.tsx`.
  - **Detalle**:
    - Incorporar estado `const [pendingRoleSelection, setPendingRoleSelection] = useState<PendingRoleSelection | null>(null)`.
    - Modificar `login` y `loginWithGoogle`: si `response.roles` existe y tiene longitud igual a 2 (`response.roles.length === 2`), guardar en `pendingRoleSelection` (`setPendingRoleSelection({ loginResponse: response, availableRoles: response.roles as UserRole[] })`) y **NO** invocar `persist`. Si tiene 1 solo rol o no viene definido, continuar con `persist(toUserSession(response))` como hoy.
    - Implementar `selectRole(role: UserRole)`: toma `pendingRoleSelection.loginResponse`, genera la sesión con `toUserSession`, sobrescribe `role` con el elegido, llama a `persist(session)` (que actualiza `user` y guarda en `localStorage`), actualiza el token en `apiClient.setAuthToken(session.token)` y limpia `setPendingRoleSelection(null)`.
    - Implementar `switchRole(role: UserRole)`: llama a `authService.switchRole(role)`. Con la respuesta exitosa, actualiza el token con `setAuthToken(response.token)`, actualiza el usuario en memoria y en storage (`saveSession({ ...currentUser, token: response.token, role: response.role as UserRole, roles: response.roles })`), y ejecuta `window.location.assign('/')` o navegación a `/` con `{ replace: true }`.
  - **Commit sugerido**: `feat(auth): intercept dual-role logins and implement selectRole and switchRole in AuthContext`

- [x] T005 [US1] [US2] Actualizar y ampliar la suite de pruebas en `src/context/AuthContext.test.tsx`.
  - **Detalle**:
    - Test de login con un solo rol: comprueba que persiste la sesión inmediatamente sin pasar por `pendingRoleSelection`.
    - Test de login con doble rol (`roles: ['CLIENT', 'PROFESSIONAL']`): comprueba que `user` permanece en `null`, `isAuthenticated` permanece en `false` y `pendingRoleSelection` contiene la respuesta del login.
    - Test de `selectRole`: comprueba que al seleccionar `'CLIENT'` o `'PROFESSIONAL'` se persiste la sesión con el rol elegido y se activa `isAuthenticated: true`.
    - Test de `switchRole`: comprueba que al conmutar de rol se actualiza el token y el rol de la sesión en el contexto y en storage.
  - **Commit sugerido**: `test(auth): add unit tests for dual-role login suspension, role selection and switchRole`

---

## Phase 4: Diálogo Modal de Selección de Rol (RoleSelectorModal)

**Purpose**: Crear el diálogo modal bloqueante de selección de rol con los estilos oficiales y conectarlo al flujo de inicio de sesión.

**Checkpoint**: `npm run typecheck` y `npm test src/components/auth/RoleSelectorModal.test.tsx` en verde.

- [x] T006 [US1] Crear componente modal bloqueante `src/components/auth/RoleSelectorModal.tsx`.
  - **Detalle**:
    - Implementar `RoleSelectorModal` bloqueante con `role="dialog"`, `aria-modal="true"`, `aria-labelledby="role-selector-title"`.
    - Overlay semitransparente fijo (`fixed inset-0 bg-black/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4`).
    - Contenedor con esquinas redondeadas (`20px`), sombra `0 24px 60px rgba(0,0,0,0.3)` y fondo blanco.
    - Sin botón de cierre ("×"). Ignorar pulsación de tecla `Escape` (`event.preventDefault()`) e ignorar clics en el backdrop (`event.stopPropagation()`).
    - Renderizar los dos botones con las opciones:
      1. "Continuar como Cliente" con estilo verde institucional (`#178052`, token `brand-green` / `bg-brand-green`).
      2. "Continuar como Profesional" con estilo azul institucional (`#035C97`, token `brand-blue` / `bg-brand-blue`).
    - Al presionar una opción, invocar el callback `onSelectRole(role)` (que conectará a `selectRole` de `useAuth`).
    - Integrar el modal en `src/pages/LoginPage.tsx` (o en el flujo de login) de modo que se monte automáticamente cuando `pendingRoleSelection !== null`.
  - **Commit sugerido**: `feat(auth): create blocking RoleSelectorModal for dual-role account login`

- [x] T007 [P] [US1] Crear la suite de pruebas unitarias en `src/components/auth/RoleSelectorModal.test.tsx`.
  - **Detalle**:
    - Verificar que renderiza el título descriptivo y los dos botones de rol.
    - Verificar que hacer clic en "Continuar como Cliente" invoca `onSelectRole('CLIENT')`.
    - Verificar que hacer clic en "Continuar como Profesional" invoca `onSelectRole('PROFESSIONAL')`.
    - Verificar que presionar `Escape` no cierra ni descarta el modal.
    - Verificar que hacer clic en el backdrop exterior no cierra el modal.
    - Verificar que no contiene ningún botón con etiqueta de cierre o texto "×".
  - **Commit sugerido**: `test(auth): add unit tests for blocking RoleSelectorModal interactions`

---

## Phase 5: Conmutación de Rol en el Header

**Purpose**: Incorporar en el menú de usuario del Header la opción condicional para cambiar al rol opuesto cuando la cuenta tiene ambos perfiles activos.

**Checkpoint**: `npm run typecheck` y `npm test src/components/layout/Header.test.tsx` en verde.

- [ ] T008 [US2] Agregar opción "Cambiar a [el otro rol]" en `src/components/layout/Header.tsx`.
  - **Detalle**:
    - En el menú desplegable de usuario autenticado (`user && isAuthenticated`), evaluar si `user.roles && user.roles.length === 2`.
    - Si el usuario tiene ambos roles y su rol activo es `CLIENT`, renderizar un botón con el texto `"Cambiar a Profesional"`.
    - Si su rol activo es `PROFESSIONAL`, renderizar un botón con el texto `"Cambiar a Cliente"`.
    - Si el usuario tiene un solo rol o no tiene `roles` definido, no renderizar esta opción.
    - Al hacer clic en el botón de cambio de rol: cerrar el menú desplegable, invocar `switchRole(targetRole)` del contexto y navegar a `/` con `{ replace: true }`.
    - Incluir manejo de estado de carga o deshabilitación temporal mientras la petición esté en curso para evitar clics repetidos.
  - **Commit sugerido**: `feat(layout): add switch-role action to user header dropdown for dual-role users`

- [ ] T009 [US2] Actualizar y ampliar la suite de pruebas en `src/components/layout/Header.test.tsx`.
  - **Detalle**:
    - Test para usuario con `roles: ['CLIENT', 'PROFESSIONAL']` y `role: 'CLIENT'`: verificar que se muestra "Cambiar a Profesional" en el menú desplegable.
    - Test para usuario con `roles: ['CLIENT', 'PROFESSIONAL']` y `role: 'PROFESSIONAL'`: verificar que se muestra "Cambiar a Cliente" en el menú desplegable.
    - Test para usuario con un único rol (`roles: ['CLIENT']` o sin campo `roles`): verificar que la opción de cambio no se renderiza.
    - Test de interacción: hacer clic en "Cambiar a..." verifica que se invoca `switchRole` con el rol alternativo y se navega a `/`.
  - **Commit sugerido**: `test(layout): add tests for switch-role options in Header user menu`

---

## Phase 6: Verificación Integral y Calidad

**Purpose**: Ejecutar la suite completa de tests de la aplicación, comprobación estricta de tipos TypeScript y validación de escenarios de aceptación definidos en quickstart.

**Checkpoint**: Cero errores de TypeScript, 100% de tests pasando en Vitest y linting sin errores.

- [ ] T010 Ejecutar validación completa de suite de pruebas, typecheck y linter.
  - **Detalle**:
    - Ejecutar `npm run typecheck` y comprobar cero errores de compilación.
    - Ejecutar `npm run lint` y verificar que no existan advertencias ni fallos de formato.
    - Ejecutar `npm run build` y asegurar un bundle de producción limpio.
    - Ejecutar `npm test` verificando que los 80+ archivos de test del proyecto pasan sin regresiones.
  - **Commit sugerido**: `test(auth): verify full test suite, lint and typecheck for dual-role frontend feature`

---

## Dependencies & Execution Order

### Diagrama de Dependencias entre Fases

```mermaid
graph TD
    P1["Phase 1: Tipos y DTOs (T001)"] --> P2["Phase 2: authService (T002, T003)"]
    P2 --> P3["Phase 3: AuthContext (T004, T005)"]
    P3 --> P4["Phase 4: RoleSelectorModal (T006, T007)"]
    P3 --> P5["Phase 5: Header (T008, T009)"]
    P4 --> P6["Phase 6: Verificación Final (T010)"]
    P5 --> P6
```

---

## User Story Mapping

| Historia de Usuario | Tareas Principales |
| :--- | :--- |
| **US1** · Selección obligatoria de rol al iniciar sesión con cuenta dual | T001, T002, T003, T004, T005, T006, T007 |
| **US2** · Conmutación de rol en caliente desde el Header | T001, T002, T003, T004, T005, T008, T009 |

---

## Parallel Opportunities

- **T006 y T007**: El desarrollo del componente `RoleSelectorModal.tsx` y su test colocalizado `RoleSelectorModal.test.tsx` pueden avanzar en paralelo una vez completada la Fase 3 (`AuthContext`).
- **Fase 4 y Fase 5**: Una vez disponibles los métodos de `AuthContext` (Fase 3), la implementación del modal (`RoleSelectorModal`) y la conmutación en el `Header` tocan archivos completamente desacoplados y pueden desarrollarse concurrentemente.

---

## Estrategia de Commits Atómicos

Siguiendo el estándar convencional de commits en español, se utilizará un commit por fase:

1. **Fase 1**: `feat(auth): define dual-role DTOs, session types and context contract`
   - Archivos: `src/types/auth.ts`, `src/types/authRole.test.ts`
2. **Fase 2**: `feat(auth): implement switchRole in authService and preserve roles in session`
   - Archivos: `src/services/authService.ts`, `src/services/authService.test.ts`
3. **Fase 3**: `feat(auth): intercept dual-role logins and implement selectRole and switchRole in AuthContext`
   - Archivos: `src/context/AuthContext.tsx`, `src/context/AuthContext.test.tsx`
4. **Fase 4**: `feat(auth): create blocking RoleSelectorModal for dual-role account login`
   - Archivos: `src/components/auth/RoleSelectorModal.tsx`, `src/components/auth/RoleSelectorModal.test.tsx`, `src/pages/LoginPage.tsx`
5. **Fase 5**: `feat(layout): add switch-role action to user header dropdown for dual-role users`
   - Archivos: `src/components/layout/Header.tsx`, `src/components/layout/Header.test.tsx`
6. **Fase 6**: `test(auth): verify full test suite, lint and typecheck for dual-role frontend feature`
   - Archivos: comprobaciones de build y cobertura global.

---

## Notas Obligatorias

1. **Opcionalidad de `roles`**: El campo `roles?: string[]` es estrictamente opcional tanto en `UserSession` como en `LoginResponse`. Esto asegura compatibilidad total con sesiones viejas persistidas en `localStorage` o respuestas de endpoints legados, evitando rupturas en runtime.
2. **Postergación de la sesión**: En cuentas con rol dual (`roles.length === 2`), la sesión **NO** se persiste en `localStorage` ni se asigna a `user` al recibir la respuesta del login. Permanece en el estado transitorio `pendingRoleSelection` hasta que el usuario elige explícitamente su rol en el modal.
3. **Redirección segura en `switchRole`**: Al conmutar de rol, `switchRole` navega a `/` con `{ replace: true }`. Esto previene inconsistencias de estado, carreras de llamadas HTTP o accesos no autorizados a páginas específicas del rol saliente (por ejemplo, `/mi-perfil` o pantallas restringidas por `ProtectedRoute`).

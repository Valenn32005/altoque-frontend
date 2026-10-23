# Research & Technical Decisions: Soporte Dual Role en Frontend AlToque

**Feature**: `specs/04-dual-role-frontend` | **Date**: 2026-10-23

## Resumen de Decisiones de Arquitectura

Este documento consolida las 4 decisiones técnicas principales requeridas para la implementación del soporte dual role en el frontend de AlToque, evaluando el contexto actual del codebase y las alternativas consideradas.

---

### Decisión 1: Dónde vive el estado de "login pendiente de selección de rol"

- **Decisión**: El estado vive directamente en `AuthContext` como `pendingRoleSelection: PendingRoleSelection | null`, exponiendo un método `selectRole(role: UserRole): void` (o `confirmRoleSelection`).
- **Definición de Tipo**:
  ```typescript
  export interface PendingRoleSelection {
    loginResponse: LoginResponse;
    availableRoles: UserRole[];
  }
  ```
- **Justificación**:
  1. `AuthContext` es el dueño centralizado de la máquina de estados de autenticación (`user`, `isAuthenticated`, `isAuthenticating`). Mantener el estado transitorio allí permite que cualquier consumidor o componente de presentación (incluyendo el modal bloqueante montado a nivel aplicación o dentro del flujo de autenticación) reaccione coherentemente sin riesgo de desincronización.
  2. Si se utilizara un hook local o estado exclusivo en `LoginForm`/`LoginPage`, la sesión no estaría centralizada: en caso de login federado (Google OAuth) o futuros puntos de entrada, se requeriría duplicar la lógica de intercepción y suspensión de sesión.
  3. `AuthContext` puede asegurar que `isAuthenticated` permanezca en `false` mientras `pendingRoleSelection !== null`, impidiendo que `ProtectedRoute` permita el acceso a rutas protegidas antes de la elección del rol.
- **Alternativas consideradas**:
  - *Hook propio aislado (`useDualRoleModal`)*: Descartado porque crearía un estado descolgado de `AuthContext`. Para persistir la sesión el hook tendría que llamar a un método especial de `AuthContext` o acceder a `authService` por fuera del ciclo de vida del contexto, rompiendo el Principio I.
  - *Estado local dentro de `LoginPage`*: Descartado porque no protege adecuadamente los inicios de sesión que pudieran originarse fuera de `LoginPage` y no garantiza que la sesión se bloquee de forma global ante navegaciones o efectos secundarios.

---

### Decisión 2: Cuándo se completa y persiste la sesión del usuario

- **Decisión**: La sesión (`UserSession`) se construye y se persiste en `localStorage` (a través de `authService.saveSession`) y se asigna al estado `user` de `AuthContext` **únicamente después de que el usuario hace clic y elige un rol en el selector**.
- **Flujo**:
  1. Si `LoginResponse.roles` tiene 1 solo elemento (o viene ausente en flujos legados): `login` y `loginWithGoogle` llaman de inmediato a `persist(toUserSession(response))` como hoy.
  2. Si `LoginResponse.roles` tiene 2 elementos (`CLIENT` y `PROFESSIONAL`): `login` / `loginWithGoogle` **no** llaman a `persist`. En su lugar, guardan la respuesta en `pendingRoleSelection`. `user` sigue siendo `null`, `isAuthenticated` sigue siendo `false`.
  3. Cuando el usuario hace clic en "Continuar como Cliente" o "Continuar como Profesional": se invoca `selectRole(chosenRole)`. Dicha función genera el `UserSession` con `role: chosenRole` y `roles: ['CLIENT', 'PROFESSIONAL']`, llama a `persist(session)`, limpia `pendingRoleSelection` a `null`, y la sesión queda formalmente activa.
- **Justificación**:
  - Garantiza inviolabilidad de la sesión: ningún token ni rol es guardado en `localStorage` antes de la decisión del usuario, previniendo estados zombies o navegaciones a dashboards erróneos si el usuario recarga la pestaña antes de elegir.

---

### Decisión 3: Qué hace y cómo opera `switchRole` en `AuthContext`

- **Decisión**:
  1. Invoca `authService.switchRole(targetRole)`.
  2. El servicio despacha `POST /api/v1/me/switch-role` con el token JWT actual en los headers (`Authorization: Bearer <token>`) y `{ role: targetRole }` en el body.
  3. Al recibir la respuesta exitosa `SwitchRoleResponse { token, role, roles, message }`:
     - Actualiza el token activo en `apiClient` (`setAuthToken(response.token)`).
     - Actualiza la entidad `UserSession` tanto en memoria (`user`) como en `localStorage` con el nuevo `token`, `role: response.role as UserRole`, y `roles: response.roles`.
     - Navega inmediatamente a la raíz (`/`) usando `navigate('/', { replace: true })` para resetear el árbol de vistas y evitar inconsistencias o errores 403 en pantallas específicas del rol anterior (por ejemplo, `/mi-perfil` o áreas exclusivas de profesionales).
- **Justificación**:
  - La redirección a `/` limpia el estado de las páginas que dependen del rol activo y previene excepciones en llamadas pendientes a APIs que el nuevo rol no tiene permitido consultar.

---

### Decisión 4: Manejo de sesiones antiguas sin el campo `roles` (Retrocompatibilidad)

- **Decisión**: Tratar cualquier sesión existente donde `roles` sea `undefined` como una cuenta con un único rol (`roles = [session.role]` si `session.role` existe, o `[]`).
- **Implementación**:
  - En `authService.isUserSession`: no exigir `roles` como propiedad obligatoria.
  - En `Header.tsx`: la opción de conmutar rol solo se muestra si `user.roles && user.roles.length === 2`. Si `roles` no está definido, se asume rol único y no se muestra el botón de cambio de rol.
  - No romper la aplicación ni invalidar forzosamente sesiones previas.

---

### Decisión 5: Impacto en la suite de pruebas unitarias existentes

- **Decisión**: Actualizar los mocks de datos y los tests que consumen `LoginResponse` y el menú del `Header`:
  1. `src/services/authService.test.ts`:
     - Actualizar mocks de `mockLoginResponse` o agregar casos para `roles?: string[]`.
     - Agregar tests unitarios para `authService.switchRole`.
     - Probar `toUserSession` mapeando `roles` al objeto `UserSession`.
  2. `src/context/AuthContext.test.tsx`:
     - Probar que un login con `roles = ['CLIENT']` establece la sesión inmediatamente.
     - Probar que un login con `roles = ['CLIENT', 'PROFESSIONAL']` entra en estado `pendingRoleSelection` sin fijar `user` ni `isAuthenticated`.
     - Probar que invocar `selectRole` completa la sesión con el rol seleccionado.
     - Probar `switchRole` actualizando token, rol y navegando.
  3. `src/components/layout/Header.test.tsx`:
     - Probar que un usuario con `roles: ['CLIENT', 'PROFESSIONAL']` y `role: 'CLIENT'` ve "Cambiar a Profesional".
     - Probar que un usuario con `roles: ['CLIENT', 'PROFESSIONAL']` y `role: 'PROFESSIONAL'` ve "Cambiar a Cliente".
     - Probar que un usuario con un solo rol (o sin `roles`) no ve la opción de cambio.

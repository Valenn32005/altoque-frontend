# Implementation Plan: Soporte Dual Role en Frontend AlToque

**Branch**: `04-dual-role-frontend` | **Date**: 2026-10-23 | **Spec**: [specs/04-dual-role-frontend/spec.md](spec.md)

**Input**: Feature specification from `specs/04-dual-role-frontend/spec.md`

## Summary

Implementación en el repositorio de Frontend de AlToque del soporte para **cuentas con doble rol activo (Cliente y Profesional)**, permitiendo:
1. Detectar si el usuario que inicia sesión (tradicional o federado con Google) tiene ambos roles (`roles: ["CLIENT", "PROFESSIONAL"]`).
2. Interceptar el flujo de login mediante un **modal bloqueante de selección de rol** ("Continuar como Cliente" en verde `#178052` y "Continuar como Profesional" en azul `#035C97`) antes de completar la sesión en `localStorage`.
3. Ofrecer la opción en el menú del `Header` de **conmutar de rol en caliente** ("Cambiar a Profesional" o "Cambiar a Cliente") sin necesidad de cerrar sesión, llamando a `POST /api/v1/me/switch-role`, refrescando el token y redirigiendo a `/`.
4. Mantener total retrocompatibilidad con cuentas de rol único y sesiones existentes en el navegador.

---

## Technical Context

**Language/Version**: TypeScript 5.x (modo estricto) / ECMAScript 2022  
**Primary Dependencies**:
- React 19.x (`react`, `react-dom`)
- Tailwind CSS 3.4 (`tailwindcss`)
- React Router DOM 7 (`react-router-dom`)
- Axios (`axios` versión 1.x) en `src/services/apiClient.ts`

**Build Tool / Bundler**: Vite (`vite`)  
**Package Manager**: npm  
**Testing**: Vitest (`vitest`), React Testing Library (`@testing-library/react`), jsdom  
**Target Platform**: Navegadores Web Modernos  
**Project Type**: Single Page Application (SPA / React)  

**Performance & UX Goals**:
- Selección de rol inmediata e interactiva (< 50ms de respuesta local).
- Conmutación de rol fluida con feedback visual en el menú sin duplicar peticiones.
- Cero fugas de sesiones incompletas en almacenamiento persistente.

**Constraints**:
- Alcance estricto en frontend; el backend ya está implementado en la rama `feature/mejoras-autenticacion`.
- El tema visual global (verde/azul de la app) no cambia en esta entrega; permanece como tarea futura.
- Modal de rol estrictamente bloqueante: sin "×", sin Escape, sin cierre por clic fuera.

---

## Constitution Check

*GATE: Evaluado antes y después del diseño técnico.*

| Principio Constitucional | Estado | Justificación / Evidencia |
| :--- | :--- | :--- |
| **I. Component & Service Separation** | **PASÓ** | La llamada a `POST /api/v1/me/switch-role` reside exclusivamente en `authService.ts`. Los componentes (`RoleSelectorModal`, `Header`) delegan la lógica en `useAuth` y el contexto. |
| **II. Strict Type Safety & Backend DTO Parity** | **PASÓ** | Se definen tipos inmutables exactos en `src/types/auth.ts`: `SwitchRoleResponse`, `SwitchRoleRequest`, y la actualización de `LoginResponse` y `UserSession` con `roles?: string[]`. Cero `any`. |
| **III. Client-Side Form & State Validation** | **PASÓ** | Las transiciones de rol validan que el rol destino sea un `UserRole` válido antes de invocar el endpoint. |
| **IV. Environment-Driven Configuration** | **PASÓ** | Se utiliza el cliente HTTP centralizado con `baseURL` configurada vía variables de entorno. |
| **V. Developer Experience & Local Readiness** | **PASÓ** | La suite de tests unitarios se actualiza y mantiene operativa (`npm test`). No se agregan dependencias externas nuevas. |
| **VI. Visual Fidelity & UI Reference Compliance** | **PASÓ** | El modal de selección utiliza las directrices de diseño oficiales: radio `20px`, overlay semitransparente, sombra de elevación y colores corporativos verde `#178052` para Cliente y azul `#035C97` para Profesional. |

---

## Phase 0: Research & Key Technical Decisions

Las decisiones de arquitectura e integración se investigaron y consolidaron en [`research.md`](research.md):

1. **Ubicación del estado pendiente de rol**:
   - `AuthContext` gestionará el estado transitorio `pendingRoleSelection: PendingRoleSelection | null`.
   - Permite que el selector se muestre de forma segura sin fijar `user` ni `isAuthenticated: true` hasta que el usuario decida su rol activo.

2. **Momento de persistencia de sesión**:
   - La sesión solo se construye y persiste en `localStorage` tras la selección explícita del rol en cuentas duales. Si la cuenta es de rol único, se persiste de forma directa como en el flujo actual.

3. **Comportamiento de `switchRole`**:
   - Despacha `POST /api/v1/me/switch-role`, actualiza el token en `apiClient` y el objeto de sesión persistido, y redirige a `/` con `{ replace: true }` para prevenir estados desfasados en páginas contextuales.

4. **Tolerancia a sesiones legadas**:
   - Sesiones preexistentes que carecen de `roles` son tratadas como sesiones de un solo rol. No se invalidan ni se muestran opciones de cambio de rol en el Header.

5. **Impacto en tests**:
   - Se actualizan los mocks de `LoginResponse` y las pruebas de `authService.test.ts`, `AuthContext.test.tsx` y `Header.test.tsx`.

---

## Phase 1: Design & Architecture Artifacts

- **Modelos de datos**: Documentados en [`data-model.md`](data-model.md) con las estructuras TypeScript detalladas y la máquina de estados.
- **Contratos de Interfaces**: Documentados en [`contracts/interfaces.md`](contracts/interfaces.md) detallando el endpoint HTTP, `AuthServiceContract`, `AuthContextType` y el modal `RoleSelectorModal`.
- **Guía de Verificación**: Documentada en [`quickstart.md`](quickstart.md) con escenarios automatizados y manuales de validación.

---

## Implementation Outline (Fases de Implementación)

### 1. Tipos y DTOs (`src/types/auth.ts`)
- Agregar `roles?: string[]` a `LoginResponse` y `UserSession`.
- Definir `SwitchRoleRequest` y `SwitchRoleResponse`.
- Definir `PendingRoleSelection`.
- Actualizar `AuthContextType` y `AuthServiceContract`.

### 2. Capa de Servicios (`src/services/authService.ts`)
- Modificar `toUserSession` para transferir `response.roles` hacia `session.roles`.
- Implementar `switchRole(role: UserRole): Promise<SwitchRoleResponse>` llamando a `POST /api/v1/me/switch-role`.
- Ajustar `isUserSession` para que acepte opcionalmente el arreglo `roles`.

### 3. Contexto de Autenticación (`src/context/AuthContext.tsx`)
- Añadir estado `pendingRoleSelection`.
- Interceptar `login` y `loginWithGoogle`: si `response.roles` tiene longitud 2, asignar a `pendingRoleSelection` en lugar de llamar a `persist`.
- Implementar `selectRole(role: UserRole)` para finalizar el inicio de sesión y persistir.
- Implementar `switchRole(role: UserRole)` para llamar al servicio, actualizar sesión en memoria y storage, y navegar a `/`.

### 4. Componente Modal de Selección de Rol (`src/components/auth/RoleSelectorModal.tsx`)
- Crear el componente modal bloqueante.
- Estilos con fondo atenuado, sin botón "×", deshabilitando cierre con `Escape` y clic fuera.
- Botones de acción: "Continuar como Cliente" (verde) y "Continuar como Profesional" (azul).
- Integrar el modal en el árbol de autenticación (`LoginPage.tsx` o montado condicionalmente en `AuthProvider`).

### 5. Navegación y Menú de Usuario (`src/components/layout/Header.tsx`)
- En el dropdown de usuario, verificar si `user.roles && user.roles.length === 2`.
- Si el rol activo es `CLIENT`, agregar la opción "Cambiar a Profesional".
- Si el rol activo es `PROFESSIONAL`, agregar la opción "Cambiar a Cliente".
- Conectar la acción al método `switchRole` del contexto, con manejo de carga y cierre del menú.

### 6. Suite de Pruebas Unitarias
- Actualizar y ampliar `src/services/authService.test.ts`.
- Actualizar y ampliar `src/context/AuthContext.test.tsx`.
- Actualizar y ampliar `src/components/layout/Header.test.tsx`.
- Crear prueba unitaria para `RoleSelectorModal.test.tsx`.

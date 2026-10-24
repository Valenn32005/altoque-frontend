# Data Model: Soporte Dual Role en Frontend AlToque

**Feature**: `specs/04-dual-role-frontend` | **Date**: 2026-10-23

## Entidades y Tipos TypeScript (`src/types/auth.ts`)

### 1. `UserRole`
Roles admitidos en el sistema:
```typescript
export type UserRole = 'CLIENT' | 'PROFESSIONAL';
```

---

### 2. `LoginResponse` (Modificado)
Representa la respuesta provista por el backend en `POST /api/v1/login` y `POST /api/v1/login/google`:
```typescript
export interface LoginResponse {
  id: number;
  fullName: string;
  email: string;
  /** Rol por defecto devuelto por el backend (retrocompatibilidad). */
  role?: UserRole;
  /** Lista de roles activos asociados a la cuenta. Si es dual: ["CLIENT", "PROFESSIONAL"]. */
  roles?: string[];
  /** UUID público del perfil profesional. null para clientes. */
  professionalId?: string | null;
  /** Opcional / nullable. */
  profilePhotoUrl?: string | null;
  /** Indica si el usuario ya completó el onboarding inicial. */
  profileCompleted?: boolean;
  /** Token JWT portador de la sesión activa. */
  token: string;
}
```

---

### 3. `SwitchRoleRequest` y `SwitchRoleResponse` (Nuevos DTOs)
Contratos para la conmutación de rol en `POST /api/v1/me/switch-role`:
```typescript
export interface SwitchRoleRequest {
  role: UserRole;
}

export interface SwitchRoleResponse {
  token: string;
  role: string;
  roles: string[];
  message: string;
}
```

---

### 4. `UserSession` (Modificado)
Entidad de sesión persistida en el navegador (`localStorage`):
```typescript
export interface UserSession {
  id: number;
  fullName: string;
  email: string;
  profilePhotoUrl: string | null;
  token: string;
  /** Rol activo actualmente con el que opera el usuario. */
  role?: UserRole;
  /** Colección de todos los roles activos que la cuenta posee. */
  roles?: string[];
  /** UUID público del perfil profesional. null para clientes. */
  professionalId?: string | null;
  /** Indica si el usuario ya completó el onboarding inicial. */
  profileCompleted?: boolean;
  /** Timestamp en milisegundos en el que se inició la sesión local. */
  authenticatedAt: number;
}
```

---

### 5. `PendingRoleSelection` (Nuevo Tipo de Estado en `AuthContext`)
Representa el estado intermedio cuando el backend devuelve una cuenta dual y se aguarda la selección del usuario antes de persistir la sesión:
```typescript
export interface PendingRoleSelection {
  loginResponse: LoginResponse;
  availableRoles: UserRole[];
}
```

---

## Máquina de Estados de la Autenticación

```
[ Estado Inicial: No Autenticado ]
       |
       | login(credentials) / loginWithGoogle(idToken)
       v
[ Backend devuelve LoginResponse ]
       |
       +---> Si roles.length <= 1:
       |        |
       |        v
       |     toUserSession(response) -> saveSession() -> [ Estado: Autenticado ]
       |
       +---> Si roles.length === 2:
                |
                v
             pendingRoleSelection = { loginResponse, availableRoles }
             [ Estado Intermedio: Login Pendiente de Selección ]
             (user = null, isAuthenticated = false, Modal RoleSelector visible)
                |
                | selectRole(chosenRole)
                v
             session = { ...toUserSession, role: chosenRole, roles }
             saveSession() -> pendingRoleSelection = null
                |
                v
             [ Estado: Autenticado ]
```

### Transición de Cambio de Rol en Sesión Activa
```
[ Estado: Autenticado con Rol A ]
       |
       | switchRole(Rol B) -> POST /api/v1/me/switch-role
       v
[ Respuesta exitosa: nuevo token y nuevo rol ]
       |
       v
Actualizar token en apiClient + Actualizar sesión local (role = B, token = nuevoToken)
       |
       v
navigate('/', { replace: true })
       |
       v
[ Estado: Autenticado con Rol B en la Portada ]
```

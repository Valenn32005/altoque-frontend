# Contratos de Interfaz: Dual Role en Frontend

**Feature**: `specs/04-dual-role-frontend` | **Date**: 2026-10-23

## 1. Contrato API Backend: Conmutación de Rol

### Endpoint: `POST /api/v1/me/switch-role`

- **Headers**:
  - `Content-Type`: `application/json`
  - `Authorization`: `Bearer <jwt-token-actual>`
- **Request Body**:
  ```json
  {
    "role": "CLIENT" // o "PROFESSIONAL"
  }
  ```
- **Respuestas**:
  - **HTTP 200 OK**:
    ```json
    {
      "token": "eyJhbGciOiJIUzI1NiIsInR5c...",
      "role": "CLIENT",
      "roles": ["CLIENT", "PROFESSIONAL"],
      "message": "Rol cambiado exitosamente"
    }
    ```
  - **HTTP 400 Bad Request**: Rol inválido (distinto de "CLIENT" o "PROFESSIONAL").
  - **HTTP 401 Unauthorized**: Token ausente, vencido o inválido.
  - **HTTP 403 Forbidden**: El usuario no tiene asignado el rol solicitado en el backend.

---

## 2. Contrato del Servicio Frontend: `AuthServiceContract`

Método a incorporar en `src/services/authService.ts`:

```typescript
export interface AuthServiceContract {
  // ... métodos existentes ...
  switchRole(role: UserRole): Promise<SwitchRoleResponse>;
}
```

Implementación esperada en `authService`:
```typescript
async switchRole(role: UserRole): Promise<SwitchRoleResponse> {
  try {
    const response = await apiClient.post<SwitchRoleResponse>('/api/v1/me/switch-role', {
      role,
    });
    return response.data;
  } catch (error) {
    throw toAuthServiceError(error);
  }
}
```

---

## 3. Contrato del Contexto Frontend: `AuthContextType`

Ampliación de `src/context/AuthContext.tsx`:

```typescript
export interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isAuthenticating: boolean;
  
  // Nuevo estado para la selección obligatoria de rol
  pendingRoleSelection: PendingRoleSelection | null;
  
  login: (credentials: LoginRequest) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  establishSession: (input: EstablishSessionInput) => void;
  updateSessionUser: (
    updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl' | 'profileCompleted'>>,
  ) => void;
  
  // Nuevos métodos para dual role
  selectRole: (role: UserRole) => void;
  switchRole: (role: UserRole) => Promise<void>;
  
  logout: () => void;
}
```

---

## 4. Contrato del Componente Modal: `RoleSelectorModal`

Ubicación: `src/components/auth/RoleSelectorModal.tsx`

### Props:
```typescript
export interface RoleSelectorModalProps {
  isOpen: boolean;
  availableRoles: UserRole[];
  onSelectRole: (role: UserRole) => void;
  isSubmitting?: boolean;
}
```

### Comportamiento y Accesibilidad (A11y):
- Renderiza un overlay modal bloqueante con `role="dialog"`, `aria-modal="true"`, `aria-labelledby="role-selector-title"`.
- **Sin controles de descarte**: No renderiza botón "X".
- El clic en el backdrop/overlay **no** cierra el modal (`event.stopPropagation()`).
- La pulsación de `Escape` es capturada y neutralizada (`event.preventDefault()`).
- Contiene dos botones con los tokens de color del proyecto:
  1. "Continuar como Cliente" (`bg-[#178052]` o clase de Tailwind correspondiente a verde de marca).
  2. "Continuar como Profesional" (`bg-[#035C97]` o clase de Tailwind correspondiente a azul de marca).

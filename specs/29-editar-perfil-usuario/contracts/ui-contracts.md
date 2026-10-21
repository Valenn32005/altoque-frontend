# UI & Service Contracts: Edición del Perfil de Usuario (US 29)

Este documento formaliza las interfaces TypeScript entre servicios, hooks, componentes visuales y páginas.

**Plan**: [plan.md](../plan.md) | **Data Model**: [data-model.md](../data-model.md) | **Spec**: [spec.md](../spec.md)

---

## 1. Extensiones de Tipos

### 1.1 `src/types/auth.ts` (Modificación)

```ts
export type UserRole = 'CLIENT' | 'PROFESSIONAL';

export interface UserSession {
  id: number;
  fullName: string;
  email: string;
  role?: UserRole; // Opcional (el backend en dev aún no lo devuelve en LoginResponse)
  profilePhotoUrl: string | null;
  token: string;
  authenticatedAt: number;
}

export interface LoginResponse {
  id: number;
  fullName: string;
  email: string;
  role?: UserRole; // Opcional
  profilePhotoUrl?: string | null;
  token: string;
}
```

### 1.2 `src/types/clientProfile.ts` (Modificación)

```ts
/**
 * DTO para la respuesta del perfil completo de un Cliente.
 * Reutilizado tanto para la vista pública de US 32 como para el perfil propio de US 29.
 */
export interface ClientProfile {
  clientId: number;
  fullName: string;
  avatarUrl: string | null;
  phone?: string | null; // Incorporado como opcional/nullable para perfil propio
  approximateZone: string | null;
  memberSince: string; // ISO 8601
  averageRating: number;
  totalReviewsCount: number;
  totalRequestsCount: number;
  completedHiringsCount: number;
  reviews: ClientReview[];
}

export interface UpdateClientProfileRequest {
  full_name?: string | null;
  phone?: string | null;
  profile_photo_url?: string | null;
  location_zone?: string | null;
}
```

### 1.3 `src/types/professional.ts` (Ampliación)

```ts
export interface ProfessionalProfileOwnResponse {
  id: string;
  fullName: string;
  profileImageUrl: string | null;
  phone?: string | null; // Ausente o null
  active: boolean;
  trades: readonly Trade[];
  specialties: readonly Specialty[];
  credentials: readonly Credential[];
  ratingSummary: RatingSummary;
  recentReviews: readonly Review[];
  portfolio: readonly PortfolioItem[];
}

export interface UpdateProfessionalProfileRequest {
  full_name?: string | null;
  phone?: string | null;
  profile_image_url?: string | null;
  active?: boolean | null;
  specialty_ids?: readonly string[] | null;
}

export interface CreateCredentialRequest {
  type: CredentialType;
  title: string;
  issuer?: string | null;
  licenseNumber?: string | null; // camelCase según backend real
}

export interface CredentialResponseDTO {
  id: string;
  type: CredentialType;
  title: string;
  issuer: string | null;
  licenseNumber: string | null;
  status: string; // PENDING
  documentUrl: string | null;
}
```

---

## 2. Contratos de Servicios

### 2.1 `src/services/clientProfile.ts`

```ts
export interface IClientProfileService {
  // Existente (US 32)
  isValidClientId(id: string): boolean;
  getClientProfile(clientId: string, token?: string): Promise<ClientProfile>;

  // Nuevo (US 29)
  getMyClientProfile(): Promise<ClientProfile>;
  updateMyClientProfile(payload: UpdateClientProfileRequest): Promise<ClientProfile>;
}
```

### 2.2 `src/services/professionalService.ts`

```ts
export interface IProfessionalService {
  // Existente (US 31)
  getProfessionalProfile(id: string): Promise<ProfessionalProfile>;

  // Nuevos (US 29)
  getMyProfessionalProfile(): Promise<ProfessionalProfileOwnResponse>;
  updateMyProfessionalProfile(payload: UpdateProfessionalProfileRequest): Promise<ProfessionalProfileOwnResponse>;
  createCredential(payload: CreateCredentialRequest): Promise<CredentialResponseDTO>;
  uploadCredentialDocument(credentialId: string, file: File): Promise<CredentialResponseDTO>;
  getCredentialDocument(publicId: string, credentialId: string): Promise<Blob>;
}
```

---

## 3. Contratos de Contexto y Hooks

### 3.1 `src/context/AuthContext.tsx`

```ts
export interface EstablishSessionInput {
  id: number;
  fullName: string;
  email: string;
  role: UserRole; // Incorporado
  profilePhotoUrl?: string | null;
  token: string;
}

export interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isAuthenticating: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  establishSession: (input: EstablishSessionInput) => void;
  updateSessionUser: (updates: Partial<Pick<UserSession, 'fullName' | 'profilePhotoUrl'>>) => void; // Incorporado
  logout: () => void;
}
```

### 3.2 Hooks de Perfil

```ts
export interface UseMyClientProfileResult {
  readonly profile: ClientProfile | null;
  readonly isFetching: boolean;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly successMessage: string | null;
  readonly updateProfile: (data: UpdateClientProfileRequest) => Promise<boolean>;
  readonly refetch: () => Promise<void>;
  readonly clearMessages: () => void;
}

export interface UseMyProfessionalProfileResult {
  readonly profile: ProfessionalProfileOwnResponse | null;
  readonly isFetching: boolean;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly successMessage: string | null;
  readonly updateProfile: (data: UpdateProfessionalProfileRequest) => Promise<boolean>;
  readonly addCredential: (data: CreateCredentialRequest) => Promise<CredentialResponseDTO | null>;
  readonly uploadDocument: (credentialId: string, file: File) => Promise<boolean>;
  readonly removeSpecialty: (specialtyId: string) => Promise<boolean>;
  readonly refetch: () => Promise<void>;
  readonly clearMessages: () => void;
}

export interface UseCredentialDocumentResult {
  readonly isLoading: boolean;
  readonly blobUrl: string | null;
  readonly errorMessage: string | null;
  readonly fetchDocument: (publicId: string, credentialId: string) => Promise<void>;
  readonly closeDocument: () => void;
}
```

---

## 4. Contratos de Enrutamiento y Guardias (FR-023, FR-024)

### 4.1 Componente `ProtectedRoute`

```ts
export interface ProtectedRouteProps {
  allowedRoles?: readonly UserRole[];
  children?: React.ReactNode;
}
```

- Si no está autenticado (`!isAuthenticated`): navega a `/login` con `replace: true`.
- Si está autenticado pero `user.role` es `undefined`: renderiza vista informativa: *"Para ver tu perfil necesitamos que vuelvas a iniciar sesión"* con un botón de acción que ejecuta `logout()` y navega a `/login`.
- Si está autenticado pero `user.role` no está incluido en `allowedRoles`: renderiza vista de error: *"No tenés permiso para ver esta página"*.
- Si cumple las condiciones: renderiza `children` o `<Outlet />`.

### 4.2 Rutas Registradas en `src/App.tsx`

| Ruta | Componente | Guard / Roles Permitidos |
| :--- | :--- | :--- |
| `/mi-perfil` | `MyProfilePage` | Autenticado (`CLIENT` o `PROFESSIONAL`). Despacha a la vista correspondiente. Si no tiene rol, pide re-login. |
| `/mi-perfil/editar` | `EditProfilePage` | Autenticado (`CLIENT` o `PROFESSIONAL`). Despacha al formulario correspondiente. Si no tiene rol, pide re-login. |
| `/mi-portfolio` | `MyPortfolioPage` | Ruta existente (US 33). Permanece sin cambios. |

---

## 5. Contratos de Componentes

### 5.1 Menú de Usuario en `Header` (FR-023)
- Renderiza botón con avatar y nombre.
- Al interactuar, despliega menú accesible con:
  - `"Mi perfil"` -> Navega a `/mi-perfil` (si `user.role` es `undefined`, la vista solicita re-login).
  - `"Editar perfil"` -> Navega a `/mi-perfil/editar` (si `user.role` es `undefined`, la vista solicita re-login).
  - `"Cerrar sesión"` -> Botón con llamada a `logout()`.

### 5.2 `DocumentViewerModal`
```ts
export interface DocumentViewerModalProps {
  isOpen: boolean;
  title: string;
  blobUrl: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  onClose: () => void;
}
```

### 5.3 Modificación en `CredentialsCard` (US 31 / FR-026)
```ts
export interface CredentialsCardProps {
  credentials: readonly Credential[];
  professionalPublicId?: string;
  onViewDocument?: (credentialId: string) => void;
}
```
Mantiene compatibilidad hacia atrás: si `onViewDocument` o `professionalPublicId` no se proveen, el botón "Ver documento" no se renderiza y no altera los tests preexistentes.

### 5.4 Modificación en `ProfessionalProfilePage` (`src/pages/ProfessionalProfilePage.tsx`)
- Aloja `DocumentViewerModal` conectado a `useCredentialDocument`.
- Obtiene la sesión activa mediante `useAuth()`.
- Pasa `professionalPublicId={profile.id}` y `onViewDocument={openDocumentModal}` a `CredentialsCard` **únicamente cuando el usuario autenticado posee `role === 'CLIENT'`**.
- Si no hay usuario autenticado o el rol es profesional (`role === 'PROFESSIONAL'`), omite estas props para ocultar la acción "Ver documento".

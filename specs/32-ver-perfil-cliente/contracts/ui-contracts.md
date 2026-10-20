# UI & Service Contracts: Ver Perfil del Cliente (US 32)

Este documento define los contratos de TypeScript para la capa de servicios, hooks y componentes de interfaz gráfica, asegurando el cumplimiento de la Constitución del Frontend de AlToque.

---

## 1. Service Layer Contract (`src/services/clientProfile.ts`)

```typescript
import type { ApiErrorResponse, ClientProfile } from '../types/clientProfile';

export class ClientProfileApiError extends Error {
  /** Código HTTP cuando el error proviene de una respuesta del servidor. */
  readonly statusCode?: number;
  /** Cuerpo de error homogéneo del backend si está disponible. */
  readonly apiError?: ApiErrorResponse;
  /** `true` cuando la falla es de conectividad (sin respuesta del servidor). */
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    statusCode?: number,
    apiError?: ApiErrorResponse,
    isNetworkError?: boolean,
  );
}

export interface ClientProfileServiceContract {
  /**
   * Valida que el parámetro de ruta sea un entero positivo seguro (Long del backend).
   */
  isValidClientId(id: string): boolean;

  /**
   * Obtiene el perfil completo de un Cliente (GET /api/v1/clients/{clientId}/profile)
   * con encabezado `Authorization: Bearer <jwt>` cuando se disponibiliza un token.
   * Lanza `ClientProfileApiError` con el código HTTP correspondiente (400/401/403/404)
   * o `isNetworkError = true` ante fallas de conectividad.
   */
  getClientProfile(clientId: string, token?: string): Promise<ClientProfile>;
}
```

Implementación esperada en `src/services/clientProfile.ts`:
- Consumo de `apiClient.get<ClientProfile>(`/api/v1/clients/${clientId}/profile`, { headers })`.
- Desempaquetado seguro de `response.data`.
- Traducción de errores de Axios (`err.response` / sin respuesta) a `ClientProfileApiError`.

---

## 2. Hook Contract (`src/hooks/useClientProfile.ts`)

```typescript
import type { ClientProfile, ClientProfileUIState } from '../types/clientProfile';

export const ERROR_MESSAGES: Record<ClientProfileErrorType, string>;

export interface UseClientProfileReturn extends ClientProfileUIState {
  /** Reintenta la consulta sin requiere recargar la pestaña. */
  retry: () => void;
}

export type UseClientProfile = (
  clientId: string | undefined,
  authToken?: string,
) => UseClientProfileReturn;
```

Comportamiento:
- **ID ausente o inválido** (no numérico / no entero positivo): emite inmediatamente `errorType: 'INVALID_ID'` con `statusCode: 400`, sin emitir la petición de red.
- **Éxito**: `data` poblado, `statusCode: 200`.
- **Errores 400 / 401 / 403 / 404 / red / desconocido**: `errorMessage` contextual derivada de `ERROR_MESSAGES` (o del `message` homogéneo del backend) y `statusCode` cuando aplica.

---

## 3. UI Component Props Contracts (`src/components/profile/*`)

### 3.1 `ClientProfileHeaderProps`
```typescript
export interface ClientProfileHeaderProps {
  fullName: string;
  avatarUrl: string | null;
  approximateZone: string | null;
  memberSince?: string;
}
```
- Muestra las iniciales (`getInitials`) como fallback cuando `avatarUrl` es `null` o la imagen falla al cargar.
- `memberSince` se formatea con `Intl.DateTimeFormat('es-AR')` ("Miembro desde …").

### 3.2 `ClientRatingSummaryProps`
```typescript
export interface ClientRatingSummaryProps {
  averageRating: number;
  totalReviewsCount: number;
}
```
- Render de estrellas (`roundedRating`), promedio decimal con coma (`toFixed(1)` → `4,5`) y conteo de reseñas.
- Estado vacío: promedio en 0 con mensaje explicativo cuando `totalReviewsCount === 0`.

### 3.3 `ClientActivityMetricsProps`
```typescript
export interface ClientActivityMetricsProps {
  totalRequestsCount: number;
  completedHiringsCount: number;
}
```

### 3.4 `ClientReviewsListProps`
```typescript
export interface ClientReviewsListProps {
  reviews: ClientReview[];
}
```
- Incluye la leyenda explícita de visibilidad solo para profesionales.
- Fecha de cada reseña formateada en español (`formatReviewDate`).
- Estado vacío con mensaje amigable ("Este cliente todavía no tiene calificaciones.").

### 3.5 `ClientProfileErrorStateProps`
```typescript
export interface ClientProfileErrorStateProps {
  errorType: ClientProfileErrorType | null;
  errorMessage?: string | null;
  statusCode?: number | null;
  onRetry?: () => void;
  onBack?: () => void;
}
```
- Muestra título, badge (código HTTP), descripción y remediación diferenciados por `errorType`; habilita "Reintentar" solo cuando corresponde (`canRetry` según tipo de error).

### 3.6 `ClientProfileLoadingSkeleton`
- Sin props. Renderiza esqueleto accesible (`role="status"`, `aria-live="polite"`).

### 3.7 `ClientProfileCardProps`
```typescript
export interface ClientProfileCardProps {
  profile: ClientProfile;
  onBack?: () => void;
}
```
- Ensambla header + rating + métricas + reseñas.

---

## 4. Page & Routing Contract (`src/pages/ClientProfilePage.tsx`)

```typescript
export interface ClientProfilePageProps {
  /** Identificador opcional para testing directo sin depender de useParams. */
  clientId?: string;
}
```

Rutas registradas en `src/App.tsx`:
- `/clients/:clientId` → `ClientProfilePage`
- `/clientes/:clientId` → `ClientProfilePage`
- Accesos de integración pendientes desde Solicitud y Chat, documentados en `docs/` y `README.md`.

Estados de render: `ClientProfileLoadingSkeleton` (cargando) → `ClientProfileCard` (éxito) → `ClientProfileErrorState` (error) con `navigate(-1)` para volver.

---

## 5. Environment Contract

Todas las peticiones salen por `apiClient` con `VITE_API_BASE_URL` (Principio Constitucional IV):

```bash
VITE_API_BASE_URL=http://localhost:8080
```

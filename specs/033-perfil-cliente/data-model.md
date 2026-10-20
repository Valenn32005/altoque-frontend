# Data Model & Interfaces: US 32 - Ver Perfil del Cliente

## 1. Backend DTO Interfaces (`src/types/clientProfile.ts`)

```typescript
/**
 * DTO para representar una calificación y comentario individual otorgado por un Profesional.
 */
export interface ClientReview {
  reviewId: number;
  rating: number; // Entero de 1 a 5
  comment: string;
  createdAt: string; // ISO-8601 UTC string
  professionalName: string;
}

/**
 * DTO para la respuesta del perfil completo de un Cliente consumido desde GET /api/v1/clients/{clientId}/profile
 */
export interface ClientProfile {
  clientId: number;
  fullName: string;
  avatarUrl: string | null;
  approximateZone: string | null;
  memberSince: string; // ISO-8601 UTC string
  averageRating: number;
  totalReviewsCount: number;
  totalRequestsCount: number;
  completedHiringsCount: number;
  reviews: ClientReview[];
}

/**
 * DTO para representar respuestas de error homogéneas de la API REST de AlToque
 */
export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}
```

## 2. UI Reactive State Model (`ClientProfileUIState`)

```typescript
export type ClientProfileErrorType =
  | 'INVALID_ID'     // 400
  | 'UNAUTHORIZED'   // 401
  | 'FORBIDDEN'      // 403
  | 'NOT_FOUND'      // 404
  | 'NETWORK_ERROR'  // Conectividad / Offline
  | 'UNKNOWN';       // 500 u otros

export interface ClientProfileUIState {
  isLoading: boolean;
  data: ClientProfile | null;
  errorType: ClientProfileErrorType | null;
  errorMessage: string | null;
  statusCode: number | null;
}
```

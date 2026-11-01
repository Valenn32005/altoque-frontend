# Data Model: Guardado de profesionales en Favoritos (Frontend)

**Feature**: Guardado de profesionales en Favoritos (Frontend) (US-20)
**Date**: 2026-10-30

## 1. DTOs y Tipos de Datos (`src/types/favorites.ts`)

### `FavoriteStatusResponse`
Estructura de respuesta para la verificación de pertenencia a favoritos:
```typescript
export interface FavoriteStatusResponse {
  isFavorite: boolean;
}
```

### `FavoriteProfessionalItem`
Estructura de un profesional dentro del listado de favoritos del cliente:
```typescript
import type { Trade } from './professional';

export interface FavoriteProfessionalItem {
  id: string; // professionalId (UUID o string)
  fullName: string;
  profileImageUrl: string | null;
  trades: Trade[];
  ratingSummary?: {
    averageRating: number;
    totalReviews: number;
    hasReviews: boolean;
  };
  zoneCoverage?: string | null;
  favoritedAt?: string; // ISO 8601 timestamp
}
```

### `PaginatedFavoritesResponse`
Estructura paginada según las convenciones de Spring Boot / AlToque backend:
```typescript
export interface PaginatedFavoritesResponse {
  content: FavoriteProfessionalItem[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
  first: boolean;
  empty: boolean;
}
```

## 2. Modelos de Estado del Cliente en UI

### `FavoriteState` (Para el hook `useFavorite`)
```typescript
export interface FavoriteState {
  isFavorite: boolean;
  isLoading: boolean;     // Carga inicial del estado
  isToggling: boolean;    // En proceso de toggle (deshabilita botón)
  error: string | null;   // Mensaje de error para feedback
}
```

### `FavoritesListState` (Para la página `MyFavoritesPage`)
```typescript
export interface FavoritesListState {
  items: FavoriteProfessionalItem[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  isLoading: boolean;
  error: string | null;
}
```

## 3. Transiciones de Estado y Ciclo Optimista

### Transición de Toggle en `FavoriteButton`
```
[IDLE (isFavorite: false)]
       |
  (Click Usuario) -> [OPTIMISTIC: isFavorite: true, isToggling: true]
       |
       +---> [PUT Exitoso (204)] -> [RESOLVED: isFavorite: true, isToggling: false]
       |
       +---> [Error de Red / 4xx / 5xx] -> [ROLLBACK: isFavorite: false, isToggling: false, error: "No se pudo agregar a favoritos"]
```

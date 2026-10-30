# API & Service Contracts: Favoritos

**Feature**: Guardado de profesionales en Favoritos (Frontend) (US-20)
**Date**: 2026-10-30

## 1. Endpoints Backend Consumidos (`favoritesService.ts`)

Todas las rutas utilizan como prefijo `import.meta.env.VITE_API_BASE_URL`.

### 1.1. Obtener estado de favorito de un profesional
- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/favorites/{professionalId}`
- **Headers**:
  - `Authorization: Bearer <jwt_token>`
- **Respuesta (200 OK)**:
  ```json
  {
    "isFavorite": true
  }
  ```
- **Errores esperados**:
  - `401 Unauthorized`: Token faltante o expirado.
  - `403 Forbidden`: Usuario sin rol `CLIENT`.
  - `404 Not Found`: Profesional inexistente.

---

### 1.2. Agregar profesional a favoritos
- **Método**: `PUT`
- **Ruta**: `/api/v1/clients/me/favorites/{professionalId}`
- **Headers**:
  - `Authorization: Bearer <jwt_token>`
- **Respuesta (204 No Content)**: Cuerpo vacío.
- **Errores esperados**:
  - `401 Unauthorized`: No autenticado.
  - `403 Forbidden`: No es cliente.
  - `404 Not Found`: Profesional no encontrado.
  - `409 Conflict`: Ya se encuentra en favoritos (se trata idempotentemente como éxito en cliente).

---

### 1.3. Quitar profesional de favoritos
- **Método**: `DELETE`
- **Ruta**: `/api/v1/clients/me/favorites/{professionalId}`
- **Headers**:
  - `Authorization: Bearer <jwt_token>`
- **Respuesta (204 No Content)**: Cuerpo vacío.
- **Errores esperados**:
  - `401 Unauthorized`: No autenticado.
  - `403 Forbidden`: No es cliente.
  - `404 Not Found`: No estaba en favoritos o profesional inexistente (tratado idempotentemente en cliente).

---

### 1.4. Listar favoritos del cliente paginados
- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/favorites?page=0&size=20`
- **Headers**:
  - `Authorization: Bearer <jwt_token>`
- **Respuesta (200 OK)**:
  ```json
  {
    "content": [
      {
        "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        "fullName": "Juan Carlos Pérez",
        "profileImageUrl": "/media/profiles/juan.jpg",
        "trades": [
          { "id": 1, "name": "Plomería" },
          { "id": 2, "name": "Gasista" }
        ],
        "ratingSummary": {
          "averageRating": 4.8,
          "totalReviews": 15,
          "hasReviews": true
        },
        "zoneCoverage": "Palermo, Belgrano, Colegiales",
        "favoritedAt": "2026-10-30T14:22:00Z"
      }
    ],
    "pageable": {
      "pageNumber": 0,
      "pageSize": 20
    },
    "totalElements": 1,
    "totalPages": 1,
    "last": true,
    "first": true,
    "empty": false
  }
  ```

---

## 2. Contratos de Componentes UI

### 2.1. `FavoriteButton`
```typescript
export interface FavoriteButtonProps {
  professionalId: string;
  professionalName?: string;
  variant?: 'icon' | 'badge' | 'full';
  className?: string;
  onToggleSuccess?: (isFavorite: boolean) => void;
  onToggleError?: (error: string) => void;
}
```

### 2.2. `FavoriteCard` (Elemento en la lista de favoritos)
```typescript
export interface FavoriteCardProps {
  professional: FavoriteProfessionalItem;
  onRemove: (professionalId: string) => Promise<void>;
  isRemoving?: boolean;
}
```

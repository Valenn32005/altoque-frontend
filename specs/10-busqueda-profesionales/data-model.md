# Data Model & State Specifications: Búsqueda de Profesionales (US 10)

## Entities & Interfaces (`src/types/search.ts`)

```typescript
/**
 * Item resumido de profesional devuelto en la búsqueda
 * Coincide con ProfessionalSummaryItem del contrato backend.
 */
export interface ProfessionalSummaryItem {
  readonly id: string; // UUID
  readonly fullName: string;
  readonly profileImageUrl: string | null;
  readonly trades: readonly {
    readonly code: string;
    readonly name: string;
  }[];
  readonly specialties: readonly string[];
  readonly averageRating: number;
  readonly reviewsCount: number;
  readonly visitCost: number | null;
  readonly hasDocument: boolean;
  readonly isVerified: boolean;
}

/**
 * Envoltorio de respuesta paginada del backend
 */
export interface ProfessionalSearchResponse {
  readonly content: readonly ProfessionalSummaryItem[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly isLast: boolean;
  readonly hasNext: boolean;
}

/**
 * Criterios de ordenamiento permitidos por el contrato
 */
export type SearchSortBy = 'rating' | 'visitCost';
export type SearchSortOrder = 'asc' | 'desc';

/**
 * Parámetros de consulta enviados a la API
 */
export interface ProfessionalSearchParams {
  tradeCode: string; // Obligatorio
  minVisitCost?: number;
  maxVisitCost?: number;
  hasDocument?: boolean;
  isVerified?: boolean;
  sortBy?: SearchSortBy;
  sortOrder?: SearchSortOrder;
  page?: number;
  size?: number;
}

/**
 * Estado en borrador del formulario de filtros en UI
 */
export interface SearchFiltersDraft {
  tradeCode: string;
  minVisitCost: string; // En input se manipula como string
  maxVisitCost: string;
  hasDocument: boolean;
  isVerified: boolean;
  sortBy: SearchSortBy;
  sortOrder: SearchSortOrder;
}

/**
 * Errores de validación cliente para los filtros
 */
export interface SearchFilterErrors {
  minVisitCost?: string;
  maxVisitCost?: string;
  general?: string;
}
```

## Validation Rules (Client-Side)

1. **Trade Code Obligatorio**:
   - `tradeCode` no puede ser vacío para disparar una petición. Si está vacío, la UI permanece en estado *"Seleccioná un oficio para comenzar la búsqueda"*.
2. **Costo de Visita No Negativo**:
   - `minVisitCost >= 0` y `maxVisitCost >= 0`. Si el usuario ingresa un valor negativo, se marca error en el campo.
3. **Consistencia de Rango**:
   - Si se ingresan tanto `minVisitCost` como `maxVisitCost`, `minVisitCost <= maxVisitCost`. Si no se cumple, se muestra: *"El costo mínimo no puede ser superior al costo máximo"*.
4. **Paginación & Append State**:
   - Al cambiar cualquier filtro confirmado o el `tradeCode`, `page` se reinicia a `0` y la lista de resultados se limpia y sobreescribe.
   - Al pulsar *"Ver más"*, `page` se incrementa en 1 y los nuevos elementos se añaden a la lista existente sin recargar los anteriores.

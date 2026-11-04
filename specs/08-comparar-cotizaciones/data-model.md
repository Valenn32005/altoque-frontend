# Data Model: US 08 — Comparar Cotizaciones Recibidas por Solicitud (Frontend)

Este modelo de datos define los tipos TypeScript inmutables, DTOs de red y estados de interfaz correspondientes a la consulta, comparación y visualización de cotizaciones recibidas por el Cliente.

---

## 1. DTOs de Red (Network Contracts)

### `QuotationSortBy`
```typescript
export type QuotationSortBy =
  | 'PRICE_ASC'
  | 'PRICE_DESC'
  | 'RATING_DESC'
  | 'TIME_ASC'
  | 'DATE_DESC';
```

### `QuotationSummary` (Extendido)
Representa una cotización recibida por el cliente, enriquecida con la reputación pública del profesional.
```typescript
export interface QuotationSummary {
  readonly id: number;
  readonly professionalId: string;
  readonly professionalName: string;
  readonly professionalImageUrl: string | null;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note: string | null;
  readonly distanceKm: number | null;
  readonly status: QuotationStatus;
  readonly createdAt: string;
  readonly conversationId?: number | null;
  /** US 08: calificación promedio del profesional (1.0 a 5.0) o null si es nuevo. */
  readonly averageRating?: number | null;
  /** US 08: cantidad total de valoraciones o trabajos completados. */
  readonly totalReviews?: number;
}
```

### `ServiceRequestQuotationsResponse` (Nuevo)
Contenedor unificado de respuesta provisto por el backend en US 08 (`GET /api/v1/clients/me/service-requests/{requestId}/quotations`).
```typescript
export interface ServiceRequestQuotationsResponse {
  readonly serviceRequest: ServiceRequestComparisonHeader;
  readonly quotations: readonly QuotationSummary[];
}
```

### `ServiceRequestComparisonHeader`
Datos resumidos de la solicitud de servicio para la cabecera contextual.
```typescript
export interface ServiceRequestComparisonHeader {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly status: string;
  readonly serviceLocation: string;
  readonly serviceAddressNormalized?: string | null;
  readonly tradeName?: string | null;
  readonly tradeCode?: string | null;
  readonly preferredDate?: string | null;
  readonly preferredTimeSlot?: string | null;
  readonly availability?: string | null;
  readonly createdAt: string;
}
```

---

## 2. Modelos de Vista y Detalle (View Models)

### `QuotationDetailViewModel`
Estructura consolidada para la vista en 2 columnas (**8.2**).
```typescript
export interface QuotationDetailViewModel {
  readonly quotation: QuotationSummary;
  readonly professional: {
    readonly id: string;
    readonly name: string;
    readonly avatarUrl: string | null;
    readonly rating: number | null;
    readonly totalJobs: number;
    readonly bio?: string;
    readonly coverageZones: readonly string[];
    readonly recentReviews: readonly {
      readonly id: string;
      readonly comment: string;
      readonly rating: number;
      readonly clientName?: string;
      readonly createdAt?: string;
    }[];
  };
}
```

---

## 3. Estados de Interfaz (UI State)

### `UseClientQuotationsState`
```typescript
export interface UseClientQuotationsState {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly quotations: readonly QuotationSummary[];
  readonly serviceRequest: ServiceRequestComparisonHeader | null;
  readonly error: QuotationUiError | null;
  readonly activeSort: QuotationSortBy;
  readonly activeStatusFilter: QuotationStatus | 'ALL';
  readonly selectedQuotationId: number | null;
}
```

---

## 4. Type Guards

```typescript
export function isQuotationSummary(data: unknown): data is QuotationSummary;
export function isQuotationSummaryList(data: unknown): data is readonly QuotationSummary[];
export function isServiceRequestQuotationsResponse(data: unknown): data is ServiceRequestQuotationsResponse;
```

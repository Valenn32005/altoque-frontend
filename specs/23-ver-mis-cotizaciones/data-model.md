# Data Model: US 23 — Ver Mis Cotizaciones (Frontend)

## 1. Entities & Data Transfer Objects (DTOs)

### ProfessionalQuotationSummary
Representa una cotización en el listado del profesional.
```typescript
export interface ProfessionalQuotationSummary {
  readonly id: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly status: QuotationStatus; // 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED'
  readonly createdAt: string; // ISO 8601
  readonly serviceRequest: {
    readonly id: number;
    readonly title: string;
    readonly status: string;
  };
  readonly client: {
    readonly id: number;
    readonly fullName: string;
  };
}
```

### PagedProfessionalQuotationSummary
Estructura de paginación para el listado de cotizaciones.
```typescript
export interface PagedProfessionalQuotationSummary {
  readonly content: readonly ProfessionalQuotationSummary[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly isLast: boolean;
  readonly hasNext: boolean;
}
```

### ProfessionalQuotationDetail
Detalle completo de una cotización perteneciente al profesional.
```typescript
export interface ProfessionalQuotationDetail {
  readonly id: number;
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly note: string | null;
  readonly distanceKm: number | null;
  readonly status: QuotationStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly serviceRequest: {
    readonly id: number;
    readonly title: string;
    readonly description: string;
    readonly status: string;
    readonly addressStreet?: string | null;
    readonly addressCity?: string | null;
    readonly createdAt: string;
  };
  readonly client: {
    readonly id: number;
    readonly firstName: string;
    readonly lastName: string;
    readonly phone?: string | null;
    readonly avatarUrl?: string | null;
  };
}
```

### ProfessionalQuotationFilter
Filtro de visualización en la interfaz.
```typescript
export type ProfessionalQuotationStatusFilter = 'ALL' | QuotationStatus;
```

## 2. State Management & Lifecycle

- `useProfessionalQuotations(initialFilter?: ProfessionalQuotationStatusFilter, initialPage?: number)`
  - State:
    - `quotations: readonly ProfessionalQuotationSummary[]`
    - `pagination: { page: number; totalPages: number; totalElements: number; hasNext: boolean; isLast: boolean } | null`
    - `filter: ProfessionalQuotationStatusFilter`
    - `isLoading: boolean`
    - `error: string | null`
  - Actions:
    - `setFilter(filter: ProfessionalQuotationStatusFilter): void`
    - `setPage(page: number): void`
    - `refetch(): Promise<void>`

- `useProfessionalQuotationDetail(quotationId: number | null)`
  - State:
    - `quotation: ProfessionalQuotationDetail | null`
    - `isLoading: boolean`
    - `error: string | null`
  - Actions:
    - `refetch(): Promise<void>`

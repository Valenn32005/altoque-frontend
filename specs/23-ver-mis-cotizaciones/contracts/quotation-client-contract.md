# Service Contracts: US 23 — Ver Mis Cotizaciones

## 1. REST API Client Methods (`src/services/quotationService.ts`)

```typescript
export interface IProfessionalQuotationService {
  /**
   * Obtiene la lista paginada de cotizaciones del profesional autenticado.
   * Endpoint: GET /api/v1/professionals/me/quotations
   * Query params:
   *   - status?: 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED'
   *   - page?: number (default 0)
   *   - size?: number (default 10)
   */
  listMyQuotations(params?: {
    status?: QuotationStatus;
    page?: number;
    size?: number;
  }): Promise<PagedProfessionalQuotationSummary>;

  /**
   * Obtiene el detalle completo de una cotización perteneciente al profesional autenticado.
   * Endpoint: GET /api/v1/professionals/me/quotations/{id}
   */
  getMyQuotationDetail(id: number): Promise<ProfessionalQuotationDetail>;
}
```

## 2. HTTP Responses & Status Handling

| Endpoint | HTTP Status | Response Payload | Mapeo de Error |
|---|---|---|---|
| `GET /api/v1/professionals/me/quotations` | 200 OK | `PagedProfessionalQuotationSummary` | Éxito |
| `GET /api/v1/professionals/me/quotations` | 400 Bad Request | `ErrorResponse` | `QuotationApiError('VALIDATION_ERROR')` |
| `GET /api/v1/professionals/me/quotations` | 401 Unauthorized | N/A | Interceptor Axios redirige o `QuotationApiError('UNAUTHORIZED')` |
| `GET /api/v1/professionals/me/quotations` | 403 Forbidden | N/A | `QuotationApiError('FORBIDDEN')` |
| `GET /api/v1/professionals/me/quotations/{id}` | 200 OK | `ProfessionalQuotationDetail` | Éxito |
| `GET /api/v1/professionals/me/quotations/{id}` | 404 Not Found | `ErrorResponse` | `QuotationApiError('NOT_FOUND')` |

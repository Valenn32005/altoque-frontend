# Contracts & Interfaces: Búsqueda de Profesionales (US 10)

## 1. Backend API Endpoint Contract

```http
GET /api/v1/professionals/search?tradeCode={code}&minVisitCost={min}&maxVisitCost={max}&hasDocument={bool}&isVerified={bool}&sortBy={field}&sortOrder={order}&page={page}&size={size}
Authorization: Bearer <JWT_TOKEN>
```

### Query Parameters
| Parámetro | Tipo | Requerido | Default | Restricciones / Valores |
| :--- | :--- | :--- | :--- | :--- |
| `tradeCode` | string | **Sí** | - | Código válido del oficio |
| `minVisitCost`| BigDecimal / number | No | - | Valor $\ge$ 0 |
| `maxVisitCost`| BigDecimal / number | No | - | Valor $\ge$ minVisitCost |
| `hasDocument` | boolean | No | - | `true` \| `false` |
| `isVerified`  | boolean | No | - | `true` \| `false` |
| `sortBy`      | string | No | `rating` | `'rating'` \| `'visitCost'` |
| `sortOrder`   | string | No | `desc` | `'asc'` \| `'desc'` |
| `page`        | integer | No | `0` | $\ge 0$ |
| `size`        | integer | No | `10` | Mín 1, Máx 50 |

### Response DTO (200 OK)
```json
{
  "content": [
    {
      "id": "e3a893cb-5f4b-4a52-b8d9-bf72d1743a91",
      "fullName": "Juan Pérez",
      "profileImageUrl": "https://example.com/avatar.jpg",
      "trades": [
        { "code": "PLOMERIA", "name": "Plomería" }
      ],
      "specialties": ["Instalación de cañerías", "Detección de fugas"],
      "averageRating": 4.9,
      "reviewsCount": 18,
      "visitCost": 15000.0,
      "hasDocument": true,
      "isVerified": true
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 25,
  "totalPages": 3,
  "isLast": false,
  "hasNext": true
}
```

### Error Responses
- **400 Bad Request**: Falta `tradeCode` o rango de costo inválido (`minVisitCost > maxVisitCost` o valores negativos).
- **401 Unauthorized**: Token de autenticación ausente, inválido o expirado.

---

## 2. Service Interface (`src/services/searchService.ts`)

```typescript
export interface SearchServiceContract {
  searchProfessionals(params: ProfessionalSearchParams): Promise<ProfessionalSearchResponse>;
}
```

---

## 3. UI Component Contracts

### `SearchFiltersPanel`
```typescript
export interface SearchFiltersPanelProps {
  trades: readonly Trade[];
  isTradesLoading: boolean;
  draft: SearchFiltersDraft;
  errors: SearchFilterErrors;
  onChangeField: <K extends keyof SearchFiltersDraft>(field: K, value: SearchFiltersDraft[K]) => void;
  onSelectTrade: (tradeCode: string) => void;
  onApplyFilters: () => void;
  onResetFilters: () => void;
  isSearching: boolean;
}
```

### `ProfessionalSearchCard`
```typescript
export interface ProfessionalSearchCardProps {
  professional: ProfessionalSummaryItem;
}
```

### `SearchResultsList`
```typescript
export interface SearchResultsListProps {
  professionals: readonly ProfessionalSummaryItem[];
  totalElements: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasNext: boolean;
  hasSearched: boolean;
  selectedTradeName?: string;
  error: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
}
```

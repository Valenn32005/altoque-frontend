# UI Contracts: Historial de Trabajos y Liquidaciones

**Feature**: `22-consultar-historial-trabajos` | **Date**: 2026-11-13

## 1. Contratos de Rutas (`src/constants/routes.ts`)

```typescript
/** US 22: Historial de trabajos del profesional (terminados: COMPLETED + CLOSED; Enmienda 2, 2026-11-15). */
export const PROFESSIONAL_WORK_HISTORY_PATH = '/mis-trabajos';

/** US 22: Detalle de liquidación financiera de un servicio específico. */
export const professionalWorkSettlementPath = (serviceRequestId: number): string =>
  `/mis-trabajos/${serviceRequestId}/liquidacion`;
```

---

## 2. Contratos de Servicios (`src/services/workHistoryService.ts`)

```typescript
export interface IWorkHistoryService {
  /**
   * Obtiene la lista paginada del historial de trabajos con filtros de estado y fechas.
   * @throws WorkHistoryApiError
   */
  getWorkHistory(params?: WorkHistoryQueryParams): Promise<PagedProfessionalWorkHistoryDTO>;

  /**
   * Obtiene el detalle financiero y desglose de liquidación de un servicio específico.
   * @throws WorkHistoryApiError
   */
  getFinancialSummary(serviceRequestId: number): Promise<WorkFinancialSummaryDTO>;
}
```

---

## 3. Contratos de Hooks (`src/hooks/useWorkHistory.ts`, `src/hooks/useWorkFinancialSummary.ts`)

### 3.1 Hook `useWorkHistory`

```typescript
export interface UseWorkHistoryResult {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly items: readonly ProfessionalWorkHistoryItemDTO[];
  readonly totalElements: number;
  readonly totalPages: number;
  readonly activeTab: WorkHistoryStatusFilter;
  readonly setActiveTab: (tab: WorkHistoryStatusFilter) => void;
  readonly periodFilter: DatePeriodFilter;
  readonly setPeriodFilter: (filter: DatePeriodFilter) => void;
  readonly counts: {
    readonly hired: number;
    readonly completed: number;
  };
  readonly error: string | null;
  readonly reload: () => void;
  readonly page: number;
  readonly setPage: (page: number) => void;
}
```

### 3.2 Hook `useWorkFinancialSummary`

```typescript
export interface UseWorkFinancialSummaryResult {
  readonly status: 'idle' | 'loading' | 'success' | 'error';
  readonly data: WorkFinancialSummaryDTO | null;
  readonly serviceDetail: ProfessionalWorkHistoryItemDTO | null;
  readonly error: string | null;
  readonly reload: () => void;
}
```

---

## 4. Contratos de Componentes UI

### 4.1 `WorkHistoryCard` (`src/components/workHistory/WorkHistoryCard.tsx`)

```typescript
export interface WorkHistoryCardProps {
  readonly item: ProfessionalWorkHistoryItemDTO;
  readonly onActionClick?: (serviceRequestId: number) => void;
}
```

- Muestra:
  - Badge de estado: `Completado` (verde / azul institucional) o `Pagado` (CLOSED, pago ya liberado). *(Enmienda 2, 2026-11-15)*
  - Identificador: `#SRV-${item.serviceRequestId}`
  - Título y descripción
  - `Cliente: ${item.clientName} · ${formatDate(item.workDate)}`
  - Botón: `Ver liquidación →` que redirige a `professionalWorkSettlementPath(item.serviceRequestId)`.

### 4.2 `DatePeriodFilterModal` (`src/components/workHistory/DatePeriodFilterModal.tsx`)

```typescript
export interface DatePeriodFilterModalProps {
  readonly isOpen: boolean;
  readonly currentFilter: DatePeriodFilter;
  readonly activeStatusTab: WorkHistoryStatusFilter;
  readonly onApply: (newFilter: DatePeriodFilter) => void;
  readonly onClose: () => void;
}
```

- Renderiza el selector acorde a `us-22-3.png`:
  - Opción 1: `Este mes · [Mes Año]`
  - Opción 2: `Rango personalizado` con inputs `Desde` y `Hasta`
  - Validaciones de rango previo a `onApply`

### 4.3 `WorkHistoryEmptyState` (`src/components/workHistory/WorkHistoryEmptyState.tsx`)

```typescript
export interface WorkHistoryEmptyStateProps {
  readonly periodLabel: string;
  readonly statusTab: WorkHistoryStatusFilter;
  readonly onResetToCurrentMonth: () => void;
  readonly onChangePeriod: () => void;
}
```

- Renderiza la tarjeta acorde a `us-22-4.png` con opciones para restablecer el mes actual o cambiar período.

### 4.4 `WorkHistoryErrorState` (`src/components/workHistory/WorkHistoryErrorState.tsx`)

```typescript
export interface WorkHistoryErrorStateProps {
  readonly onRetry: () => void;
}
```

- Renderiza la vista de error acorde a `us-22-5.png` ("No pudimos cargar tu historial" con botón "Reintentar").

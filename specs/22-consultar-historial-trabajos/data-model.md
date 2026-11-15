# Data Model: US 22 — Consultar Historial de Trabajos y Liquidaciones

**Feature**: `22-consultar-historial-trabajos` | **Date**: 2026-11-13

## 1. Tipos e Interfaces TypeScript (`src/types/workHistory.ts`)

### 1.1 Estados de Trabajo

```typescript
/**
 * Estados posibles de un trabajo en el historial del profesional.
 * Coincide con los estados de ServiceRequest aceptados en el backend:
 * - 'HIRED': Trabajo contratado en curso (mostrado como 'En curso' en la UI)
 * - 'COMPLETED': Trabajo concluido y conforme
 */
export type WorkHistoryStatus = 'HIRED' | 'COMPLETED';

/**
 * Filtro de estado seleccionado en la UI del historial.
 */
export type WorkHistoryStatusFilter = 'HIRED' | 'COMPLETED';
```

### 1.2 Ítem del Historial de Trabajos

```typescript
/**
 * DTO que representa un trabajo en el listado del historial (US 22 - contrato §1).
 */
export interface ProfessionalWorkHistoryItemDTO {
  readonly serviceRequestId: number;
  readonly title: string;
  readonly description: string;
  readonly clientName: string;
  readonly status: WorkHistoryStatus;
  readonly workDate: string; // Formato YYYY-MM-DD
  readonly hasFinancialSummary: boolean;
}

/**
 * Respuesta paginada del listado de historial de trabajos.
 */
export interface PagedProfessionalWorkHistoryDTO {
  readonly content: readonly ProfessionalWorkHistoryItemDTO[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}
```

### 1.3 Detalle Financiero y Liquidación por Servicio

```typescript
/**
 * Resumen de liquidación de plataforma (US 13) asociado al servicio.
 */
export interface WorkSettlementSummaryDTO {
  readonly netAmount: number;
  readonly status: 'TRANSFERRED' | 'PENDING_TRANSFER';
  readonly transferredAt: string | null; // ISO 8601
}

/**
 * DTO completo del detalle financiero de un servicio específico (US 22 - contrato §2).
 */
export interface WorkFinancialSummaryDTO {
  readonly serviceRequestId: number;
  readonly status: WorkHistoryStatus;
  readonly visitCharge: number | null; // null si no aplicó visita arancelada
  readonly settlement: WorkSettlementSummaryDTO | null; // null si no se generó liquidación
  readonly directChargeAmount: number | null; // Cobro declarado por fuera
  readonly totalCharged: number | null; // null para trabajos en curso (HIRED); suma de montos para COMPLETED
}
```

### 1.4 Filtros de Período de Tiempo

```typescript
export type DateFilterType = 'current_month' | 'custom_range';

export interface DatePeriodFilter {
  readonly type: DateFilterType;
  readonly from?: string; // YYYY-MM-DD
  readonly to?: string;   // YYYY-MM-DD
  readonly label: string; // ej: "1 nov – 30 nov 2026"
}
```

### 1.5 Parámetros de Consulta al Servicio

```typescript
export interface WorkHistoryQueryParams {
  readonly page?: number;
  readonly size?: number;
  readonly status?: WorkHistoryStatus;
  readonly from?: string; // YYYY-MM-DD
  readonly to?: string;   // YYYY-MM-DD
}
```

---

## 2. Reglas de Validación y Transformación en Cliente

1. **Rango de Fechas**:
   - `from` y `to` deben tener formato `YYYY-MM-DD` válido.
   - Si se selecciona `custom_range`, ambas fechas son requeridas para aplicar el filtro.
   - Validación: `new Date(from) <= new Date(to)`. En caso de infracción, la UI muestra un mensaje de error y desactiva el botón "Aplicar período".
2. **Formateo de Moneda**:
   - Moneda oficial: Peso Argentino (`ARS`).
   - Se utiliza el helper existente `formatCurrency(amount)` (`$ XX.XXX`).
3. **Formateo de Fechas**:
   - Para las tarjetas: fecha de trabajo formateada en español (ej. `13 nov 2026`).
   - Para la barra de período: rango en español (ej. `1 nov – 30 nov 2026` o `1 oct – 31 oct 2026`).
4. **Cálculo de Desglose de Liquidación**:
   - Si `visitCharge !== null && visitCharge > 0`: Visita técnica = `formatCurrency(visitCharge)`.
   - Si `visitCharge === null || visitCharge === 0`: Visita técnica = `$ 0`, con leyenda `"No aplicó una visita técnica arancelada."`.
   - Si `status === 'COMPLETED'`:
     - Total = `formatCurrency(totalCharged ?? 0)`.
     - Monto cobrado al concluir = `formatCurrency((settlement?.netAmount ?? 0) + (directChargeAmount ?? 0))`.
   - Si `status === 'HIRED'`:
     - Total = `formatCurrency(visitCharge ?? 0)`.
     - Monto cobrado al concluir = `"Pendiente de finalización"` con texto `"El importe se mostrará cuando se complete el servicio."`.

---

## 3. Máquina de Estados de la Vista de Historial

```text
[Init]
  │
  ├── Fetch History (status=HIRED, period) & (status=COMPLETED, period)
  │     │
  │     ├── Error  ──> [ErrorState] (con botón "Reintentar")
  │     │
  │     └── Exitoso ──> ¿Total == 0?
  │                       ├── Sí ──> [EmptyState] ("No hay trabajos en este período")
  │                       └── No ──> [PopulatedList] (tarjetas de trabajo)
  │
  ├── Cambio de Tab ('HIRED' <-> 'COMPLETED') ──> Muestra trabajos correspondientes
  │
  ├── "Cambiar período" ──> [FilterModalOpen]
  │                           ├── "Cancelar" ──> Mantiene filtro
  │                           └── "Aplicar"  ──> Valida -> Actualiza período -> Refetch
  │
  └── "Ver liquidación →" ──> Navegación a `/mis-trabajos/:id/liquidacion`
```

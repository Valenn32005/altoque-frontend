# Data Model & Type Definitions: Inicialización del Proyecto Frontend AlToque

**Feature**: `00-frontend-inicio`  
**Date**: 2026-10-15  
**Status**: Ready  

---

## 1. Visión General del Modelo de Datos Frontend

En cumplimiento con el **Principio Constitucional II (Strict Type Safety & Backend DTO Parity)**, el frontend no inventa esquemas de datos paralelos para entidades de negocio o diagnóstico de red. Todas las estructuras transferidas a través de la API REST se tipan con interfaces TypeScript en `src/types/` que corresponden con exactitud a los DTOs serializados por el backend de AlToque.

Para esta historia inicial (`00-frontend-inicio`), el alcance de datos abarca el modelo del **Health Check & System Diagnostic**, así como el modelo de estado reactivo de la UI.

---

## 2. DTOs de Integración con el Backend (Network Layer)

### 2.1. `HealthResponse` (Espejo de `HealthResponseDTO`)
Representa la respuesta completa emitida por el endpoint `/api/v1/health` del backend de AlToque.

* **Ubicación en código**: `src/types/health.ts`
* **Definición**:

```typescript
export type SystemStatus = 'UP' | 'DOWN';

export interface ComponentHealth {
  status: SystemStatus;
  details?: {
    database?: string;
    validationQuery?: string;
    error?: string;
    [key: string]: unknown;
  };
}

export interface HealthResponse {
  status: SystemStatus;
  timestamp: string; // Formato ISO-8601 UTC (ej. 2026-10-15T22:30:00Z)
  version: string;   // Versión del artefacto backend (ej. "1.0.0")
  components: {
    database?: ComponentHealth;
    [subsystem: string]: ComponentHealth | undefined;
  };
}
```

#### Reglas de Validación y Consistencia:
1. `status`: Solo admite los valores literales `"UP"` o `"DOWN"`.
2. `timestamp`: Cadena parseable como fecha ISO UTC válida (`Date.parse(timestamp)` no debe dar `NaN`).
3. `components.database`: Debe evaluarse de forma opcional/segura; si el backend reporta caída total del servicio mediante HTTP 503, `details.error` contendrá la descripción del fallo de conexión JDBC/PostgreSQL.

---

## 3. Modelos de Estado de UI (Client-Side State)

### 3.1. `HealthCheckUIState`
Estructura manejada internamente por los hooks de React (ej. `useHealthCheck`) o el componente de diagnóstico para controlar el ciclo de vida asíncrono y los estados de renderizado (carga, éxito, error).

* **Ubicación en código**: `src/types/health.ts` o encapsulado en `src/hooks/useHealthCheck.ts`
* **Definición**:

```typescript
export interface HealthCheckUIState {
  isLoading: boolean;
  data: HealthResponse | null;
  errorMessage: string | null;
  lastCheckedAt: Date | null;
}
```

#### Transiciones de Estado de UI:
```mermaid
stateDiagram-v2
    [*] --> Idle: Inicialización
    Idle --> Loading: Montaje del componente / Click en "Reintentar"
    Loading --> Success: Petición HTTP 200 OK recibida
    Loading --> Error: Petición HTTP 503 o Network Error (AxiosError)
    Success --> Loading: Reintento manual
    Error --> Loading: Reintento manual
```

- **Estado `Loading`**: `isLoading = true`, `errorMessage = null`. La UI muestra un spinner o skeleton animado.
- **Estado `Success`**: `isLoading = false`, `data = HealthResponse`, `errorMessage = null`, `lastCheckedAt = new Date()`. La UI renderiza tarjetas verdes de estado del backend y PostgreSQL.
- **Estado `Error`**: `isLoading = false`, `data = null` (o payload degradado si viene 503), `errorMessage = "Mensaje legible"`, `lastCheckedAt = new Date()`. La UI muestra un banner de alerta con opción a reintentar la conexión.

---

## 4. Convención de Modelado Futuro para Entidades de Negocio

Para las siguientes historias de usuario (usuarios, solicitudes, presupuestos), se mantendrá el siguiente estándar de diseño de modelos:

| Capa | Directorio | Sufijo / Patrón | Propósito |
| :--- | :--- | :--- | :--- |
| **API DTOs** | `src/types/api/` | `*Request`, `*Response` | Contratos exactos de los endpoints REST del backend |
| **Domain Entities** | `src/types/domain/` | `User`, `ServiceRequest`, `Quote` | Modelos enriquecidos para la lógica de la UI del cliente |
| **Form Data** | `src/types/forms/` | `*FormData`, `*FormValues` | Estructuras enlazadas a formularios con validaciones |

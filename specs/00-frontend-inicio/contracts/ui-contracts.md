# UI Component Contracts & Service Signatures

**Feature**: `00-frontend-inicio`  
**Date**: 2026-10-15  

---

## 1. Contratos de la Capa de Servicios (`src/services/`)

### 1.1. `apiClient`
Instancia preconfigurada de cliente HTTP (Axios) con `baseURL` y configuración base de headers.

```typescript
// Firma esperada
import type { AxiosInstance } from 'axios';

export const apiClient: AxiosInstance;
```

### 1.2. `healthService`
Servicio encargado de consumir el estado del sistema desde el backend.

```typescript
import type { HealthResponse } from '../types/health';

export interface HealthService {
  /**
   * Obtiene el estado de salud de la aplicación backend y PostgreSQL.
   * Lanza un error si el backend responde con 503 o si la red falla.
   */
  getHealthStatus(): Promise<HealthResponse>;
}
```

---

## 2. Contratos de Componentes UI Reutilizables (`src/components/ui/`)

### 2.1. `StatusBadge`
Insignia visual para representar estados binarios (`UP`/`DOWN`, `Operativo`/`Caído`, `Conectado`/`Desconectado`).

```typescript
export interface StatusBadgeProps {
  status: 'UP' | 'DOWN' | 'PENDING';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}
```

### 2.2. `HealthStatusCard`
Tarjeta que presenta el diagnóstico de un componente individual del sistema (ej. Base de Datos PostgreSQL, Servidor Spring Boot).

```typescript
export interface HealthStatusCardProps {
  title: string;
  status: 'UP' | 'DOWN';
  description?: string;
  details?: Record<string, unknown>;
  iconName?: 'server' | 'database' | 'globe';
}
```

### 2.3. `Button`
Botón reutilizable del sistema de diseño AlToque estilizado con Tailwind CSS.

```typescript
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}
```

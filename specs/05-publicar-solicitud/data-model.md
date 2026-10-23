# Data Model & Interfaces: US 5 - Crear Solicitud de Servicio

## 1. Backend DTO Interfaces (`src/types/solicitud.ts`)

```typescript
export type ServiceRequestStatus =
  | 'OPEN'
  | 'IN_QUOTATION'
  | 'HIRED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ServiceRequestPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

/** Paridad 1:1 con `ServiceRequestDTO` del backend (camelCase). */
export interface ServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly status: ServiceRequestStatus;
  readonly photos: readonly ServiceRequestPhoto[];
  readonly createdAt: string; // ISO-8601 UTC
  readonly cancelReason: ServiceRequestCancelReason | null;
  readonly cancelledAt: string | null;
}

export interface CreateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
}

/** Oficio del catálogo mostrado en la pantalla de nueva solicitud. */
export type RequestTrade = Trade; // proviene de src/types/auth (catálogo compartido)
```

## 2. Reglas de datos (espejo de `ServiceRequestRules` del backend)

| Regla | Valor |
|---|---|
| Título | obligatorio, máx. 200 caracteres |
| Descripción | obligatoria, máx. 500 caracteres |
| Ubicación del servicio | obligatoria, máx. 255 caracteres |
| Disponibilidad horaria | obligatoria, máx. 255 caracteres |
| Oficio | opcional; código activo del catálogo `trades` |
| Fotos | opcionales; 1–5 cuando se adjuntan, `.jpg/.jpeg/.png`, 30 MB combinados |
| Estado inicial | `OPEN` (lo fija el backend; el front solo lo muestra como "Abierta") |

## 3. Error Model (`ServiceRequestErrorCode` + UI)

```typescript
export type ServiceRequestErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT'
  | 'FILE_TOO_LARGE' | 'INVALID_FORMAT' | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR' | 'SERVER_ERROR' | 'UNKNOWN';
```

Mapeo por HTTP: 400 → `VALIDATION_ERROR`, 401 → `UNAUTHORIZED`, 403 → `FORBIDDEN`, 404 → `NOT_FOUND`, 409 → `CONFLICT`, 413 → `FILE_TOO_LARGE`, 415 → `INVALID_FORMAT`, red → `NETWORK_ERROR`, ≥500 → `SERVER_ERROR`. El `message` del cuerpo de error del backend tiene prioridad sobre los mensajes por defecto.

## 4. Flujo de datos

```
SolicitudForm (FormInput)
  → useCreateSolicitud.create(input)          [isSubmittingRef: anti-doble-envío]
  → solicitudService.create(input)            [FormData multipart]
  → apiClient.post('/api/v1/clients/me/service-requests')
  → ServiceRequest (transport: types/solicitud.ts)
  → estado success de NewSolicitudPage        ["¡Solicitud publicada!"]
```

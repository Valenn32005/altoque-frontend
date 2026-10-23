# Data Model & Interfaces: US 17 - Editar Solicitud Activa

## 1. Backend DTO Interfaces (`src/types/solicitud.ts`)

Edición reutiliza el modelo de la US 5 (ver [data-model.md](../05-publicar-solicitud/data-model.md)) y agrega:

```typescript
export interface UpdateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  /** `null` conserva las fotos actuales; una lista reemplaza por completo la galería. */
  readonly photos: readonly File[] | null;
}
```

## 2. Modelo de estados editable

| Estado | ¿Editable en el front? | Comportamiento del listado |
|---|---|---|
| `OPEN` | Sí | Acción Editar → `/solicitudes/:id/editar` |
| `IN_QUOTATION` | Sí | Acción Editar; el backend invoca el puerto de notificación (hoy logging) |
| `HIRED` | No | Sin acción editable + hint de cotización aceptada/trabajo avanzado |
| `COMPLETED` | No | Sin acción editable + hint de solicitud completada |
| `CANCELLED` | No | Sin acción editable + hint de solicitud cancelada |

```typescript
// src/utils/solicitudStatus.ts — espejo de ServiceRequestServiceImpl.NON_EDITABLE_STATUSES
export const NON_EDITABLE_STATUSES: readonly ServiceRequestStatus[] = ['HIRED', 'COMPLETED', 'CANCELLED'];
export function isEditableStatus(status: ServiceRequestStatus): boolean {
  return !NON_EDITABLE_STATUSES.includes(status);
}
```

## 3. UI Reactive State (`EditSolicitudPage` + hooks)

```typescript
type PageStatus = 'loading' | 'error' | 'success';
type UpdateStatus = 'idle' | 'submitting' | 'success' | 'error';

// useSolicitudDetail: status + data (ServiceRequest) + error (ServiceRequestApiError | null)
// useUpdateSolicitud: status + data (ServiceRequest actualizada) + error mapeado
// MisSolicitudesPage: status + requests: readonly ServiceRequest[] + refresco tras edición
```

## 4. Error Model (compartido con US 5)

`ServiceRequestErrorCode` + mensajes por defecto (`DEFAULT_ERROR_MESSAGES`), con prioridad del `message` del cuerpo de error del backend. Caso característico de la edición:

```typescript
{ code: 'CONFLICT', statusCode: 409,
  message: 'La solicitud ya no puede modificarse porque tiene una cotización aceptada o el trabajo avanzó.' }
```

## 5. Flujo de datos

```
MisSolicitudesPage (entradas: Dashboard y /solicitudes)
  → useSolicitudDetail(id) → GET /{id}
  → SolicitudForm (initialValues + existingPhotos; photosChanged)
  → useUpdateSolicitud(id) [isSubmittingRef]
  → solicitudService.update(id, input)      [FormData; photos: null conserva]
  → PATCH /api/v1/clients/me/service-requests/{id}
  → ServiceRequest actualizada → aviso "Cambios guardados" en la misma pantalla
  → al volver a /solicitudes, useMisSolicitudes recarga el listado al montarse
```

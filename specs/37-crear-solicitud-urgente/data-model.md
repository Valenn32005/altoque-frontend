# Data Model: Creación de Solicitud de Servicio Urgente (US 37)

**Feature**: `specs/37-crear-solicitud-urgente/spec.md`  
**Date**: 2026-11-13

## Entidades de dominio

### Solicitud de servicio urgente

Pedido publicado por un Cliente con atención inmediata. Comparte los campos de una solicitud convencional y agrega la marca de urgencia.

| Campo | Tipo | Obligatorio | Regla |
|-------|------|-------------|-------|
| `title` | string | Sí | Máximo 200 caracteres; se recorta antes de enviar |
| `description` | string | Sí | Máximo 500 caracteres; se recorta antes de enviar |
| `tradeCode` | string \| null | No | Código del catálogo de oficios; `null` implica difusión a todos los oficios elegibles |
| `serviceLocation` | string | Sí | Dirección elegida desde el autocompletado; máximo 255 caracteres |
| `serviceLatitude` / `serviceLongitude` | number \| null | No | Deben enviarse juntas y dentro de rango; salen del candidato elegido |
| `serviceAddressNormalized` | string \| null | No | Nomenclatura normalizada de Georef |
| `servicePublicLocation` | string \| null | No | Localidad y provincia visibles para profesionales |
| `serviceLocationNotes` | string \| null | No | Aclaraciones ("Timbre 3B"); máximo 255 caracteres |
| `locationSource` | `'BROWSER' \| 'GEOCODED' \| null` | No | Origen de las coordenadas |
| `photos` | File[] | No | Hasta 5 archivos JPG/JPEG/PNG; 30 MB total |
| `availability` | string | Sí en urgente | Se envía el texto fijo "Lo antes posible"; el backend lo exige cuando no hay días ni fecha preferida |
| `preferredDaysOfWeek` | ScheduleDay[] | No en urgente | Vacío en el flujo urgente; no se envía |
| `preferredTimeSlots` | ServiceRequestTimeSlot[] | No en urgente | Vacío en el flujo urgente; no se envía |
| `preferredHours` | number[] | No en urgente | Vacío en el flujo urgente; no se envía |
| `isUrgent` | boolean | Sí en este flujo | `true` para toda solicitud creada desde `/solicitudes/urgente` |
| `status` | `'OPEN'` | Resultado | El alta siempre devuelve la solicitud en estado abierto |
| `notifiedProfessionalsCount` | number | Sí en la respuesta de creación | Entero ≥ 0; indica cuántos profesionales elegibles fueron notificados inmediatamente. Un valor 0 no impide la publicación ni la visibilidad |

### Profesional elegible para urgencias

No se modela en el frontend. Las reglas de elegibilidad y notificación se definen exclusivamente en `contracts/service-requests-urgent.md` (§3); este documento solo referencia esa fuente de verdad.

### Aviso de condiciones de urgencia

Contenido informativo, no persistido:

- Posible tarifa diferenciada por atención inmediata.
- Pago previo de la visita técnica para confirmar el traslado del profesional.
- Carácter inmediato de la disponibilidad ("Lo antes posible").

### Alerta urgente

Notificación en tiempo real emitida por el backend después de confirmar la publicación. El frontend no la crea ni la cuenta: solo consume `notifiedProfessionalsCount` para informar cuántos profesionales elegibles fueron alertados o, si el valor es 0, que no hubo profesionales disponibles en ese momento.

## Tipos del frontend

### `CreateServiceRequestRequest` (extensión)

```ts
export interface CreateServiceRequestRequest {
  // ...campos existentes sin cambios
  /** US 37: marca la solicitud como urgente. */
  readonly isUrgent?: boolean;
}
```

`preferredDaysOfWeek`, `preferredHours` y `preferredTimeSlots` se envían vacíos o `undefined` en el flujo urgente; el servicio no los anexa al `FormData` cuando están vacíos.

### `ServiceRequest` (extensión de respuesta)

```ts
export interface ServiceRequest {
  // ...campos existentes sin cambios
  /** US 37: permite renderizar la insignia "Urgente". */
  readonly isUrgent?: boolean;
}
```

### Resultado de creación de solicitud urgente

```ts
export interface CreateServiceRequestResponse extends ServiceRequest {
  /** US 37: profesionales elegibles notificados inmediatamente (entero >= 0). */
  readonly notifiedProfessionalsCount: number;
}
```

### Valores constantes de UI

```ts
/** Texto fijo de disponibilidad del flujo urgente. */
export const IMMEDIATE_AVAILABILITY_LABEL = 'Lo antes posible';
```

## Validaciones

| Regla | Dónde se valida | Mensaje |
|-------|-----------------|---------|
| Título obligatorio y ≤ 200 | Cliente (`solicitudValidation`) y backend | "El título es obligatorio." / "El título no puede superar los 200 caracteres." |
| Descripción obligatoria y ≤ 500 | Cliente y backend | "La descripción del problema es obligatoria." / "... no puede superar los 500 caracteres." |
| Ubicación elegida del autocompletado y ≤ 255 | Cliente y backend | "Buscá y elegí una dirección de las sugerencias." |
| Fotos: máximo 5, formatos y 30 MB total | Cliente y backend | Mensajes existentes de `validateSolicitudFiles` |
| Días/franjas/horas | Solo flujo convencional | En urgente no se validan ni se muestran |
| Confirmación de costos y condiciones | Cliente (diálogo) | El envío se aborta si el cliente cancela |
| Anti-doble-envío | Cliente (`useCreateSolicitud`) | Botón deshabilitado y `isSubmittingRef` |

## Máquina de estados del flujo

```text
[formulario urgente]
        │ submit válido
        ▼
[diálogo de condiciones] ── cancelar ──▶ [formulario con datos conservados]
        │ confirmar
        ▼
[publicando] ── error ──▶ [formulario + mensaje de error, datos conservados, reintento]
        │ 201
        ▼
[éxito: solicitud urgente publicada + insignia "Urgente" + mensaje según notifiedProfessionalsCount]
```

Estados del hook reutilizado: `idle` → `submitting` → `success` | `error`.

## Transiciones de la solicitud (existentes, sin cambios)

```text
OPEN ──▶ (cotización aceptada / contratación) ──▶ ... flujo US 09/13
OPEN ──▶ CANCELLED (US 18)
```

La urgencia no altera las transiciones ni el cálculo de precios en esta historia.

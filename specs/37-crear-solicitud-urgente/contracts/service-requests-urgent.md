# Contrato: Alta y consulta de solicitudes urgentes (US 37)

**Feature**: `specs/37-crear-solicitud-urgente/spec.md`  
**Consumidor**: Frontend Cliente  
**Base URL**: `/api/v1/clients/me/service-requests`  
**Auth**: `Authorization: Bearer <jwt>` con rol `CLIENT`

## 1. Crear solicitud urgente

`POST /api/v1/clients/me/service-requests`  
`Content-Type: multipart/form-data`

### Campos del formulario

| Campo | Tipo | Obligatorio | Notas |
|-------|------|-------------|-------|
| `title` | text | Sí | Máximo 200 |
| `description` | text | Sí | Máximo 500 |
| `service_location` | text | Sí | Máximo 255; dirección elegida del autocompletado |
| `availability` | text | Sí en urgente | Valor fijo `Lo antes posible`; el backend lo exige si no hay días ni fecha |
| `is_urgent` | text | Sí en urgente | `true` |
| `trade_code` | text | No | Si se omite, la alerta alcanza a todos los oficios elegibles |
| `photos[]` | file | No | Hasta 5 JPG/JPEG/PNG; 30 MB total |
| `service_latitude` / `service_longitude` | text | No | Deben enviarse juntas |
| `service_address_normalized` | text | No | Nomenclatura de Georef |
| `service_public_location` | text | No | Localidad y provincia |
| `service_location_notes` | text | No | Máximo 255 |
| `location_source` | text | No | `BROWSER` o `GEOCODED` |

No se envían `preferred_date`, `preferred_days_of_week`, `preferred_time_slot` ni `preferred_hours` en el flujo urgente.

### Respuesta exitosa (201)

```json
{
  "id": 41,
  "title": "Pérdida de agua en la cocina",
  "description": "El caño bajo la mesada pierde y no puedo cerrar la llave.",
  "tradeCode": "plomeria",
  "tradeName": "Plomería",
  "serviceLocation": "Av. Siempre Viva 742, Springfield",
  "availability": "Lo antes posible",
  "status": "OPEN",
  "isUrgent": true,
  "notifiedProfessionalsCount": 3,
  "photos": [],
  "createdAt": "2026-11-13T18:05:00Z",
  "cancelReason": null,
  "cancelReasonOther": null,
  "cancelledAt": null
}
```

**Campos obligatorios del resultado de urgencia**:

- `isUrgent: boolean`: `true` para toda solicitud creada con `is_urgent=true`.
- `notifiedProfessionalsCount: number`: entero mayor o igual a 0 que indica cuántos profesionales elegibles fueron notificados inmediatamente al confirmarse la publicación. Es obligatorio en la respuesta del `POST` de creación.

**Comportamiento cuando `notifiedProfessionalsCount === 0`**: la solicitud igualmente queda publicada como urgente, con estado `OPEN`, y visible en el feed de solicitudes del Profesional. La UI DEBE informar que no hubo profesionales disponibles en ese momento, sin bloquear ni revertir la publicación.

**Dependencia de backend**: `isUrgent` debe agregarse a `ServiceRequestDTO` y `notifiedProfessionalsCount` a ese DTO, poblado únicamente en la respuesta de creación (en listados y detalle puede ser `null`). La entidad `ServiceRequest.isUrgent` ya existe y los DTO del profesional ya exponen la urgencia; el DTO del Cliente aún no. Sin estos campos, la UI no puede mostrar la insignia en el listado ni el resultado real de la notificación.

### Errores

| HTTP | Código | Mensaje de UI |
|------|--------|---------------|
| 400 | `VALIDATION_ERROR` | Mensaje del backend o "Error en la solicitud. Revisá los datos del formulario." |
| 401 | `UNAUTHORIZED` | "Sesión no válida. Iniciá sesión nuevamente." |
| 403 | `FORBIDDEN` | "Esta sección es exclusiva para clientes." |
| 413 | `FILE_TOO_LARGE` | "El peso total de las fotos supera el máximo permitido." |
| 415 | `INVALID_FORMAT` | "Formato no válido. Solo JPG, JPEG, PNG o WEBP." |
| Red | `NETWORK_ERROR` | "No se pudo conectar con el servidor." |
| 5xx | `SERVER_ERROR` | "Ocurrió un error en el servidor." |

## 2. Listar solicitudes del Cliente

`GET /api/v1/clients/me/service-requests`

### Respuesta exitosa (200)

```json
[
  {
    "id": 41,
    "title": "Pérdida de agua en la cocina",
    "status": "OPEN",
    "isUrgent": true,
    "availability": "Lo antes posible",
    "createdAt": "2026-11-13T18:05:00Z"
  }
]
```

La UI usa `isUrgent === true` para renderizar la insignia "Urgente" en el listado "Mis solicitudes" y en la vista de detalle, y `availability` para mostrar "Lo antes posible". El detalle (`GET /api/v1/clients/me/service-requests/{id}`) y el feed del Profesional también deben exponer `isUrgent`.

## 3. Reglas de elegibilidad y notificación (única fuente de verdad)

Esta sección es la **única fuente de verdad** de las reglas de elegibilidad y notificación del backend para solicitudes urgentes. Los demás artefactos de la feature deben referenciarla, no repetirla.

Al confirmarse el alta con `is_urgent=true`, el backend emite un evento posterior al commit y notifica en tiempo real a los profesionales que cumplan **todas** estas condiciones:

1. Cuenta activa y verificada.
2. `accepts_urgent = true`.
3. Oficio coincidente cuando la solicitud informa `trade_code`; cualquiera si es nulo.
4. Ubicación del servicio dentro del radio de cobertura del profesional, si lo definió.
5. Disponibilidad horaria vigente, si configuró agenda.

`notifiedProfessionalsCount` refleja la cantidad de profesionales que cumplieron estas condiciones y fueron notificados inmediatamente. El alta responde 201 aunque no existan profesionales elegibles; en ese caso el conteo es 0 y la solicitud permanece publicada y visible.

## 4. Fuera de contrato

- Cálculo o cobro de la tarifa de urgencia.
- Endpoint específico de urgencias.
- Confirmación de lectura de alertas por parte del profesional.
- Edición de la condición de urgencia (US 17 mantiene la urgencia existente).

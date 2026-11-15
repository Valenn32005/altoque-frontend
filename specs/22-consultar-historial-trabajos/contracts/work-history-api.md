# API Contract: Historial de Trabajos y Liquidación de Servicios (US 22)

**Base URL**: `/api/v1/professionals/me`  
**Rol Requerido**: `PROFESSIONAL` (Autenticación JWT en cabecera `Authorization: Bearer <token>`)

---

## Endpoint 1: Listado del Historial de Trabajos

### `GET /api/v1/professionals/me/service-requests/history`

Consulta los trabajos del profesional autenticado en estados `COMPLETED` (Completado, pago pendiente de liberar) y `CLOSED` (Pagado, pago ya liberado). *(Enmienda 2, 2026-11-15: ya no incluye `HIRED`/En curso; incluye CLOSED.)*

#### Query Parameters

| Parámetro | Tipo | Requerido | Valores / Validación | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `page` | number | No | `page >= 0` (default `0`) | Índice de página base 0 |
| `size` | number | No | `1 <= size <= 50` (default `20`) | Cantidad de ítems por página |
| `status` | string | No | `COMPLETED` \| `CLOSED` | Filtra por estado. Cualquier otro valor (p. ej. `HIRED`) se rechaza con 400. Si se omite, lista los terminados (ambos estados). *(Enmienda 2, 2026-11-15)* |
| `from` | string | No | Formato `YYYY-MM-DD` | Fecha inicial del rango (inclusive) |
| `to` | string | No | Formato `YYYY-MM-DD` (debe ser `>= from`) | Fecha final del rango (inclusive) |

#### Respuesta Exitosa (200 OK)

```json
{
  "content": [
    {
      "serviceRequestId": 2072,
      "title": "Instalación de grifería",
      "description": "Colocación de grifería monocomando en cocina.",
      "clientName": "Martín Ríos",
      "status": "COMPLETED",
      "workDate": "2026-11-13",
      "hasFinancialSummary": true
    },
    {
      "serviceRequestId": 2045,
      "title": "Cambio de válvula de agua",
      "description": "Reemplazo de válvula y ajuste de presión.",
      "clientName": "Ana López",
      "status": "COMPLETED",
      "workDate": "2026-11-10",
      "hasFinancialSummary": true
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 2,
  "totalPages": 1
}
```

#### Respuestas de Error

| Código HTTP | Motivo | Estructura de Error |
| :---: | :--- | :--- |
| `400 Bad Request` | Parámetros de paginación inválidos, estado no reconocido o `from > to` | `{ "error": "BAD_REQUEST", "message": "La fecha de fin debe ser posterior a la de inicio." }` |
| `401 Unauthorized` | Token JWT ausente o vencido | `{ "error": "UNAUTHORIZED", "message": "Acceso no autorizado." }` |
| `403 Forbidden` | Usuario no posee el rol `PROFESSIONAL` | `{ "error": "FORBIDDEN", "message": "Acceso denegado." }` |

---

## Endpoint 2: Detalle Financiero del Servicio (Liquidación)

### `GET /api/v1/professionals/me/service-requests/{requestId}/financial-summary`

Consulta el detalle financiero específico de un trabajo del profesional autenticado.

#### Path Parameters

| Parámetro | Tipo | Requerido | Descripción |
| :--- | :--- | :---: | :--- |
| `requestId` | number | Sí | Identificador de la solicitud / servicio |

#### Respuesta Exitosa (200 OK)

##### Caso A: Servicio Completado con Visita Técnica y Liquidación
```json
{
  "serviceRequestId": 2045,
  "status": "COMPLETED",
  "visitCharge": 8000.00,
  "settlement": {
    "netAmount": 52000.00,
    "status": "TRANSFERRED",
    "transferredAt": "2026-11-10T14:30:00Z"
  },
  "directChargeAmount": null,
  "totalCharged": 60000.00
}
```

##### Caso B: Servicio En Curso con Visita Técnica
```json
{
  "serviceRequestId": 2072,
  "status": "COMPLETED",
  "visitCharge": 8000.00,
  "settlement": null,
  "directChargeAmount": null,
  "totalCharged": null,
  "paymentStatus": "PENDING_RELEASE"
}
```

##### Caso C: Servicio En Curso sin Visita Técnica
```json
{
  "serviceRequestId": 2080,
  "status": "COMPLETED",
  "visitCharge": null,
  "settlement": null,
  "directChargeAmount": null,
  "totalCharged": null
}
```

#### Respuestas de Error

| Código HTTP | Motivo | Estructura de Error |
| :---: | :--- | :--- |
| `404 Not Found` | La solicitud no existe, no pertenece al profesional, o no está en estado del historial | `{ "error": "NOT_FOUND", "message": "No se encontró el detalle financiero de la solicitud." }` |
| `401 Unauthorized` | Token JWT ausente o vencido | `{ "error": "UNAUTHORIZED", "message": "Acceso no autorizado." }` |
| `403 Forbidden` | Usuario no posee el rol `PROFESSIONAL` | `{ "error": "FORBIDDEN", "message": "Acceso denegado." }` |

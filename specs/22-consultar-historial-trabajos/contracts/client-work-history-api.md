# Contrato API — Historial de trabajos terminados del cliente (Enmienda US 22, 2026-11-15)

> Espejo del contrato del backend en `Backend_AlToque/specs/022-profesional-historial-trabajos/contracts/client-work-history-api.md`.

## `GET /api/v1/clients/me/service-requests/history`

Consulta los trabajos terminados del cliente autenticado: sus propias solicitudes en estados `COMPLETED` (pago pendiente de liberar) y `CLOSED` (pago ya liberado) con cotización `ACCEPTED` de algún profesional. Sin parámetro `status`. *(Enmienda 2, 2026-11-15)*

## Query params (todos opcionales)

| Param | Tipo | Validación | Descripción |
|-------|------|------------|-------------|
| `page` | number | `>= 0` (default `0`) | Página base 0 |
| `size` | number | `1..50` (default `20`) | Tamaño de página |
| `from` | string | `YYYY-MM-DD` | Inicio del rango sobre la fecha del trabajo (misma semántica que el historial profesional) |
| `to` | string | `YYYY-MM-DD` (`>= from`) | Fin del rango sobre la fecha del trabajo |

## Respuesta 200

```json
{
  "content": [
    {
      "serviceRequestId": 2072,
      "title": "Fuga de agua en cocina",
      "description": "La canilla pierde desde hace dos días",
      "professionalName": "Carlos Gómez",
      "status": "COMPLETED",
      "workDate": "2026-11-08",
      "paymentId": 881
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 2,
  "totalPages": 1
}
```

Notas de contrato:

- `professionalName`: profesional de la cotización `ACCEPTED` del trabajo (FR-016).
- `paymentId`: identificador del pago asociado; `null` si no existe (FR-013). Habilita la acción "Ver pago →" hacia `clientPaymentDetailPath(paymentId)` (`/mis-pagos/:paymentId`).
- `workDate`: fecha del trabajo en formato `YYYY-MM-DD`.
- Orden: más recientes primero (`createdAt DESC, id DESC`).
- Errores: 400 paginación/fechas; 401 sin sesión; 403 sin rol `CLIENT`; 404 sin perfil de cliente.

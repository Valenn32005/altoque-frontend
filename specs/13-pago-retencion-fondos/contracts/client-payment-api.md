# API Contract: Client Payments & Checkout

Colección de endpoints para el cliente pagador bajo el prefijo `/api/v1/clients/me/**`.  
**Autorización requerida**: `hasRole('CLIENT')`. Si el usuario no está autenticado, responde `401 Unauthorized`. Si el usuario tiene cuenta suspendida o bloqueada, responde `403 Forbidden`.

---

## 1. Contratar y Pagar (Checkout Atómico)

Acepta la cotización seleccionada, cobra el monto a través de la pasarela simulada, retiene los fondos, pasa la solicitud a `HIRED`, rechaza las demás cotizaciones, genera el comprobante digital y habilita la conversación de chat.

- **Método**: `POST`
- **Ruta**: `/api/v1/clients/me/service-requests/{requestId}/quotations/{quotationId}/accept-and-pay`
- **Encabezados**:
  - `Authorization: Bearer <jwt-token>`
  - `Content-Type: application/json`

### Request Body
```json
{
  "idempotencyKey": "a5c7f8e1-9d2a-4b3c-8f1e-0d9c8b7a6f5e",
  "paymentMethodCode": "APRO"
}
```

| Campo | Tipo | Obligatorio | Validaciones | Descripción |
|---|---|---|---|---|
| `idempotencyKey` | `String` | Sí | No vacío, máx 100 caracteres (UUIDv4) | Clave única de idempotencia del cliente |
| `paymentMethodCode` | `String` | Sí | Uno de: `APRO`, `FUND`, `OTHE`, `WALLET` | Código simulado del medio de pago |

### Respuestas

#### 200 OK (Pago Aprobado y Retenido)
```json
{
  "paymentId": 101,
  "serviceRequestId": 45,
  "quotationId": 12,
  "status": "RETAINED",
  "grossAmount": 15000.00,
  "commissionAmount": 1500.00,
  "netAmount": 13500.00,
  "receiptNumber": "AT-2026-000001",
  "conversationId": 78,
  "retainedAt": "2026-11-08T15:30:00Z"
}
```

#### 400 Bad Request
```json
{
  "code": "VALIDATION_ERROR",
  "message": "Error de validación en los datos enviados.",
  "fields": [
    { "field": "paymentMethodCode", "message": "Medio de pago inválido. Debe ser uno de: APRO, FUND, OTHE, WALLET" }
  ]
}
```

#### 402 Payment Required
```json
{
  "code": "PAYMENT_INSUFFICIENT_FUNDS",
  "message": "Fondos insuficientes en el medio de pago seleccionado.",
  "fields": []
}
```
*(O `PAYMENT_DECLINED_BY_ISSUER` para código `OTHE`)*.

#### 404 Not Found
```json
{
  "code": "RESOURCE_NOT_FOUND",
  "message": "La solicitud o cotización no existe.",
  "fields": []
}
```

#### 409 Conflict
- Clave de idempotencia repetida en vuelo: `PAYMENT_IN_PROGRESS`.
- Cotización con cobro o reembolso en proceso: `PAYMENT_ALREADY_IN_PROGRESS`.
- Intento previo expirado: `PAYMENT_ATTEMPT_EXPIRED`.
- Intento previo compensado: `PAYMENT_ATTEMPT_COMPENSATED`.
- Clave reutilizada con distinto payload: `IDEMPOTENCY_KEY_PAYLOAD_MISMATCH`.
- Cotización o solicitud no disponible: `QUOTATION_CONFLICT`.

#### 500 Internal Server Error
- Cobro aprobado pero error al registrar localmente (compensado/revertido automáticamente): `PAYMENT_PERSISTENCE_ERROR`.

---

## 2. Listar Historial de Pagos del Cliente

- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/payments?page=0&size=10`

### Respuesta 200 OK
```json
{
  "content": [
    {
      "id": 101,
      "serviceRequestId": 45,
      "serviceRequestTitle": "Instalación de luminarias LED",
      "professionalId": 7,
      "professionalName": "Carlos Electricista",
      "grossAmount": 15000.00,
      "status": "RETAINED",
      "receiptNumber": "AT-2026-000001",
      "retainedAt": "2026-11-08T15:30:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```

---

## 3. Detalle de Pago del Cliente

- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/payments/{paymentId}`

### Respuesta 200 OK
```json
{
  "id": 101,
  "serviceRequestId": 45,
  "serviceRequestTitle": "Instalación de luminarias LED",
  "quotationId": 12,
  "professionalId": 7,
  "professionalName": "Carlos Electricista",
  "grossAmount": 15000.00,
  "commissionAmount": 1500.00,
  "netAmount": 13500.00,
  "status": "RETAINED",
  "paymentMethodCode": "APRO",
  "receiptNumber": "AT-2026-000001",
  "hasOpenDispute": false,
  "retainedAt": "2026-11-08T15:30:00Z",
  "serviceCompletedAt": null,
  "releaseDueAt": null,
  "creditedAt": null
}
```
*(Nota para la UI: `commissionAmount` y `netAmount` se omiten en la visualización del cliente)*.

---

## 4. Descarga de Comprobante PDF

- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/payments/{paymentId}/receipt`
- **Encabezados**: `Accept: application/pdf`, `Authorization: Bearer <token>`
- **Respuesta 200 OK**: Flujo binario con `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="comprobante-AT-AAAA-NNNNNN.pdf"`.

# API Contract: Professional Settlements & Bank Account

Colección de endpoints para el profesional bajo el prefijo `/api/v1/professionals/me/**`.  
**Autorización requerida**: `hasRole('PROFESSIONAL')`. Si el usuario no está autenticado, responde `401 Unauthorized`. Si el usuario tiene cuenta suspendida o bloqueada, responde `403 Forbidden`. Si no tiene perfil profesional creado, responde `403` con código `PROFESSIONAL_PROFILE_NOT_FOUND`.

---

## 1. Consultar Cuenta Bancaria Vinculada

- **Método**: `GET`
- **Ruta**: `/api/v1/professionals/me/bank-account`

### Respuestas
#### 200 OK
```json
{
  "accountType": "CBU",
  "accountIdentifier": "0170099220000067894512",
  "holderName": "Carlos Electricista S.R.L.",
  "holderCuit": "20-******45-3",
  "isVerified": true,
  "updatedAt": "2026-11-08T10:00:00Z"
}
```
#### 204 No Content
No posee cuenta registrada.

---

## 2. Registrar o Actualizar Cuenta Bancaria

- **Método**: `PUT`
- **Ruta**: `/api/v1/professionals/me/bank-account`
- **Encabezados**: `Content-Type: application/json`

### Request Body
```json
{
  "accountType": "CBU",
  "accountIdentifier": "0170099220000067894512",
  "holderName": "Carlos Gomez",
  "holderCuit": "20245678453"
}
```

| Campo | Tipo | Obligatorio | Validaciones | Descripción |
|---|---|---|---|---|
| `accountType` | `String` | Sí | `CBU` o `ALIAS` | Tipo de cuenta |
| `accountIdentifier` | `String` | Sí | CBU: exactamente 22 dígitos.<br>ALIAS: 6 a 20 alfanumérico, punto/guion. | Identificador |
| `holderName` | `String` | Sí | Longitud 2 a 150 chars | Titular de la cuenta |
| `holderCuit` | `String` | Sí | 11 dígitos, algoritmo módulo 11 válido | CUIT tributario |

### Respuestas
#### 200 OK
```json
{
  "accountType": "CBU",
  "accountIdentifier": "0170099220000067894512",
  "holderName": "Carlos Gomez",
  "holderCuit": "20-******45-3",
  "isVerified": true,
  "transferredPendingCount": 2,
  "updatedAt": "2026-11-08T16:00:00Z"
}
```
#### 400 Bad Request
- CUIT inválido: `INVALID_CUIT_FORMAT` con `fields: [{ field: "holderCuit", message: "Dígito verificador incorrecto" }]`
- CBU/Alias inválido: `INVALID_BANK_ACCOUNT_FORMAT` con `fields: [{ field: "accountIdentifier", message: "El CBU debe contener exactamente 22 dígitos numéricos" }]`
- Genérico: `VALIDATION_ERROR`

---

## 3. Listar Liquidaciones del Profesional

- **Método**: `GET`
- **Ruta**: `/api/v1/professionals/me/settlements?page=0&size=10`

### Respuesta 200 OK
```json
{
  "content": [
    {
      "id": 501,
      "paymentId": 101,
      "serviceRequestId": 45,
      "serviceRequestTitle": "Instalación de luminarias LED",
      "grossAmount": 15000.00,
      "commissionRate": 0.1000,
      "commissionAmount": 1500.00,
      "netAmount": 13500.00,
      "status": "TRANSFERRED",
      "destinationAccountType": "CBU",
      "destinationAccountIdentifier": "0170099220000067894512",
      "transferReference": "SIM-TRF-987123",
      "transferredAt": "2026-11-10T15:45:00Z",
      "createdAt": "2026-11-10T15:30:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```
*(Nota: si el profesional no tiene cuenta registrada al momento de la liberación, `status` es `PENDING_TRANSFER`, `destinationAccountIdentifier` es null y `transferredAt` es null)*.

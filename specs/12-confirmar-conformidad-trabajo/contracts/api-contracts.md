# Contracts: US 12 — Confirmar Conformidad del Trabajo

**Branch**: `feature/us-12-conformidad-trabajo` | **Date**: 2026-11-09 | **Spec**: [specs/12-confirmar-conformidad-trabajo/spec.md](spec.md)

---

## 1. REST API Endpoints (Backend Parity)

### 1.1 Obtener Detalle de la Solicitud
- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/service-requests/{id}`
- **Autenticación**: `Bearer <token>` (Rol `CLIENT`)
- **Respuesta 200 OK**:
  ```json
  {
    "id": 12,
    "title": "Instalación de aire acondicionado split",
    "description": "Instalación de un equipo split de 3.000 frigorías en el living. Incluye montaje de las unidades, conexión y prueba de funcionamiento.",
    "tradeCode": "REF",
    "tradeName": "Refrigeración",
    "serviceLocation": "Palermo, CABA",
    "status": "HIRED",
    "photos": [],
    "createdAt": "2026-11-09T10:00:00Z",
    "confirmationCode": "739124",
    "confirmedAt": null,
    "claimInitiated": false,
    "claimInitiatedAt": null
  }
  ```
- **Errores**:
  - `401 Unauthorized`: Token ausente o expirado.
  - `403 Forbidden`: Usuario no tiene rol `CLIENT`.
  - `404 Not Found`: Solicitud no encontrada o no pertenece al cliente autenticado.

---

### 1.2 Obtener Código de Confirmación (Endpoint Directo)
- **Método**: `GET`
- **Ruta**: `/api/v1/clients/me/service-requests/{id}/confirmation-code`
- **Autenticación**: `Bearer <token>` (Rol `CLIENT`)
- **Respuesta 200 OK**:
  ```json
  {
    "requestId": 12,
    "confirmationCode": "739124",
    "status": "HIRED"
  }
  ```
- **Errores**:
  - `404 Not Found`: Solicitud no encontrada o código no disponible.
  - `409 Conflict`: La solicitud no se encuentra en estado contratado ni completado.

---

### 1.3 Iniciar Reclamo por Disconformidad
- **Método**: `POST`
- **Ruta**: `/api/v1/clients/me/service-requests/{id}/initiate-claim`
- **Cabeceras**: `Content-Type: application/json`
- **Autenticación**: `Bearer <token>` (Rol `CLIENT`)
- **Request Body**:
  ```json
  {
    "reason": "El equipo pierde agua dentro del living después de la instalación. No estoy conforme con el funcionamiento."
  }
  ```
- **Respuesta 200 OK**:
  ```json
  {
    "requestId": 12,
    "claimInitiated": true,
    "message": "Se ha registrado su disconformidad. La resolución formal de disputas estará disponible en el próximo sprint."
  }
  ```
- **Errores**:
  - `400 Bad Request`: Motivo excede 500 caracteres.
  - `404 Not Found`: Solicitud no encontrada.
  - `409 Conflict`: Solo es posible iniciar un reclamo en solicitudes en estado contratado (`HIRED`).

---

## 2. UI Component Contracts

### 2.1 `SolicitudConfirmationPanel`
Panel lateral que presenta el estado del trabajo, código o bloqueo, y acceso a reclamo.

```typescript
export interface SolicitudConfirmationPanelProps {
  readonly status: ServiceRequestStatus;
  readonly confirmationCode: string | null;
  readonly claimInitiated: boolean;
  readonly professionalName: string;
  readonly onOpenClaimModal: () => void;
  readonly onViewClaim?: () => void;
}
```

### 2.2 `InitiateClaimDialog`
Diálogo modal para redactar y confirmar el reclamo preliminar.

```typescript
export interface InitiateClaimDialogProps {
  readonly isOpen: boolean;
  readonly professionalName: string;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly onClose: () => void;
  readonly onSubmit: (reason: string) => Promise<void>;
}
```

### 2.3 `SolicitudAcceptedQuotationCard`
Tarjeta que detalla la cotización aceptada.

```typescript
export interface SolicitudAcceptedQuotationCardProps {
  readonly amount: number;
  readonly estimatedMinutes: number;
  readonly professionalName: string;
  readonly conversationId?: number | null;
}
```

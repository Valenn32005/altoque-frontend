# Data Model: US 14 — Iniciar Reclamo o Disputa sobre un Trabajo

## Entities & Interfaces

### 1. DisputeEligibility
Representa el estado de elegibilidad devuelto por el backend para saber si el cliente puede reclamar.
```typescript
export interface DisputeEligibility {
  serviceRequestId: number;
  canDispute: boolean;
  reasonNotEligible: string | null;
  serviceStatus: string;
  hoursRemaining: number | null;
}
```

### 2. DisputeReason (UI and API Mapping)
```typescript
export type DisputeReasonCode =
  | 'JOB_INCOMPLETE'
  | 'POOR_QUALITY'
  | 'PROPERTY_DAMAGE'
  | 'OTHER';

export interface DisputeReasonOption {
  code: DisputeReasonCode;
  label: string;
}

export const DISPUTE_REASONS: DisputeReasonOption[] = [
  { code: 'POOR_QUALITY', label: 'El problema continúa' },
  { code: 'JOB_INCOMPLETE', label: 'El trabajo quedó incompleto' },
  { code: 'PROPERTY_DAMAGE', label: 'Daños durante el servicio' },
  { code: 'OTHER', label: 'Otro motivo' },
];
```

### 3. DisputeEvidencePhoto
Representa cada fotografía adjuntada como prueba de la disputa.
```typescript
export interface DisputeEvidencePhoto {
  id: number;
  fileUrl: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  createdAt: string;
}

export interface LocalDisputeEvidenceFile {
  file: File;
  id: string; // uuid o timestamp local para clave en React
  name: string;
  size: number;
  isValid: boolean;
  error?: string; // "Formato no permitido. Usá .jpg, .png o .jpeg" | "Supera el máximo de 5 MB"
}
```

### 4. JobDisputeDetail
Representa el detalle completo de la disputa iniciada.
```typescript
export type DisputeStatus = 'OPEN' | 'UNDER_MEDIATION' | 'RESOLVED' | 'CANCELLED';

export interface JobDisputeDetail {
  id: number;
  serviceRequestId: number;
  clientUserId: number;
  clientName: string;
  professionalId: number;
  professionalName: string;
  reason: DisputeReasonCode | string;
  description: string;
  status: DisputeStatus;
  serviceStatus: string; // ej: "IN_DISPUTE"
  paymentStatus: string; // ej: "PENDING_RELEASE"
  photos: DisputeEvidencePhoto[];
  createdAt: string;
  updatedAt: string;
}
```

### 5. CreateJobDisputePayload
Payload para el envío multipart/form-data.
```typescript
export interface CreateJobDisputePayload {
  requestId: number;
  reason: DisputeReasonCode;
  description: string;
  photos: File[];
}
```

## State Transitions
- **Servicio**: `COMPLETED` / `HIRED` -> (Disputa iniciada) -> `IN_DISPUTE`.
- **Fondos en custodia**: `ESCROWED` -> (Disputa iniciada) -> `PENDING_RELEASE` (Retenidos preventivamente).
- **Disputa**: Creada con estado inicial `OPEN` (El profesional dispone de hasta 72 h para presentar descargo).

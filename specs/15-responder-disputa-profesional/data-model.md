# Data Model: US 15 — Responder a Disputa Iniciada por un Cliente

**Feature**: US 15 — Responder a Disputa
**Date**: 2026-11-16
**Status**: Completed

## 1. Tipos y Modelos de Datos (`src/types/dispute.ts`)

### 1.1 Entidad `DisputeEvidencePhoto` (existente)
Representa una foto de evidencia cargada en la plataforma:
```typescript
export interface DisputeEvidencePhoto {
  id: number;
  fileUrl: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  label?: 'Foto previa' | 'Foto posterior' | string;
  createdAt: string;
}
```

### 1.2 Entidad `DisputeProfessionalResponse` (nueva)
Representa la respuesta y descargo presentados por el profesional:
```typescript
export interface DisputeProfessionalResponse {
  descargo: string; // máx 500 caracteres
  photos: DisputeEvidencePhoto[]; // de 1 a 10 fotos
  chatLog?: string | null; // máx 1000 caracteres
  submittedAt: string; // ISO 8601
  submittedOnTime: boolean; // true si enviado dentro de 72 h
}
```

### 1.3 Entidad `ProfessionalDisputeDetail` (nueva)
Representa la vista completa de la disputa para el profesional:
```typescript
export interface ProfessionalDisputeDetail {
  id: number; // Ej: 87 para #REC-0087
  serviceRequestId: number; // Ej: 2048 para #SRV-2048
  serviceTitle: string; // Ej: "Reparación de pérdida en cocina"
  clientName: string; // Ej: "Valentina Acosta"
  clientReasonLabel: string; // Ej: "El problema continúa"
  clientDescription: string; // Texto ingresado por el cliente
  clientPhotos: DisputeEvidencePhoto[]; // Fotos presentadas por el cliente
  retainedAmount: number; // Ej: 45000 (en ARS)
  status: 'OPEN' | 'UNDER_MEDIATION' | 'ADMIN_REVIEW' | 'RESOLVED';
  createdAt: string; // Fecha de apertura (ISO 8601)
  deadlineAt: string; // Fecha límite exacta (createdAt + 72 horas)
  isExpired: boolean; // Si ya pasaron las 72 horas
  professionalResponse?: DisputeProfessionalResponse | null; // null si aún no respondió
}
```

### 1.4 Payload para Envío de Evidencias `SubmitDisputeEvidencePayload` (nueva)
Estructura de envío desde el formulario hacia el servicio:
```typescript
export interface SubmitDisputeEvidencePayload {
  disputeId: number;
  descargo: string; // 1-500 caracteres
  photos: File[]; // 1-10 archivos válidos (<= 5 MB c/u)
  chatLog?: string; // Opcional, hasta 1000 caracteres
}
```

---

## 2. Diagrama de Transición de Estados

```text
[Cliente Inicia Reclamo (#REC-XXXX)]
                 │
                 ▼
     [OPEN / Pendiente Respuesta]
      Plazo: 72 horas desde apertura
      Fondo: "Pendiente de Liberación"
                 │
        ┌────────┴────────────────────────┐
        │                                 │
  [Dentro de 72h]                   [Tras 72h sin respuesta]
        │                                 │
        ▼                                 ▼
[Profesional Envía Evidencias]     [Plazo Vencido]
(Descargo + 1-10 fotos + chat)     (Formulario inhabilitado)
        │                                 │
        ▼                                 ▼
[UNDER_MEDIATION]                  [ADMIN_REVIEW]
(En revisión por el mediador)      (Revisión automática / Admin)
```

---

## 3. Reglas de Validación de Datos

| Campo | Obligatorio | Restricciones / Reglas | Mensaje de Error |
|---|---|---|---|
| `descargo` | Sí (o recomendado) | Longitud máxima de 500 caracteres | "El texto ingresado supera el límite permitido. Reducí el descargo a un máximo de 500 caracteres." |
| `photos` | Sí | Mínimo 1 archivo, máximo 10 archivos. Formatos: `.jpg`, `.jpeg`, `.png`. Tamaño máx: 5 MB por archivo | "0 fotos válidas. Adjuntá al menos una foto." / "Supera el máximo de 5 MB" / "Formato no permitido" |
| `chatLog` | No | Longitud máxima de 1000 caracteres | "El registro ingresado supera el límite permitido. Reducí el registro a un máximo de 1000 caracteres." |
| `tiempo` | Sí | `currentTime < deadlineAt` | "El plazo de respuesta terminó. El envío está inhabilitado." |

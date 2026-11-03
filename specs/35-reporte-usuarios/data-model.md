# Data Model: US 35 - Reporte de Usuarios y Moderación Administrativa

**Feature Directory**: `specs/35-reporte-usuarios`  
**Date**: 2026-11-03  
**Status**: Complete  

---

## 1. Domain Entities & Type Definitions

### 1.1 Reportes de Usuario (`src/types/reports.ts`)

```typescript
/** Motivos válidos para reportar a un usuario según el backend. */
export type ReportReason =
  | 'COMPORTAMIENTO_INADECUADO'
  | 'INCUMPLIMIENTO'
  | 'FRAUDE'
  | 'OTRO';

/** Estados del ciclo de vida de un reporte. */
export type ReportStatus = 'PENDIENTE' | 'REVISADO' | 'DESESTIMADO';

/** Objetivo de un reporte en el cliente (mutuamente excluyente). */
export type ReportTarget =
  | { type: 'client'; clientId: number }
  | { type: 'professional'; professionalId: string };

/** Parámetros para la creación de un reporte desde el frontend. */
export interface CreateReportParams {
  target: ReportTarget;
  reasons: ReportReason[];
  description?: string;
  files?: File[];
}

/** Respuesta exitosa (HTTP 201 Created) de `POST /api/v1/reports`. */
export interface ReportResponse {
  id: number;
  reporterId: number;
  reportedUserId: number;
  status: ReportStatus;
  reasons: ReportReason[];
  description: string | null;
  evidenceCount: number;
  createdAt: string;
}
```

---

### 1.2 Panel de Administración y Sanciones (`src/types/admin.ts`)

```typescript
import type { ReportReason, ReportStatus } from './reports';

/** Resumen de métricas para el dashboard de administración (`GET /api/v1/admin/dashboard/summary`). */
export interface AdminDashboardSummary {
  totalClients: number;
  totalProfessionals: number;
  pendingReports: number;
}

/** Información pública resumida de un usuario involucrado en un reporte. */
export interface AdminReportUserSummary {
  id: number;
  fullName: string;
  email: string;
  role?: 'CLIENT' | 'PROFESSIONAL';
  professionalPublicId?: string;
}

/** Elemento de la lista paginada de reportes (`GET /api/v1/admin/reports`). */
export interface AdminReportListItem {
  id: number;
  reporter: AdminReportUserSummary;
  reportedUser: AdminReportUserSummary;
  status: ReportStatus;
  reasons: ReportReason[];
  createdAt: string;
}

/** Respuesta paginada de reportes para administración. */
export interface AdminReportsPageResponse {
  content: AdminReportListItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Detalle de una evidencia fotográfica asociada a un reporte. */
export interface AdminEvidence {
  id: number;
  originalFilename: string;
  mimeType: 'image/jpeg' | 'image/png';
  fileSize: number;
  downloadUrl: string;
}

/** Tipos de sanciones aplicables a una cuenta de usuario. */
export type SanctionType = 'BAN' | 'RESTRICCION';

/** Representación de una sanción activa en el detalle de un reporte. */
export interface ActiveSanction {
  id: number;
  sanctionType: SanctionType;
  endsAt: string | null;
}

/** Detalle completo de un reporte (`GET /api/v1/admin/reports/{id}`). */
export interface AdminReportDetail {
  id: number;
  reporter: AdminReportUserSummary;
  reportedUser: AdminReportUserSummary;
  activeSanction: ActiveSanction | null;
  status: ReportStatus;
  reasons: ReportReason[];
  description: string | null;
  evidences: AdminEvidence[];
  createdAt: string;
}

/** Payload para aplicar una sanción (`POST /api/v1/admin/users/{userId}/sanctions`). */
export interface ApplySanctionRequest {
  sanctionType: SanctionType;
  reason: string;
  originReportId?: number;
  durationYears?: number;
  durationMonths?: number;
  durationDays?: number;
}

/** Respuesta exitosa al aplicar una sanción (HTTP 201 Created). */
export interface SanctionResponse {
  id: number;
  userId: number;
  adminId: number;
  originReportId: number | null;
  sanctionType: SanctionType;
  reason: string;
  endsAt: string | null;
  createdAt: string;
  revokedAt: string | null;
}

/** Respuesta exitosa al revocar una sanción (HTTP 200 OK). */
export interface RevokeSanctionResponse {
  id: number;
  userId: number;
  sanctionType: SanctionType;
  revokedAt: string;
  revokedBy: number;
}
```

---

### 1.3 Extensión de Tipos de Autenticación (`src/types/auth.ts`)

```typescript
/** Roles de usuario admitidos en la plataforma extendidos para incluir ADMIN. */
export type UserRole = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

/** Payload de error 403 cuando la cuenta está sancionada. */
export interface AuthSanctionErrorPayload {
  code: 'ACCOUNT_BANNED' | 'ACCOUNT_RESTRICTED';
  message: string;
  endsAt?: string;
}

/** Tipos de feedback de estado en formularios de autenticación. */
export type AuthFeedbackType =
  | 'idle'
  | 'submitting'
  | 'invalid_credentials'
  | 'unverified_account'
  | 'rate_limited'
  | 'network_error'
  | 'resend_success'
  | 'account_banned'
  | 'account_restricted';

/** Feedback visual con soporte para fecha límite de sanción. */
export interface StatusFeedback {
  type: AuthFeedbackType;
  message: string;
  canResendVerification?: boolean;
  endsAt?: string;
}
```

---

## 2. State Transitions & Validation Rules

### 2.1 Ciclo de Vida del Reporte
```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: Usuario envía POST /api/v1/reports
    PENDIENTE --> REVISADO: Admin ejecuta PATCH /api/v1/admin/reports/{id}/status (REVISADO)
    PENDIENTE --> DESESTIMADO: Admin ejecuta PATCH /api/v1/admin/reports/{id}/status (DESESTIMADO)
    REVISADO --> [*]: Estado terminal inmutable
    DESESTIMADO --> [*]: Estado terminal inmutable
```

### 2.2 Ciclo de Vida de Sanciones a Usuarios
```mermaid
stateDiagram-v2
    [*] --> SIN_SANCION: Estado inicial de usuario
    SIN_SANCION --> BANEADO: Admin aplica BAN (endsAt = null)
    SIN_SANCION --> RESTRINGIDO: Admin aplica RESTRICCION (endsAt = fecha futura)
    RESTRINGIDO --> SIN_SANCION: Expira tiempo (endsAt superado) o Admin revoca
    BANEADO --> SIN_SANCION: Admin ejecuta POST /api/v1/admin/sanctions/{id}/revoke
```

### 2.3 Reglas de Validación en Cliente

1. **Creación de Reporte**:
   - `reasons`: Al menos 1 motivo seleccionado.
   - `description`: Obligatorio si `reasons.includes('OTRO')`; opcional en caso contrario. Longitud máxima: 1000 caracteres.
   - `files`: Máximo 5 archivos; extensiones permitidas: `.jpg`, `.jpeg`, `.png`; tamaño máximo por archivo: 5 MB (5,242,880 bytes).
   - `target`: Exactamente uno entre `reportedClientId` y `reportedProfessionalId`.
2. **Aplicación de Sanción**:
   - `reason`: Obligatorio (mínimo 5 caracteres tras `trim()`, máximo 500).
   - Para `sanctionType === 'BAN'`: Confirmación explícita mediante checkbox. Duraciones omitidas.
   - Para `sanctionType === 'RESTRICCION'`: `(durationYears > 0 || durationMonths > 0 || durationDays > 0)`.
3. **Paginación en Panel de Administración**:
   - `page >= 0`, `size > 0` (por defecto 20).
   - `status`: `'TODOS' | 'PENDIENTE' | 'REVISADO' | 'DESESTIMADO'`.

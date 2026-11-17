# Data Model — Verificación de Identidad del Profesional (US 34)

**Feature**: `specs/38-verificacion-identidad-profesional/spec.md`
**Date**: 2026-11-16
**Fuente de verdad del contrato**: `../altoque_backend/specs/34-verificacion-identidad-profesional/contracts/identity-verification-api.md`

El frontend no persiste datos de verificación: consume el estado del backend y mantiene las imágenes únicamente en memoria durante la captura. Los tipos son inmutables y reflejan exactamente los DTO del backend.

---

## 1. Tipos de dominio

### 1.1 Estado de la verificación

```ts
export type IdentityVerificationStatusValue =
  | 'NO_VERIFICADA'
  | 'PENDIENTE_DE_REVISION'
  | 'VERIFICADA';

export type IdentityVerificationBlockingReason =
  | 'ALREADY_VERIFIED'
  | 'PENDING_ADMIN_REVIEW'
  | 'ATTEMPTS_EXHAUSTED'
  | 'CHALLENGE_REQUIRED'
  | null;

export type IdentityVerificationGestureCode =
  | 'THUMBS_UP'
  | 'VICTORY'
  | 'OPEN_PALM'
  | 'POINTING_UP'
  | 'CLOSED_FIST';

export interface IdentityVerificationStatus {
  readonly status: IdentityVerificationStatusValue;
  readonly verified: boolean;
  readonly attemptsUsed: number;
  readonly attemptsRemaining: number;
  readonly gestureCode: IdentityVerificationGestureCode | null;
  readonly gestureLabel: string | null;
  readonly gestureEmoji: string | null;
  readonly gestureExpiresAt: string | null;
  readonly canSubmit: boolean;
  readonly blockingReason: IdentityVerificationBlockingReason;
}
```

Reglas:
- `attemptsUsed` ∈ [0, 3]; `attemptsRemaining = 3 - attemptsUsed` (el backend lo envía; no se recalcula).
- `gestureCode/Label/Emoji/ExpiresAt` son `null` si no hay desafío vigente, si la cuenta está verificada o si está pendiente de revisión.
- `blockingReason` es `null` solo cuando `canSubmit === true`.
- `gestureCode` es la única fuente para el envío; la etiqueta y el emoji se muestran tal cual.

### 1.2 Resultado de un intento

```ts
export type IdentityVerificationAttemptOutcome =
  | 'VERIFIED'
  | 'FAILED'
  | 'PENDING_REVIEW';

export interface IdentityVerificationAttemptResult {
  readonly attemptId: number;
  readonly result: IdentityVerificationAttemptOutcome;
  readonly status: IdentityVerificationStatusValue;
  readonly attemptsUsed: number;
  readonly attemptsRemaining: number;
  readonly gestureExpected: IdentityVerificationGestureCode | null;
  readonly gestureDetected: IdentityVerificationGestureCode | null;
  readonly failureReasons: readonly string[];
  readonly message: string;
  readonly resolvedAt: string | null;
}
```

Reglas:
- `VERIFIED` → `status = VERIFICADA`, `attemptsUsed` incrementado, `resolvedAt` informado.
- `FAILED` → `status = NO_VERIFICADA`, `attemptsUsed` incrementado; `failureReasons` identifica el motivo y, cuando aplica, la imagen.
- `PENDING_REVIEW` → `status = PENDIENTE_DE_REVISION`; puede provenir de una inconsistencia de identidad (sin consumir intentos restantes) o del tercer fallo de captura (sin intentos restantes).
- `failureReasons` nunca contiene datos sensibles del documento; se muestran tal cual.

### 1.3 Envío de un intento

```ts
export interface IdentityVerificationFiles {
  readonly dniFront: File;
  readonly dniBack: File;
  readonly selfie: File;
}

export interface SubmitIdentityVerificationAttemptRequest
  extends IdentityVerificationFiles {
  readonly gestureCode: IdentityVerificationGestureCode;
}
```

### 1.4 Imágenes y validación local

```ts
export type IdentityVerificationImageKind = 'DNI_FRONT' | 'DNI_BACK' | 'SELFIE';

export const MAX_IDENTITY_IMAGE_BYTES = 5 * 1024 * 1024;

export const IDENTITY_IMAGE_ACCEPT =
  '.jpg,.jpeg,.png,image/jpeg,image/png';

export const IDENTITY_IMAGE_KIND_LABELS: Record<
  IdentityVerificationImageKind,
  string
> = {
  DNI_FRONT: 'frente del DNI',
  DNI_BACK: 'dorso del DNI',
  SELFIE: 'selfie',
};
```

Validaciones por imagen (antes de enviar):

| Regla | Mensaje esperado |
|---|---|
| Archivo ausente | "Seleccioná la foto del frente del DNI." |
| Archivo de 0 bytes | "El archivo del frente del DNI está vacío. Elegí otra imagen." |
| Extensión/MIME distinto de JPG/JPEG/PNG | "La foto del dorso del DNI debe ser JPG, JPEG o PNG." |
| Tamaño > 5 MB | "La selfie supera los 5 MB. Elegí una imagen más liviana." |
| Falta el gesto vigente | "Generá un gesto antes de enviar las fotos." |
| Desafío vencido | "El gesto venció. Generá uno nuevo para continuar." |

La validación de nitidez, legibilidad, PDF417, rostro y gesto es del backend. El cliente no la simula; muestra los motivos que recibe.

### 1.5 Errores

```ts
export type IdentityVerificationErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'PROFESSIONAL_PROFILE_NOT_FOUND'
  | 'ALREADY_VERIFIED'
  | 'PENDING_ADMIN_REVIEW'
  | 'ATTEMPTS_EXHAUSTED'
  | 'CHALLENGE_REQUIRED'
  | 'CHALLENGE_EXPIRED'
  | 'CHALLENGE_MISMATCH'
  | 'INVALID_GESTURE'
  | 'MISSING_IMAGE'
  | 'EMPTY_IMAGE'
  | 'INVALID_IMAGE_FORMAT'
  | 'IMAGE_TOO_LARGE'
  | 'PROVIDER_UNAVAILABLE'
  | 'DNI_REQUIRED'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class IdentityVerificationApiError extends Error {
  readonly code: IdentityVerificationErrorCode;
  readonly statusCode?: number;
  readonly isNetworkError: boolean;
}

export interface IdentityVerificationUiError {
  readonly code: IdentityVerificationErrorCode;
  readonly message: string;
  readonly statusCode?: number;
  /** Imagen afectada, si el backend o el mensaje la identifican. */
  readonly imageKind?: IdentityVerificationImageKind;
  /** true si el usuario puede reintentar sin cambiar nada. */
  readonly retryable: boolean;
}
```

Mapeo HTTP → código cuando el backend no envía `code`:

| HTTP | Código derivado |
|---|---|
| 400 | `VALIDATION_ERROR` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN` |
| 404 | `PROFESSIONAL_PROFILE_NOT_FOUND` |
| 409 | `VALIDATION_ERROR` (el backend siempre envía un código específico) |
| 413 | `IMAGE_TOO_LARGE` |
| 415 | `INVALID_IMAGE_FORMAT` |
| 503 | `PROVIDER_UNAVAILABLE` |
| Sin respuesta | `NETWORK_ERROR` |
| 5xx | `SERVER_ERROR` |

Si el backend envía `ErrorResponse.code`, ese código prevalece sobre el derivado por HTTP.

### 1.6 Resultado de la carga del estado

```ts
export interface IdentityVerificationUiState {
  readonly status: IdentityVerificationStatus | null;
  readonly isLoading: boolean;
  readonly error: IdentityVerificationUiError | null;
  readonly isStartingChallenge: boolean;
  readonly isSubmitting: boolean;
  readonly result: IdentityVerificationAttemptResult | null;
  readonly secondsRemaining: number | null;
  readonly challengeExpired: boolean;
}
```

---

## 2. Máquina de estados

### 2.1 Estados del backend

```text
NO_VERIFICADA ──(issueChallenge)──> NO_VERIFICADA + desafío vigente
NO_VERIFICADA + desafío ──(submit VERIFIED)──> VERIFICADA
NO_VERIFICADA + desafío ──(submit FAILED, intentos < 3)──> NO_VERIFICADA
NO_VERIFICADA + desafío ──(submit FAILED, tercer intento)──> PENDIENTE_DE_REVISION
NO_VERIFICADA + desafío ──(submit PENDING_REVIEW por inconsistencia)──> PENDIENTE_DE_REVISION
VERIFICADA ──(cualquier intento)──> rechazo 409 ALREADY_VERIFIED
PENDIENTE_DE_REVISION ──(cualquier intento)──> rechazo 409 PENDING_ADMIN_REVIEW
```

Notas:
- El desafío es de un solo uso: tras cualquier intento procesado se limpia y se debe generar otro.
- `FAILED` consume un intento; `PENDING_REVIEW` por inconsistencia no consume los restantes; el tercer `FAILED` deriva a revisión.
- Un error transitorio (`PROVIDER_UNAVAILABLE`, red) no consume intento y conserva el desafío (el backend revierte la transacción).
- `VERIFICADA` y `PENDIENTE_DE_REVISION` son terminales para el profesional: no hay envíos hasta una resolución administrativa (solo `PENDIENTE_DE_REVISION`).

### 2.2 Estados derivados de la UI

```text
LOADING
  ├─ error de carga ──> ERROR (reintentar)
  └─ status
       ├─ VERIFICADA ──> VERIFIED (sin formulario)
       ├─ PENDIENTE_DE_REVISION ──> PENDING_REVIEW (sin formulario)
       └─ NO_VERIFICADA
            ├─ attemptsRemaining = 0 ──> BLOCKED (pending/agotado)
            ├─ sin desafío o vencido ──> CHALLENGE_REQUIRED (generar gesto)
            └─ desafío vigente ──> READY (formulario de captura)
```

Estados de resultado superpuestos:
- `RESULT_VERIFIED`: confirmación y CTA a "Mi perfil".
- `RESULT_FAILED`: lista de motivos + intentos restantes + nuevo desafío.
- `RESULT_PENDING_REVIEW`: explicación de revisión administrativa, sin formulario.

### 2.3 Derivación de `blockingReason` a la vista

| `blockingReason` | Vista | Acción permitida |
|---|---|---|
| `ALREADY_VERIFIED` | Verificada | Ninguna; enlace a perfil |
| `PENDING_ADMIN_REVIEW` | Pendiente de revisión | Ninguna; explicación |
| `ATTEMPTS_EXHAUSTED` | Pendiente de revisión / bloqueada | Ninguna; explicación |
| `CHALLENGE_REQUIRED` | Inicio del desafío | "Generar gesto" |
| `null` + `canSubmit` | Captura | Cargar fotos y enviar |

---

## 3. Reglas de privacidad (invariantes)

1. Las imágenes viven solo en memoria (`File`) y como Object URLs de previsualización.
2. Los Object URLs se revocan al reemplazar, quitar, enviar o desmontar el componente.
3. No se usa `localStorage`, `sessionStorage`, IndexedDB, cookies ni caché persistente para imágenes.
4. El servicio no guarda archivos ni los incluye en logs; solo construye el `FormData` del envío.
5. La UI nunca renderiza imágenes del proceso después de un intento procesado; no hay URLs de imágenes en las respuestas del backend.
6. El perfil público solo muestra el booleano `identityVerified`; nunca imágenes ni metadatos del documento.
7. El estado de verificación no se cachea en storage; se consulta al backend al entrar.

---

## 4. Paridad con el backend

| DTO backend | Tipo frontend | Notas |
|---|---|---|
| `IdentityVerificationStatusResponse` | `IdentityVerificationStatus` | Nombres idénticos; `status` como unión literal |
| `VerificationAttemptResponse` | `IdentityVerificationAttemptResult` | Nombres idénticos; `failureReasons` como `readonly string[]` |
| `ErrorResponse` | `IdentityVerificationApiError` + `IdentityVerificationUiError` | `code` y `message` del backend |
| `ProfessionalProfileResponse.identityVerified` | `ProfessionalProfile.identityVerified` | Booleano opcional en la ficha pública y propia |

No se usan `any`; los datos desconocidos se validan con type guards en el servicio.

---

## 5. Entidades de la especificación y su representación

| Entidad de la spec | Representación en el frontend |
|---|---|
| Estado de verificación | `IdentityVerificationStatus` |
| Desafío de gesto | Campos `gesture*` de `IdentityVerificationStatus` |
| Intento de verificación | `IdentityVerificationAttemptResult` |
| Imagen de verificación | `IdentityVerificationImageKind` + `File` en memoria |
| Distinción de identidad verificada | `ProfessionalProfile.identityVerified` + `IdentityVerifiedBadge` |
| Aviso de privacidad | Componente textual dentro de la página de captura |

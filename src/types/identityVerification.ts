/** US 34 — Verificación de identidad del Profesional. Paridad 1:1 con los DTO del backend. */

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
  /** Cuándo se reinician los intentos usados (cada 24 h); null si no hay intentos vigentes. */
  readonly attemptsResetAt?: string | null;
}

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

export interface IdentityVerificationFiles {
  readonly dniFront: File;
  readonly dniBack: File;
  readonly selfie: File;
}

export interface SubmitIdentityVerificationAttemptRequest
  extends IdentityVerificationFiles {
  readonly gestureCode: IdentityVerificationGestureCode;
}

export type IdentityVerificationImageKind = 'DNI_FRONT' | 'DNI_BACK' | 'SELFIE';

export const IDENTITY_IMAGE_KINDS: readonly IdentityVerificationImageKind[] = [
  'DNI_FRONT',
  'DNI_BACK',
  'SELFIE',
];

export const MAX_IDENTITY_IMAGE_BYTES = 5 * 1024 * 1024;

export const IDENTITY_IMAGE_ACCEPT = '.jpg,.jpeg,.png,image/jpeg,image/png';

export const IDENTITY_IMAGE_KIND_LABELS: Record<
  IdentityVerificationImageKind,
  string
> = {
  DNI_FRONT: 'frente del DNI',
  DNI_BACK: 'dorso del DNI',
  SELFIE: 'selfie',
};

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

  constructor(
    message: string,
    code: IdentityVerificationErrorCode,
    statusCode?: number,
    isNetworkError = false,
  ) {
    super(message);
    this.name = 'IdentityVerificationApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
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

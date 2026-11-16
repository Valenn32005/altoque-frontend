import axios from 'axios';
import apiClient from './apiClient';
import { identityVerificationMockService } from './identityVerificationService.mock';
import { IdentityVerificationApiError } from '../types/identityVerification';
import type {
  IdentityVerificationAttemptResult,
  IdentityVerificationErrorCode,
  IdentityVerificationGestureCode,
  IdentityVerificationStatus,
  SubmitIdentityVerificationAttemptRequest,
} from '../types/identityVerification';

const IDENTITY_VERIFICATION_BASE_PATH =
  '/api/v1/professionals/me/identity-verification';

const DEFAULT_ERROR_MESSAGES: Record<IdentityVerificationErrorCode, string> = {
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  FORBIDDEN: 'Esta sección es exclusiva para profesionales.',
  PROFESSIONAL_PROFILE_NOT_FOUND:
    'Todavía no tenés un perfil profesional. Completalo para verificar tu identidad.',
  ALREADY_VERIFIED: 'Tu identidad ya está verificada.',
  PENDING_ADMIN_REVIEW: 'Tu solicitud está pendiente de revisión.',
  ATTEMPTS_EXHAUSTED: 'Agotaste los intentos disponibles.',
  CHALLENGE_REQUIRED: 'Generá un gesto antes de enviar las fotos.',
  CHALLENGE_EXPIRED: 'El gesto venció. Generá uno nuevo para continuar.',
  CHALLENGE_MISMATCH: 'El gesto enviado no coincide con el vigente. Generá uno nuevo.',
  INVALID_GESTURE: 'El gesto indicado no es válido. Generá uno nuevo.',
  MISSING_IMAGE: 'Faltan fotos. Adjuntá el frente, el dorso del DNI y la selfie.',
  EMPTY_IMAGE: 'Una de las imágenes está vacía. Elegí otra.',
  INVALID_IMAGE_FORMAT: 'Formato no válido. Solo JPG, JPEG o PNG.',
  IMAGE_TOO_LARGE: 'Una de las imágenes supera los 5 MB.',
  PROVIDER_UNAVAILABLE:
    'No pudimos procesar tus fotos en este momento. No se descontó ningún intento; probá de nuevo en unos minutos.',
  DNI_REQUIRED: 'Necesitamos que cargues tu DNI en tu perfil antes de verificar tu identidad.',
  VALIDATION_ERROR: 'Revisá los datos ingresados e intentá nuevamente.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

const KNOWN_CODES = new Set<string>(Object.keys(DEFAULT_ERROR_MESSAGES));

const STATUS_VALUES = ['NO_VERIFICADA', 'PENDIENTE_DE_REVISION', 'VERIFICADA'];
const OUTCOME_VALUES = ['VERIFIED', 'FAILED', 'PENDING_REVIEW'];
const GESTURE_VALUES = ['THUMBS_UP', 'VICTORY', 'OPEN_PALM', 'POINTING_UP', 'CLOSED_FIST'];

export interface IIdentityVerificationService {
  getStatus(): Promise<IdentityVerificationStatus>;
  issueChallenge(): Promise<IdentityVerificationStatus>;
  submitAttempt(
    input: SubmitIdentityVerificationAttemptRequest,
  ): Promise<IdentityVerificationAttemptResult>;
}

function mapStatusToCode(statusCode: number): IdentityVerificationErrorCode {
  switch (statusCode) {
    case 400:
    case 409:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'PROFESSIONAL_PROFILE_NOT_FOUND';
    case 413:
      return 'IMAGE_TOO_LARGE';
    case 415:
      return 'INVALID_IMAGE_FORMAT';
    case 503:
      return 'PROVIDER_UNAVAILABLE';
    default:
      return statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

function readString(data: unknown, key: string): string | null {
  if (typeof data !== 'object' || data === null || !(key in data)) {
    return null;
  }
  const value = (data as Record<string, unknown>)[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function mapError(error: unknown): IdentityVerificationApiError {
  if (error instanceof IdentityVerificationApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const statusCode = error.response.status;
      const backendCode = readString(error.response.data, 'code');
      const code: IdentityVerificationErrorCode =
        backendCode !== null && KNOWN_CODES.has(backendCode)
          ? (backendCode as IdentityVerificationErrorCode)
          : mapStatusToCode(statusCode);
      const message =
        readString(error.response.data, 'message') ?? DEFAULT_ERROR_MESSAGES[code];
      return new IdentityVerificationApiError(message, code, statusCode, false);
    }

    return new IdentityVerificationApiError(
      DEFAULT_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  return new IdentityVerificationApiError(DEFAULT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

function invalidShape(): IdentityVerificationApiError {
  return new IdentityVerificationApiError(
    DEFAULT_ERROR_MESSAGES.SERVER_ERROR,
    'SERVER_ERROR',
  );
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNullableGesture(value: unknown): value is IdentityVerificationGestureCode | null {
  return value === null || (typeof value === 'string' && GESTURE_VALUES.includes(value));
}

function isStatus(data: unknown): data is IdentityVerificationStatus {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const d = data as Record<string, unknown>;
  return (
    typeof d.status === 'string' &&
    STATUS_VALUES.includes(d.status) &&
    typeof d.verified === 'boolean' &&
    typeof d.attemptsUsed === 'number' &&
    typeof d.attemptsRemaining === 'number' &&
    isNullableGesture(d.gestureCode ?? null) &&
    isNullableString(d.gestureLabel ?? null) &&
    isNullableString(d.gestureEmoji ?? null) &&
    isNullableString(d.gestureExpiresAt ?? null) &&
    typeof d.canSubmit === 'boolean'
  );
}

function isAttemptResult(data: unknown): data is IdentityVerificationAttemptResult {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const d = data as Record<string, unknown>;
  return (
    typeof d.result === 'string' &&
    OUTCOME_VALUES.includes(d.result) &&
    typeof d.status === 'string' &&
    STATUS_VALUES.includes(d.status) &&
    typeof d.attemptsUsed === 'number' &&
    typeof d.attemptsRemaining === 'number' &&
    Array.isArray(d.failureReasons) &&
    d.failureReasons.every((reason) => typeof reason === 'string')
  );
}

function normalizeStatus(data: IdentityVerificationStatus): IdentityVerificationStatus {
  return {
    ...data,
    gestureCode: data.gestureCode ?? null,
    gestureLabel: data.gestureLabel ?? null,
    gestureEmoji: data.gestureEmoji ?? null,
    gestureExpiresAt: data.gestureExpiresAt ?? null,
    blockingReason: data.blockingReason ?? null,
  };
}

function buildAttemptFormData(input: SubmitIdentityVerificationAttemptRequest): FormData {
  const formData = new FormData();
  formData.append('dniFront', input.dniFront);
  formData.append('dniBack', input.dniBack);
  formData.append('selfie', input.selfie);
  formData.append('gestureCode', input.gestureCode);
  return formData;
}

export const identityVerificationServiceReal: IIdentityVerificationService = {
  async getStatus(): Promise<IdentityVerificationStatus> {
    try {
      const response = await apiClient.get<unknown>(IDENTITY_VERIFICATION_BASE_PATH);
      if (!isStatus(response.data)) {
        throw invalidShape();
      }
      return normalizeStatus(response.data);
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async issueChallenge(): Promise<IdentityVerificationStatus> {
    try {
      const response = await apiClient.post<unknown>(
        `${IDENTITY_VERIFICATION_BASE_PATH}/challenge`,
      );
      if (!isStatus(response.data)) {
        throw invalidShape();
      }
      return normalizeStatus(response.data);
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async submitAttempt(
    input: SubmitIdentityVerificationAttemptRequest,
  ): Promise<IdentityVerificationAttemptResult> {
    try {
      // Sin boundary manual: el navegador/Axios lo completan. Timeout por defecto (120 s).
      const response = await apiClient.post<unknown>(
        `${IDENTITY_VERIFICATION_BASE_PATH}/attempts`,
        buildAttemptFormData(input),
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      if (!isAttemptResult(response.data)) {
        throw invalidShape();
      }
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const identityVerificationService: IIdentityVerificationService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? identityVerificationMockService
    : identityVerificationServiceReal;

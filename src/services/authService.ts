import axios from 'axios';
import apiClient from './apiClient';
import type {
  ApiErrorResponse,
  ApiFieldError,
  AuthErrorCode,
  AuthServiceContract,
  ProfessionalGoogleRegisterRequest,
  ProfessionalGoogleRegisterResponse,
  ProfessionalRegisterRequest,
  ProfessionalRegisterResponse,
  RegisterClientRequest,
  RegisterClientResponse,
  RegisterGoogleRequest,
  RegisterGoogleResponse,
  ResendVerificationRequest,
  ResendVerificationResponse,
  Trade,
  VerifyEmailRequest,
  VerifyEmailResponse,
} from '../types/auth';

const NETWORK_ERROR_MESSAGE =
  'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.';

/**
 * Error normalizado del API de autenticación. Conserva el status HTTP, el
 * código de error del backend y los errores por campo para que la UI pueda
 * reaccionar (409 con resend_verification, 410, 429, 503, etc.).
 */
export class AuthApiError extends Error {
  readonly code?: AuthErrorCode;
  readonly fields: ApiFieldError[] | null;
  readonly status?: number;

  constructor(
    message: string,
    options: { code?: AuthErrorCode; fields?: ApiFieldError[] | null; status?: number } = {},
  ) {
    super(message);
    this.name = 'AuthApiError';
    this.code = options.code;
    this.fields = options.fields ?? null;
    this.status = options.status;
  }
}

function isApiErrorPayload(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiErrorResponse).message === 'string'
  );
}

function mapError(error: unknown): never {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data;

    if (isApiErrorPayload(payload)) {
      throw new AuthApiError(payload.message, {
        code: payload.code as AuthErrorCode,
        fields: payload.fields,
        status: error.response?.status,
      });
    }

    throw new AuthApiError(
      error.response ? 'El servidor rechazó la solicitud. Intentá nuevamente.' : NETWORK_ERROR_MESSAGE,
      { status: error.response?.status },
    );
  }

  if (error instanceof Error) {
    throw new AuthApiError(error.message);
  }

  throw new AuthApiError('Ocurrió un error inesperado. Intentá nuevamente.');
}

export const authService: AuthServiceContract = {
  async registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse> {
    try {
      const response = await apiClient.post<RegisterClientResponse>('/api/v1/register', data);
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse> {
    try {
      const response = await apiClient.post<RegisterGoogleResponse>(
        '/api/v1/register/google',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async listTrades(): Promise<Trade[]> {
    try {
      const response = await apiClient.get<Trade[]>('/api/v1/trades');
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async registerProfessional(
    data: ProfessionalRegisterRequest,
  ): Promise<ProfessionalRegisterResponse> {
    try {
      const response = await apiClient.post<ProfessionalRegisterResponse>(
        '/api/v1/register/professional',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async registerProfessionalWithGoogle(
    data: ProfessionalGoogleRegisterRequest,
  ): Promise<ProfessionalGoogleRegisterResponse> {
    try {
      const response = await apiClient.post<ProfessionalGoogleRegisterResponse>(
        '/api/v1/register/professional/google',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse> {
    try {
      const response = await apiClient.post<VerifyEmailResponse>('/api/v1/verify', data);
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async resendVerification(
    data: ResendVerificationRequest,
  ): Promise<ResendVerificationResponse> {
    try {
      const response = await apiClient.post<ResendVerificationResponse>(
        '/api/v1/resend-verification',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },
};

/** Extrae el código de error del backend de cualquier error capturado en la UI. */
export function getAuthErrorCode(error: unknown): AuthErrorCode | undefined {
  if (error instanceof AuthApiError) {
    return error.code;
  }
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return (error as { code?: AuthErrorCode }).code;
  }
  return undefined;
}

/** Extrae los errores por campo del backend de cualquier error capturado en la UI. */
export function getAuthErrorFields(error: unknown): ApiFieldError[] | null {
  if (error instanceof AuthApiError) {
    return error.fields;
  }
  if (typeof error === 'object' && error !== null && 'fields' in error) {
    return (error as { fields?: ApiFieldError[] | null }).fields ?? null;
  }
  return null;
}

/** Extrae un mensaje legible de cualquier error capturado en la UI. */
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return NETWORK_ERROR_MESSAGE;
}

/** Convierte un error capturado al DTO de error que consumen los componentes. */
export function toApiErrorResponse(error: unknown): ApiErrorResponse {
  const code = getAuthErrorCode(error);
  return {
    code: code ?? 'INTERNAL_ERROR',
    message: getAuthErrorMessage(error),
    fields: getAuthErrorFields(error),
  };
}

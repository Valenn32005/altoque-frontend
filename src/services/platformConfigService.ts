/**
 * Configuración global de la plataforma: tasa de comisión que AlToque retiene de cada cobro.
 *
 * La tasa viaja como fracción decimal (`0.1` = 10 %). La lee cualquier usuario autenticado (para
 * informarle al profesional cuánto recibe) y solo la cambia un administrador.
 */
import axios from 'axios';
import apiClient from './apiClient';

const COMMISSION_RATE_URL = '/api/v1/platform/commission-rate';
const ADMIN_COMMISSION_RATE_URL = '/api/v1/admin/platform/commission-rate';

export const PLATFORM_CONFIG_ERROR_MESSAGES = {
  LOAD: 'No pudimos obtener la comisión de la plataforma. Intentá nuevamente.',
  SAVE: 'No pudimos guardar la comisión de la plataforma. Intentá nuevamente.',
  INVALID: 'La comisión debe ser mayor a 0 % y no superar el 100 %, con hasta dos decimales.',
  SAME_RATE: 'Ingresá un porcentaje distinto a la comisión vigente.',
  MESSAGE_REQUIRED: 'El mensaje para los profesionales es obligatorio.',
  BAD_REQUEST: 'Revisá la comisión y el mensaje para los profesionales e intentá nuevamente.',
  UNAUTHORIZED: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
  FORBIDDEN: 'No tenés permiso de administrador para realizar esta acción.',
  NETWORK: 'No fue posible conectar con el servidor. Revisá tu conexión a internet.',
} as const;

export class PlatformConfigError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'PlatformConfigError';
    this.status = status;
  }
}

/** Largo máximo del mensaje para los profesionales (lo valida también el backend). */
export const PROFESSIONAL_MESSAGE_MAX_LENGTH = 1000;

/** true si es una fracción válida para la tasa de comisión: 0 < tasa <= 1. */
export function isValidCommissionRate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 1;
}

function parseCommissionRate(data: unknown, fallbackMessage: string): number {
  const rate =
    typeof data === 'object' && data !== null
      ? (data as { commissionRate?: unknown }).commissionRate
      : undefined;
  if (!isValidCommissionRate(rate)) {
    throw new PlatformConfigError(fallbackMessage);
  }
  return rate;
}

function mapError(error: unknown, fallbackMessage: string): PlatformConfigError {
  if (error instanceof PlatformConfigError) return error;
  if (axios.isAxiosError(error)) {
    if (!error.response) return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.NETWORK);
    const status = error.response.status;
    if (status === 400) {
      return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.BAD_REQUEST, status);
    }
    if (status === 401) {
      return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.UNAUTHORIZED, status);
    }
    if (status === 403) return new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.FORBIDDEN, status);
    return new PlatformConfigError(fallbackMessage, status);
  }
  return new PlatformConfigError(fallbackMessage);
}

export interface PlatformConfigService {
  /** Tasa de comisión vigente (fracción decimal). Disponible para cualquier usuario autenticado. */
  getCommissionRate(): Promise<number>;
  /**
   * Cambia la tasa de comisión (solo administrador) y notifica el cambio a todos los profesionales
   * con `professionalMessage` como aclaración. Devuelve la tasa guardada.
   */
  updateCommissionRate(rate: number, professionalMessage: string): Promise<number>;
}

const platformConfigServiceReal: PlatformConfigService = {
  async getCommissionRate() {
    try {
      const response = await apiClient.get<unknown>(COMMISSION_RATE_URL);
      return parseCommissionRate(response.data, PLATFORM_CONFIG_ERROR_MESSAGES.LOAD);
    } catch (error: unknown) {
      throw mapError(error, PLATFORM_CONFIG_ERROR_MESSAGES.LOAD);
    }
  },

  async updateCommissionRate(rate, professionalMessage) {
    try {
      const response = await apiClient.put<unknown>(ADMIN_COMMISSION_RATE_URL, {
        commissionRate: rate,
        professionalMessage,
      });
      return parseCommissionRate(response.data, PLATFORM_CONFIG_ERROR_MESSAGES.SAVE);
    } catch (error: unknown) {
      throw mapError(error, PLATFORM_CONFIG_ERROR_MESSAGES.SAVE);
    }
  },
};

/** Modo mock (`VITE_ENABLE_MOCK_API`): tasa en memoria, arranca en 10 %. */
let mockCommissionRate = 0.1;

const platformConfigServiceMock: PlatformConfigService = {
  async getCommissionRate() {
    return mockCommissionRate;
  },
  async updateCommissionRate(rate, professionalMessage) {
    if (!isValidCommissionRate(rate) || professionalMessage.trim() === '') {
      throw new PlatformConfigError(PLATFORM_CONFIG_ERROR_MESSAGES.INVALID, 400);
    }
    mockCommissionRate = rate;
    return mockCommissionRate;
  },
};

export const platformConfigService: PlatformConfigService =
  import.meta.env.VITE_ENABLE_MOCK_API === 'true'
    ? platformConfigServiceMock
    : platformConfigServiceReal;

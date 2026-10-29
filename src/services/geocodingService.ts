/**
 * Servicio HTTP de búsqueda de direcciones contra la API Georef (US 4B).
 * Componente UI -> hook -> service -> apiClient (constitución).
 */
import axios from 'axios';
import apiClient from './apiClient';

/** Ruta del endpoint autenticado de geocoding del backend. */
const GEOCODING_BASE_PATH = '/api/v1/geocoding/search';

/** Debounce por defecto del hook consumidor, en ms. */
export const GEOCODING_DEBOUNCE_MS = 300;

/** Cantidad mínima de caracteres para disparar la búsqueda. */
export const GEOCODING_MIN_QUERY_LENGTH = 5;

/** Candidato de dirección normalizado (paridad con GeocodingCandidateDTO). */
export interface AddressCandidateDTO {
  readonly address: string;
  readonly street: string | null;
  readonly streetNumber: number | null;
  readonly locality: string | null;
  readonly province: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
}

export type GeocodingErrorCode =
  | 'UNAUTHORIZED'
  | 'TOO_MANY_REQUESTS'
  | 'GEOCODING_UNAVAILABLE'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class GeocodingApiError extends Error {
  readonly code: GeocodingErrorCode;
  readonly statusCode?: number;

  constructor(message: string, code: GeocodingErrorCode, statusCode?: number) {
    super(message);
    this.name = 'GeocodingApiError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const DEFAULT_ERROR_MESSAGES: Record<GeocodingErrorCode, string> = {
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  TOO_MANY_REQUESTS:
    'Se alcanzó la cantidad máxima de búsquedas por minuto. Probá nuevamente en unos instantes.',
  GEOCODING_UNAVAILABLE:
    'El servicio de direcciones no está disponible en este momento. Probá nuevamente más tarde o ingresala manualmente.',
  VALIDATION_ERROR: 'Escribí una dirección para buscar.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado al buscar la dirección.',
};

function getResponseCode(data: unknown): GeocodingErrorCode | null {
  if (typeof data === 'object' && data !== null && 'code' in data) {
    const code = (data as { code?: unknown }).code;
    if (typeof code === 'string') {
      switch (code) {
        case 'ADDRESS_NOT_FOUND':
          // El backend responde 404 cuando Georef no arroja candidatos;
          // para la UI es un estado normal ("sin resultados"), no un error.
          return null;
        case 'TOO_MANY_REQUESTS':
          return 'TOO_MANY_REQUESTS';
        case 'GEOCODING_UNAVAILABLE':
          return 'GEOCODING_UNAVAILABLE';
        default:
          return 'UNKNOWN';
      }
    }
  }
  return null;
}

function mapError(error: unknown): GeocodingApiError {
  if (error instanceof GeocodingApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const {
        status,
        data,
      } = error.response;
      const code = getResponseCode(data) ?? (status >= 500 ? 'GEOCODING_UNAVAILABLE' : 'UNKNOWN');
      const fallback = DEFAULT_ERROR_MESSAGES[code] ?? DEFAULT_ERROR_MESSAGES.UNKNOWN;
      const message = (typeof data === 'object' && data !== null && 'message' in data
        && typeof (data as { message?: unknown }).message === 'string'
        ? (data as { message: string }).message
        : fallback);
      return new GeocodingApiError(message, code, status);
    }

    return new GeocodingApiError(DEFAULT_ERROR_MESSAGES.NETWORK_ERROR, 'NETWORK_ERROR');
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new GeocodingApiError(error.message, 'UNKNOWN');
  }

  return new GeocodingApiError(DEFAULT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

function isValidCandidate(candidate: unknown): candidate is AddressCandidateDTO {
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    'address' in candidate &&
    typeof (candidate as { address?: unknown }).address === 'string'
  );
}

export interface IGeocodingService {
  search(query: string): Promise<readonly AddressCandidateDTO[]>;
}

export const geocodingServiceReal: IGeocodingService = {
  async search(query: string): Promise<readonly AddressCandidateDTO[]> {
    try {
      const response = await apiClient.post<unknown>(
        GEOCODING_BASE_PATH,
        { query },
        {
          headers: { 'Content-Type': 'application/json' },
        },
      );

      const data: unknown = Array.isArray(response.data)
        ? response.data
        : response.data && typeof response.data === 'object' && 'candidates' in response.data
          ? (response.data as { candidates: unknown }).candidates
          : [];

      return Array.isArray(data) ? data.filter(isValidCandidate) : [];
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const geocodingService: IGeocodingService = geocodingServiceReal;

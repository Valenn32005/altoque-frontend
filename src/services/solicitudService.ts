/**
 * Servicio HTTP de solicitudes de servicio del cliente (US 5).
 * Componente UI -> hook -> service -> apiClient (constitución).
 */
import axios from 'axios';
import apiClient from './apiClient';
import {
  ServiceRequestApiError,
  type CreateServiceRequestRequest,
  type CreateServiceRequestResponse,
  type InitiateClaimRequest,
  type InitiateClaimResponse,
  type ServiceConfirmationCodeResponse,
  type ServiceRequest,
  type ServiceRequestCancelReason,
  type ServiceRequestErrorCode,
  type UpdateServiceRequestRequest,
} from '../types/solicitud';

const SOLICITUDES_BASE_PATH = '/api/v1/clients/me/service-requests';

const DEFAULT_ERROR_MESSAGES: Record<ServiceRequestErrorCode, string> = {
  VALIDATION_ERROR: 'Error en la solicitud. Revisá los datos del formulario.',
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  FORBIDDEN: 'Esta sección es exclusiva para clientes.',
  NOT_FOUND: 'La solicitud solicitada no existe.',
  CONFLICT:
    'La solicitud ya no puede modificarse porque tiene una cotización aceptada o el trabajo avanzó.',
  FILE_TOO_LARGE: 'El peso total de las fotos supera el máximo permitido.',
  INVALID_FORMAT: 'Formato no válido. Solo JPG, JPEG, PNG o WEBP.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

export interface ISolicitudService {
  create(input: CreateServiceRequestRequest): Promise<CreateServiceRequestResponse>;
  /** US 17: lista las solicitudes del cliente, más recientes primero. */
  listMy(): Promise<readonly ServiceRequest[]>;
  /** US 17: detalle de una solicitud propia. */
  getMy(id: number): Promise<ServiceRequest>;
  /** US 17: edita una solicitud activa. `photos: null` conserva las fotos. */
  update(id: number, input: UpdateServiceRequestRequest): Promise<ServiceRequest>;
  /** US 18: da de baja una solicitud activa con un motivo predefinido. */
  cancel(id: number, reason: ServiceRequestCancelReason, otherReason?: string): Promise<ServiceRequest>;
  /** US 12: obtiene el código de confirmación del servicio (solo cliente dueño). */
  getConfirmationCode(id: number): Promise<ServiceConfirmationCodeResponse>;
  /** US 12: registra una disconformidad o intención preliminar de reclamo. */
  initiateClaim(id: number, reason?: string): Promise<InitiateClaimResponse>;
}

function mapStatusToCode(statusCode: number): ServiceRequestErrorCode {
  switch (statusCode) {
    case 400:
      return 'VALIDATION_ERROR';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 413:
      return 'FILE_TOO_LARGE';
    case 415:
      return 'INVALID_FORMAT';
    default:
      return statusCode >= 500 ? 'SERVER_ERROR' : 'UNKNOWN';
  }
}

function getResponseMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('message' in data)) {
    return null;
  }

  const message = (data as { message?: unknown }).message;
  if (typeof message !== 'string' || message.trim().length === 0) {
    return null;
  }

  return message;
}

function mapError(error: unknown): ServiceRequestApiError {
  if (error instanceof ServiceRequestApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.response) {
      const statusCode = error.response.status;
      const code = mapStatusToCode(statusCode);
      const message = getResponseMessage(error.response.data) ?? DEFAULT_ERROR_MESSAGES[code];

      return new ServiceRequestApiError(message, code, statusCode, false);
    }

    return new ServiceRequestApiError(
      DEFAULT_ERROR_MESSAGES.NETWORK_ERROR,
      'NETWORK_ERROR',
      undefined,
      true,
    );
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new ServiceRequestApiError(error.message, 'UNKNOWN');
  }

  return new ServiceRequestApiError(DEFAULT_ERROR_MESSAGES.UNKNOWN, 'UNKNOWN');
}

export const solicitudServiceReal: ISolicitudService = {
  async create(input: CreateServiceRequestRequest): Promise<CreateServiceRequestResponse> {
    const formData = new FormData();

    formData.append('title', input.title);
    formData.append('description', input.description);
    formData.append('service_location', input.serviceLocation);
    if (input.targetProfessionalId) {
      formData.append('target_professional', input.targetProfessionalId);
    }

    if (input.availability !== undefined) {
      formData.append('availability', input.availability);
    }

    if (input.isUrgent === true) {
      formData.append('is_urgent', 'true');
    }

    if (input.tradeCode !== null && input.tradeCode.trim().length > 0) {
      formData.append('trade_code', input.tradeCode);
    }

    if (
      typeof input.serviceLatitude === 'number' &&
      Number.isFinite(input.serviceLatitude) &&
      typeof input.serviceLongitude === 'number' &&
      Number.isFinite(input.serviceLongitude)
    ) {
      formData.append('service_latitude', String(input.serviceLatitude));
      formData.append('service_longitude', String(input.serviceLongitude));
    }

    if (input.serviceAddressNormalized) {
      formData.append('service_address_normalized', input.serviceAddressNormalized);
    }

    if (input.servicePublicLocation) {
      formData.append('service_public_location', input.servicePublicLocation);
    }

    if (input.serviceLocationNotes) {
      formData.append('service_location_notes', input.serviceLocationNotes);
    }

    if (input.locationSource) {
      formData.append('location_source', input.locationSource);
    }

    if (input.preferredDaysOfWeek.length > 0) {
      formData.append(
        'preferred_days_of_week',
        Array.from(input.preferredDaysOfWeek).join(','),
      );
    }

    if (input.preferredTimeSlots?.length) {
      formData.append('preferred_time_slot', Array.from(input.preferredTimeSlots).join(','));
    }

    if (input.preferredHours && input.preferredHours.length > 0) {
      formData.append('preferred_hours', Array.from(input.preferredHours).join(','));
    }

    input.photos.forEach((file) => {
      formData.append('photos', file);
    });

    try {
      const response = await apiClient.post<CreateServiceRequestResponse>(SOLICITUDES_BASE_PATH, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 120000,
      });

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async listMy(): Promise<readonly ServiceRequest[]> {
    try {
      const response = await apiClient.get<ServiceRequest[]>(SOLICITUDES_BASE_PATH);
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async getMy(id: number): Promise<ServiceRequest> {
    try {
      const response = await apiClient.get<ServiceRequest>(`${SOLICITUDES_BASE_PATH}/${id}`);
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async update(id: number, input: UpdateServiceRequestRequest): Promise<ServiceRequest> {
    const formData = new FormData();

    formData.append('title', input.title);
    formData.append('description', input.description);
    formData.append('service_location', input.serviceLocation);
    formData.append('availability', input.availability);

    if (input.servicePublicLocation) {
      formData.append('service_public_location', input.servicePublicLocation);
    }

    if (input.tradeCode !== null && input.tradeCode.trim().length > 0) {
      formData.append('trade_code', input.tradeCode);
    }

    if (
      typeof input.serviceLatitude === 'number' &&
      Number.isFinite(input.serviceLatitude) &&
      typeof input.serviceLongitude === 'number' &&
      Number.isFinite(input.serviceLongitude)
    ) {
      formData.append('service_latitude', String(input.serviceLatitude));
      formData.append('service_longitude', String(input.serviceLongitude));
    }

    if (input.serviceAddressNormalized) {
      formData.append('service_address_normalized', input.serviceAddressNormalized);
    }

    if (input.serviceLocationNotes) {
      formData.append('service_location_notes', input.serviceLocationNotes);
    }

    if (input.locationSource) {
      formData.append('location_source', input.locationSource);
    }

    if (input.preferredDaysOfWeek && input.preferredDaysOfWeek.length > 0) {
      formData.append(
        'preferred_days_of_week',
        Array.from(input.preferredDaysOfWeek).join(','),
      );
    }

    if (input.preferredTimeSlots && input.preferredTimeSlots.length > 0) {
      formData.append('preferred_time_slot', Array.from(input.preferredTimeSlots).join(','));
    }

    if (input.preferredHours && input.preferredHours.length > 0) {
      formData.append('preferred_hours', Array.from(input.preferredHours).join(','));
    }

    if (input.photos !== null) {
      input.photos.forEach((file) => {
        formData.append('photos', file);
      });
    }

    try {
      const response = await apiClient.patch<ServiceRequest>(
        `${SOLICITUDES_BASE_PATH}/${id}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 120000,
        },
      );

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async cancel(id: number, reason: ServiceRequestCancelReason, otherReason?: string): Promise<ServiceRequest> {
    try {
      const response = await apiClient.post<ServiceRequest>(
        `${SOLICITUDES_BASE_PATH}/${id}/cancel`,
        { cancel_reason: reason, other_reason: otherReason },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async getConfirmationCode(id: number): Promise<ServiceConfirmationCodeResponse> {
    try {
      const response = await apiClient.get<ServiceConfirmationCodeResponse>(
        `${SOLICITUDES_BASE_PATH}/${id}/confirmation-code`,
      );
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },

  async initiateClaim(id: number, reason?: string): Promise<InitiateClaimResponse> {
    try {
      const payload: InitiateClaimRequest =
        reason !== undefined && reason.trim().length > 0 ? { reason: reason.trim() } : {};
      const response = await apiClient.post<InitiateClaimResponse>(
        `${SOLICITUDES_BASE_PATH}/${id}/initiate-claim`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
      return response.data;
    } catch (error: unknown) {
      throw mapError(error);
    }
  },
};

export const solicitudService: ISolicitudService = solicitudServiceReal;

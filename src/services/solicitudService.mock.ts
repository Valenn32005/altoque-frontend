/**
 * Mock en memoria de ISolicitudService para desarrollo local offline y tests (Principio V).
 */
import type { ISolicitudService } from './solicitudService';
import {
  ServiceRequestApiError,
  type CreateServiceRequestRequest,
  type CreateServiceRequestResponse,
  type InitiateClaimResponse,
  type ServiceConfirmationCodeResponse,
  type ServiceRequest,
  type ServiceRequestCancelReason,
  type UpdateServiceRequestRequest,
} from '../types/solicitud';

export interface ISolicitudMockService extends ISolicitudService {
  reset(): void;
  setRequests(requests: readonly ServiceRequest[]): void;
}

export const INITIAL_MOCK_SOLICITUDES: readonly ServiceRequest[] = [
  {
    id: 12,
    title: 'Instalación de aire acondicionado split',
    description:
      'Instalación de un equipo split de 3.000 frigorías en el living. Incluye montaje de las unidades, conexión y prueba de funcionamiento.',
    tradeCode: 'REF',
    tradeName: 'Refrigeración',
    serviceLocation: 'Palermo, CABA',
    availability: 'Lunes a viernes de 9 a 18 hs',
    status: 'HIRED',
    photos: [],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    cancelReason: null,
    cancelledAt: null,
    confirmationCode: '739124',
    confirmedAt: null,
    claimInitiated: false,
    claimInitiatedAt: null,
    claimReason: null,
    /** US 13: pago simulado asociado (ver paymentService.mock). */
    paymentId: 9001,
  },
  {
    id: 14,
    title: 'Pérdida de gas en la cocina',
    description: 'Siento olor a gas cerca de la cocina y necesito una revisión urgente.',
    tradeCode: 'GAS',
    tradeName: 'Gasista',
    serviceLocation: 'Caballito, CABA',
    availability: 'Lo antes posible',
    status: 'OPEN',
    isUrgent: true,
    photos: [],
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    cancelReason: null,
    cancelledAt: null,
    confirmationCode: null,
    confirmedAt: null,
    claimInitiated: false,
    claimInitiatedAt: null,
  },
  {
    id: 13,
    title: 'Reparación de pérdida de agua en bajo mesada',
    description: 'Pérdida de agua constante en el caño de desagüe.',
    tradeCode: 'PLOM',
    tradeName: 'Plomería',
    serviceLocation: 'Belgrano, CABA',
    availability: 'Sábados por la mañana',
    status: 'OPEN',
    photos: [],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    cancelReason: null,
    cancelledAt: null,
    confirmationCode: null,
    confirmedAt: null,
    claimInitiated: false,
    claimInitiatedAt: null,
    claimReason: null,
  
    paymentId: null,
  },
];

class SolicitudMockServiceImpl implements ISolicitudMockService {
  private requests: ServiceRequest[] = [...INITIAL_MOCK_SOLICITUDES];

  reset(): void {
    this.requests = [...INITIAL_MOCK_SOLICITUDES];
  }

  setRequests(requests: readonly ServiceRequest[]): void {
    this.requests = [...requests];
  }

  async create(input: CreateServiceRequestRequest): Promise<CreateServiceRequestResponse> {
    const newId = Math.max(0, ...this.requests.map((r) => r.id)) + 1;
    const isUrgent = input.isUrgent === true;
    const created: CreateServiceRequestResponse = {
      id: newId,
      title: input.title,
      description: input.description,
      tradeCode: input.tradeCode ?? null,
      tradeName: input.tradeCode ? input.tradeCode.toUpperCase() : null,
      serviceLocation: input.serviceLocation,
      availability: input.availability ?? null,
      status: 'OPEN',
      isUrgent,
      notifiedProfessionalsCount: isUrgent ? 2 : 0,
      photos: input.photos.map((p, idx) => ({
        id: `mock-photo-${idx}`,
        imageUrl: URL.createObjectURL(p),
        displayOrder: idx,
      })),
      createdAt: new Date().toISOString(),
      cancelReason: null,
      cancelledAt: null,
      confirmationCode: null,
      confirmedAt: null,
      claimInitiated: false,
      claimInitiatedAt: null,
    };
    // El conteo solo viaja en la respuesta del alta; no forma parte de la solicitud guardada.
    const stored: ServiceRequest = Object.fromEntries(
      Object.entries(created).filter(([key]) => key !== 'notifiedProfessionalsCount'),
    ) as unknown as ServiceRequest;
    this.requests = [stored, ...this.requests];
    return created;
  }

  async listMy(): Promise<readonly ServiceRequest[]> {
    return [...this.requests];
  }

  async getMy(id: number): Promise<ServiceRequest> {
    const found = this.requests.find((r) => r.id === id);
    if (!found) {
      throw new ServiceRequestApiError('La solicitud solicitada no existe.', 'NOT_FOUND', 404);
    }
    return found;
  }

  async update(id: number, input: UpdateServiceRequestRequest): Promise<ServiceRequest> {
    const index = this.requests.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new ServiceRequestApiError('La solicitud solicitada no existe.', 'NOT_FOUND', 404);
    }
    const current = this.requests[index];
    const updated: ServiceRequest = {
      ...current,
      title: input.title,
      description: input.description,
      tradeCode: input.tradeCode ?? current.tradeCode,
      serviceLocation: input.serviceLocation,
      availability: input.availability,
    };
    this.requests[index] = updated;
    return updated;
  }

  async cancel(
    id: number,
    reason: ServiceRequestCancelReason,
    otherReason?: string,
  ): Promise<ServiceRequest> {
    const index = this.requests.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new ServiceRequestApiError('La solicitud solicitada no existe.', 'NOT_FOUND', 404);
    }
    const current = this.requests[index];
    const updated: ServiceRequest = {
      ...current,
      status: 'CANCELLED',
      cancelReason: reason,
      cancelReasonOther: otherReason,
      cancelledAt: new Date().toISOString(),
    };
    this.requests[index] = updated;
    return updated;
  }

  async getConfirmationCode(id: number): Promise<ServiceConfirmationCodeResponse> {
    const found = this.requests.find((r) => r.id === id);
    if (!found) {
      throw new ServiceRequestApiError('La solicitud solicitada no existe.', 'NOT_FOUND', 404);
    }
    if (found.status !== 'HIRED' && found.status !== 'COMPLETED') {
      throw new ServiceRequestApiError(
        'La solicitud no se encuentra en estado contratado ni completado.',
        'CONFLICT',
        409,
      );
    }
    if (!found.confirmationCode) {
      throw new ServiceRequestApiError(
        'El código de confirmación no está disponible para esta solicitud.',
        'NOT_FOUND',
        404,
      );
    }
    return {
      requestId: found.id,
      confirmationCode: found.confirmationCode,
      status: found.status,
    };
  }

  async initiateClaim(id: number, reason?: string): Promise<InitiateClaimResponse> {
    const index = this.requests.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new ServiceRequestApiError('La solicitud solicitada no existe.', 'NOT_FOUND', 404);
    }
    const current = this.requests[index];
    if (current.status !== 'HIRED') {
      throw new ServiceRequestApiError(
        'Solo es posible iniciar un reclamo en solicitudes en estado contratado.',
        'CONFLICT',
        409,
      );
    }
    const updated: ServiceRequest = {
      ...current,
      claimInitiated: true,
      claimInitiatedAt: new Date().toISOString(),
      claimReason: reason?.trim() || null,
    };
    this.requests[index] = updated;

    return {
      requestId: id,
      claimInitiated: true,
      message:
        'Se ha registrado su disconformidad. La resolución formal de disputas estará disponible en el próximo sprint.',
    };
  }
}

export const solicitudMockService: ISolicitudMockService = new SolicitudMockServiceImpl();

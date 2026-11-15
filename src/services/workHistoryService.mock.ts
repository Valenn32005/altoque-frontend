import type {
  IWorkHistoryService,
} from './workHistoryService';
import {
  WorkHistoryApiError,
  type PagedProfessionalWorkHistoryDTO,
  type ProfessionalWorkHistoryItemDTO,
  type WorkFinancialSummaryDTO,
  type WorkHistoryQueryParams,
} from '../types/workHistory';

/**
 * Enmienda 2 (2026-11-15): el historial del profesional lista trabajos
 * terminados: `COMPLETED` (pago pendiente de liberar) y `CLOSED` (pago ya
 * liberado); sin `HIRED`.
 */
export const MOCK_WORK_HISTORY_ITEMS: readonly ProfessionalWorkHistoryItemDTO[] = [
  {
    serviceRequestId: 2072,
    title: 'Instalación de grifería',
    description: 'Colocación de grifería monocomando en cocina.',
    clientName: 'Martín Ríos',
    status: 'COMPLETED',
    workDate: '2026-11-13',
    hasFinancialSummary: true,
  },
  {
    serviceRequestId: 2080,
    title: 'Revisión de calefón',
    description: 'Diagnóstico de encendido y control de seguridad.',
    clientName: 'Lucía Torres',
    status: 'COMPLETED',
    workDate: '2026-11-14',
    hasFinancialSummary: true,
  },
  {
    serviceRequestId: 2045,
    title: 'Cambio de válvula de agua',
    description: 'Reemplazo de válvula y ajuste de presión.',
    clientName: 'Ana López',
    status: 'COMPLETED',
    workDate: '2026-11-10',
    hasFinancialSummary: true,
  },
  {
    serviceRequestId: 2038,
    title: 'Destapación de pileta',
    description: 'Limpieza de sifón y desobstrucción del desagüe.',
    clientName: 'Diego Pérez',
    status: 'COMPLETED',
    workDate: '2026-11-08',
    hasFinancialSummary: true,
  },
  {
    serviceRequestId: 2029,
    title: 'Reparación de termotanque',
    description: 'Cambio de resistencia y prueba de funcionamiento.',
    clientName: 'Sofía Méndez',
    status: 'COMPLETED',
    workDate: '2026-11-03',
    hasFinancialSummary: true,
  },
  {
    serviceRequestId: 2016,
    title: 'Colocación de cerámicos en baño',
    description: 'Reemplazo e implantado de cerámicos.',
    clientName: 'Hernán Suárez',
    status: 'CLOSED',
    workDate: '2026-11-06',
    hasFinancialSummary: true,
  },
  {
    serviceRequestId: 2009,
    title: 'Pintura de fachada',
    description: 'Pintura completa de fachada y revoque.',
    clientName: 'Rocío Álvarez',
    status: 'CLOSED',
    workDate: '2026-11-15',
    hasFinancialSummary: true,
  },
];

export const MOCK_FINANCIAL_SUMMARIES: Record<number, WorkFinancialSummaryDTO> = {
  2072: {
    serviceRequestId: 2072,
    status: 'COMPLETED',
    visitCharge: 8000,
    settlement: {
      netAmount: 42000,
      status: 'TRANSFERRED',
      transferredAt: '2026-11-13T14:30:00Z',
    },
    directChargeAmount: null,
    totalCharged: 50000,
    paymentStatus: 'CREDITED',
  },
  2080: {
    serviceRequestId: 2080,
    status: 'COMPLETED',
    visitCharge: null,
    settlement: null,
    directChargeAmount: null,
    totalCharged: 0,
    paymentStatus: 'PENDING_RELEASE',
  },
  2045: {
    serviceRequestId: 2045,
    status: 'COMPLETED',
    visitCharge: 8000,
    settlement: {
      netAmount: 52000,
      status: 'TRANSFERRED',
      transferredAt: '2026-11-10T14:30:00Z',
    },
    directChargeAmount: null,
    totalCharged: 60000,
    paymentStatus: 'CREDITED',
  },
  2038: {
    serviceRequestId: 2038,
    status: 'COMPLETED',
    visitCharge: null,
    settlement: {
      netAmount: 35000,
      status: 'TRANSFERRED',
      transferredAt: '2026-11-08T16:00:00Z',
    },
    directChargeAmount: null,
    totalCharged: 35000,
    paymentStatus: 'CREDITED',
  },
  2029: {
    serviceRequestId: 2029,
    status: 'COMPLETED',
    visitCharge: 10000,
    settlement: {
      netAmount: 75000,
      status: 'TRANSFERRED',
      transferredAt: '2026-11-03T18:00:00Z',
    },
    directChargeAmount: null,
    totalCharged: 85000,
    paymentStatus: 'CREDITED',
  },
  2016: {
    serviceRequestId: 2016,
    status: 'CLOSED',
    visitCharge: 5000,
    settlement: {
      netAmount: 40000,
      status: 'TRANSFERRED',
      transferredAt: '2026-11-07T12:00:00Z',
    },
    directChargeAmount: null,
    totalCharged: 45000,
    paymentStatus: 'CREDITED',
  },
  2009: {
    serviceRequestId: 2009,
    status: 'CLOSED',
    visitCharge: null,
    settlement: {
      netAmount: 35000,
      status: 'TRANSFERRED',
      transferredAt: '2026-11-15T09:00:00Z',
    },
    directChargeAmount: null,
    totalCharged: 35000,
    paymentStatus: 'CREDITED',
  },
};

export class WorkHistoryMockService implements IWorkHistoryService {
  private items: ProfessionalWorkHistoryItemDTO[] = [...MOCK_WORK_HISTORY_ITEMS];
  private summaries: Record<number, WorkFinancialSummaryDTO> = { ...MOCK_FINANCIAL_SUMMARIES };

  async getWorkHistory(params?: WorkHistoryQueryParams): Promise<PagedProfessionalWorkHistoryDTO> {
    const page = params?.page ?? 0;
    const size = params?.size ?? 20;

    let filtered = [...this.items];

    if (params?.status) {
      filtered = filtered.filter((item) => item.status === params.status);
    }

    if (params?.from) {
      filtered = filtered.filter((item) => item.workDate >= params.from!);
    }

    if (params?.to) {
      filtered = filtered.filter((item) => item.workDate <= params.to!);
    }

    const totalElements = filtered.length;
    const totalPages = Math.ceil(totalElements / size) || 1;
    const start = page * size;
    const content = filtered.slice(start, start + size);

    return {
      content,
      page,
      size,
      totalElements,
      totalPages,
    };
  }

  async getFinancialSummary(serviceRequestId: number): Promise<WorkFinancialSummaryDTO> {
    const summary = this.summaries[serviceRequestId];
    if (!summary) {
      throw new WorkHistoryApiError(
        'No se encontró el detalle financiero de la solicitud.',
        'RESOURCE_NOT_FOUND',
        404,
      );
    }
    return summary;
  }

  /** Helper para tests: restablece los mocks */
  reset() {
    this.items = [...MOCK_WORK_HISTORY_ITEMS];
    this.summaries = { ...MOCK_FINANCIAL_SUMMARIES };
  }
}

export const workHistoryMockService = new WorkHistoryMockService();

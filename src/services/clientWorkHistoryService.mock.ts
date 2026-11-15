import type { IClientWorkHistoryService } from './clientWorkHistoryService';
import {
  type PagedClientWorkHistoryDTO,
  type ClientWorkHistoryItemDTO,
  type ClientWorkHistoryQueryParams,
} from '../types/clientWorkHistory';

export const MOCK_CLIENT_WORK_HISTORY_ITEMS: readonly ClientWorkHistoryItemDTO[] = [
  {
    serviceRequestId: 2075,
    title: 'Instalación de estantería',
    description: 'Armado y fijación de estantería en living.',
    professionalName: 'Carolina Díaz',
    status: 'COMPLETED',
    workDate: '2026-11-12',
    paymentId: 890,
  },
  {
    serviceRequestId: 2072,
    title: 'Fuga de agua en cocina',
    description: 'Reparación de caño y revisión de canillas.',
    professionalName: 'Carlos Gómez',
    status: 'COMPLETED',
    workDate: '2026-11-08',
    paymentId: 881,
  },
  {
    serviceRequestId: 2064,
    title: 'Pintura de living',
    description: 'Pintura completa de living y pasillo.',
    professionalName: 'Marcos Ruiz',
    status: 'COMPLETED',
    workDate: '2026-11-05',
    paymentId: 875,
  },
  {
    serviceRequestId: 2058,
    title: 'Reparación de persiana',
    description: 'Cambio de correa y ajuste del tambor.',
    professionalName: 'Jorge Medina',
    status: 'COMPLETED',
    workDate: '2026-11-03',
    paymentId: 868,
  },
  {
    serviceRequestId: 2048,
    title: 'Limpieza profunda de depto',
    description: 'Limpieza integral post mudanza.',
    professionalName: 'Verónica Salas',
    status: 'COMPLETED',
    workDate: '2026-11-01',
    paymentId: null,
  },
  {
    serviceRequestId: 2055,
    title: 'Cambio de cerradura',
    description: 'Instalación de cerradura nueva con llaves de repuesto.',
    professionalName: 'Laura Ferreyra',
    status: 'COMPLETED',
    workDate: '2026-10-28',
    paymentId: 860,
  },
  {
    serviceRequestId: 2067,
    title: 'Reparación de puerta de placard',
    description: 'Cambio de riel y puertas de placard.',
    professionalName: 'Facundo Ríos',
    status: 'CLOSED',
    workDate: '2026-10-20',
    paymentId: 899,
  },
  {
    serviceRequestId: 2012,
    title: 'Clase de apoyo de matemática',
    description: 'Apoyo semanal para examen final.',
    professionalName: 'Pablo Aguirre',
    status: 'COMPLETED',
    workDate: '2026-09-15',
    paymentId: 810,
  },
];

export class ClientWorkHistoryMockService implements IClientWorkHistoryService {
  private items: ClientWorkHistoryItemDTO[] = [...MOCK_CLIENT_WORK_HISTORY_ITEMS];

  async getWorkHistory(params?: ClientWorkHistoryQueryParams): Promise<PagedClientWorkHistoryDTO> {
    const page = params?.page ?? 0;
    const size = params?.size ?? 20;

    let filtered = [...this.items];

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

  /** Helper para tests: restablece los mocks */
  reset() {
    this.items = [...MOCK_CLIENT_WORK_HISTORY_ITEMS];
  }
}

export const clientWorkHistoryMockService = new ClientWorkHistoryMockService();

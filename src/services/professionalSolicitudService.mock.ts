import type {
  IProfessionalSolicitudService,
  ProfessionalRequestFilters,
} from './professionalSolicitudService';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalServiceRequestPage,
  ProfessionalServiceRequestPhoto,
  ProfessionalServiceRequestSummary,
  ServiceCompletionResponse,
} from '../types/professionalSolicitud';
import {
  PROFESSIONAL_SOLICITUD_ERROR_MESSAGES,
  ProfessionalSolicitudApiError,
} from '../types/professionalSolicitud';
import {
  clearProfessionalSolicitudMockScenario,
  getProfessionalSolicitudMockScenario,
  setProfessionalSolicitudMockScenario,
} from '../utils/professionalSolicitudMockScenario';

export interface IProfessionalSolicitudMockService
  extends IProfessionalSolicitudService {
  /** Restaura los datos sembrados y limpia el escenario de sessionStorage. */
  reset(): void;
}

const MOCK_MAX_SIZE = 50;
export const MOCK_CONFIRMATION_CODE = '123456';
const EXPIRED_SESSION_MESSAGE = 'Tu sesión ha expirado. Iniciá sesión nuevamente.';
const DETAIL_NOT_FOUND_MESSAGE =
  'La solicitud no existe o no está disponible para tu perfil.';

const REQUEST_NOT_FOUND_MESSAGE = 'La solicitud no existe o no está disponible para tu perfil.';

function createPhotos(
  id: number,
  photos: readonly ProfessionalServiceRequestPhoto[],
): readonly ProfessionalServiceRequestPhoto[] {
  return photos.map((photo) => ({ ...photo, id: `${id}-${photo.id}` }));
}

function createSeed(): ProfessionalServiceRequestDetail[] {
  return [
    {
      id: 1,
      clientId: 101,
      title: 'Pérdida de agua en la cocina',
      description:
        'Pérdida de agua bajo la pileta de la cocina que moja el mueble. Necesito revisión y reparación.',
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      serviceLocation: 'Caballito',
      distanceKm: 2.4,
      status: 'OPEN',
      createdAt: '2026-10-24T12:00:00Z',
      availability: 'Lunes a viernes, tarde',
      photos: createPhotos(1, [
        {
          id: 'foto-1',
          imageUrl: 'https://cdn.altoque.com/solicitudes/foto-1.jpg',
          displayOrder: 0,
        },
        {
          id: 'foto-2',
          imageUrl: 'https://cdn.altoque.com/solicitudes/foto-2.jpg',
          displayOrder: 1,
        },
        {
          id: 'foto-3',
          imageUrl: 'https://cdn.altoque.com/solicitudes/foto-3.jpg',
          displayOrder: 2,
        },
      ]),
    },
    {
      id: 2,
      clientId: 102,
      title: 'Instalación de tablero eléctrico',
      description:
        'Instalación de un tablero eléctrico nuevo con disyuntor y térmicas para un departamento.',
      tradeCode: 'ELECTRICIDAD',
      tradeName: 'Electricidad',
      serviceLocation: 'Palermo',
      distanceKm: 3,
      status: 'IN_QUOTATION',
      createdAt: '2026-09-14T12:00:00Z',
      availability: 'Sábados por la mañana',
      photos: [],
    },
    {
      id: 3,
      clientId: 103,
      title: 'Revisión de calefón',
      description:
        'El calefón no enciende de forma constante. Requiere diagnóstico y limpieza.',
      tradeCode: 'GAS',
      tradeName: 'Gas',
      serviceLocation: 'Belgrano',
      distanceKm: 7.25,
      status: 'OPEN',
      createdAt: '2026-08-27T12:00:00Z',
      availability: 'Lunes y miércoles, mañana',
      photos: [
        {
          id: '3-foto-rota',
          imageUrl: 'url-invalida',
          displayOrder: 0,
        },
        {
          id: '3-foto-ok',
          imageUrl: 'https://cdn.altoque.com/solicitudes/foto-3-ok.jpg',
          displayOrder: 1,
        },
      ],
    },
    {
      id: 4,
      clientId: 104,
      title: '',
      description: '',
      tradeCode: 'PINTURA',
      tradeName: 'Pintura',
      serviceLocation: 'Almagro',
      distanceKm: 0.5,
      status: 'OPEN',
      createdAt: '2026-07-03T12:00:00Z',
      availability: 'A coordinar',
      photos: [],
    },
    {
      id: 5,
      clientId: 105,
      title: 'Ajuste de puertas',
      description:
        'Dos puertas interiores rozan el piso y no cierran bien. Necesito ajustarlas.',
      tradeCode: 'CARPINTERIA',
      tradeName: null,
      serviceLocation: '',
      distanceKm: 1.2,
      status: 'IN_QUOTATION',
      createdAt: '2026-06-11T12:00:00Z',
      availability: 'Martes por la tarde',
      photos: [],
    },
    {
      id: 6,
      clientId: 106,
      title: 'Cambio de grifería del baño',
      description: 'Cambiar la grifería del lavatorio y revisar una pequeña pérdida.',
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      serviceLocation: 'Villa Crespo',
      distanceKm: 1.4,
      status: 'OPEN',
      createdAt: '2026-05-22T12:00:00Z',
      availability: 'Lunes a viernes, mañana',
      photos: [],
    },
    {
      id: 7,
      clientId: 107,
      title: 'Colocación de luminarias',
      description: 'Instalar tres luminarias LED en el living y el pasillo.',
      tradeCode: 'ELECTRICIDAD',
      tradeName: 'Electricidad',
      serviceLocation: 'Recoleta',
      distanceKm: 4.1,
      status: 'OPEN',
      createdAt: '2026-04-18T12:00:00Z',
      availability: 'Jueves por la tarde',
      photos: [],
    },
    {
      id: 8,
      clientId: 108,
      title: 'Pintura de dormitorio',
      description: 'Pintar un dormitorio de 12 m² con látex blanco.',
      tradeCode: 'PINTURA',
      tradeName: 'Pintura',
      serviceLocation: 'Flores',
      distanceKm: 5.6,
      status: 'IN_QUOTATION',
      createdAt: '2026-03-05T12:00:00Z',
      availability: 'Fin de semana',
      photos: [],
    },
    {
      id: 9,
      clientId: 109,
      title: 'Reparación de termotanque',
      description: 'El termotanque pierde agua por la válvula de seguridad.',
      tradeCode: 'GAS',
      tradeName: 'Gas',
      serviceLocation: 'Boedo',
      distanceKm: 3.8,
      status: 'OPEN',
      createdAt: '2026-02-10T12:00:00Z',
      availability: 'Lunes a viernes, tarde',
      photos: [],
    },
    {
      id: 10,
      clientId: 110,
      title: 'Armado de placard',
      description: 'Armado de un placard de dos puertas con estantes.',
      tradeCode: 'CARPINTERIA',
      tradeName: 'Carpintería',
      serviceLocation: 'Colegiales',
      distanceKm: 6.3,
      status: 'OPEN',
      createdAt: '2026-01-15T12:00:00Z',
      availability: 'Sábado',
      photos: [],
    },
    {
      id: 11,
      clientId: 111,
      title: 'Destapación de cañería',
      description: 'La pileta de la cocina desagota lento desde hace una semana.',
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      serviceLocation: 'Balvanera',
      distanceKm: 2.9,
      status: 'IN_QUOTATION',
      createdAt: '2026-10-01T12:00:00Z',
      availability: 'Urgente, a coordinar',
      photos: [],
    },
    {
      id: 12,
      clientId: 112,
      title: 'Reparación de cortocircuito',
      description: 'Salta la térmica al encender el aire acondicionado.',
      tradeCode: 'ELECTRICIDAD',
      tradeName: 'Electricidad',
      serviceLocation: 'Núñez',
      distanceKm: 8.2,
      status: 'OPEN',
      createdAt: '2026-09-02T12:00:00Z',
      availability: 'Martes y jueves, tarde',
      photos: [],
    },
    {
      id: 13,
      clientId: 113,
      title: 'Pintura de fachada',
      description: 'Pintar la fachada de una casa de dos plantas.',
      tradeCode: 'PINTURA',
      tradeName: 'Pintura',
      serviceLocation: 'Caballito',
      distanceKm: 2.2,
      status: 'OPEN',
      createdAt: '2026-08-08T12:00:00Z',
      availability: 'Lunes a sábado, mañana',
      photos: [],
    },
    {
      id: 14,
      clientId: 114,
      title: 'Instalación de cocina',
      description: 'Conectar una cocina nueva a la red de gas.',
      tradeCode: 'GAS',
      tradeName: 'Gas',
      serviceLocation: 'Chacarita',
      distanceKm: 5.1,
      status: 'IN_QUOTATION',
      createdAt: '2026-07-19T12:00:00Z',
      availability: 'Viernes por la mañana',
      photos: [],
    },
    {
      id: 15,
      clientId: 115,
      title: 'Reparación de mueble bajo mesada',
      description: 'La puerta del mueble bajo mesada está descolgada.',
      tradeCode: 'CARPINTERIA',
      tradeName: 'Carpintería',
      serviceLocation: 'Villa Urquiza',
      distanceKm: 9.4,
      status: 'OPEN',
      createdAt: '2026-06-28T12:00:00Z',
      availability: 'Miércoles por la tarde',
      photos: [],
    },
    {
      id: 16,
      clientId: 116,
      title: 'Cambio de canilla',
      description: 'Cambiar la canilla del patio y revisar la conexión.',
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      serviceLocation: 'Parque Patricios',
      distanceKm: 4.7,
      status: 'OPEN',
      createdAt: '2026-05-09T12:00:00Z',
      availability: 'Lunes a viernes, tarde',
      photos: [],
    },
    {
      id: 17,
      clientId: 117,
      title: 'Instalación de ventilador de techo',
      description: 'Instalar un ventilador de techo con control remoto.',
      tradeCode: 'ELECTRICIDAD',
      tradeName: 'Electricidad',
      serviceLocation: 'Belgrano',
      distanceKm: 7.8,
      status: 'IN_QUOTATION',
      createdAt: '2026-04-24T12:00:00Z',
      availability: 'Sábado por la tarde',
      photos: [],
    },
    {
      id: 18,
      clientId: 118,
      title: 'Pintura de living',
      description: 'Pintar el living y el comedor con dos manos de látex.',
      tradeCode: 'PINTURA',
      tradeName: 'Pintura',
      serviceLocation: 'Palermo',
      distanceKm: 3.3,
      status: 'OPEN',
      createdAt: '2026-03-17T12:00:00Z',
      availability: 'A coordinar',
      photos: [],
    },
    {
      id: 19,
      clientId: 119,
      title: 'Revisión de estufa',
      description: 'La estufa a gas tiene la llama naranja y necesita service.',
      tradeCode: 'GAS',
      tradeName: 'Gas',
      serviceLocation: 'Flores',
      distanceKm: 6.9,
      status: 'OPEN',
      createdAt: '2026-02-25T12:00:00Z',
      availability: 'Martes por la mañana',
      photos: [],
    },
    {
      id: 20,
      clientId: 120,
      title: 'Colocación de estantes',
      description: 'Colocar tres estantes flotantes en una pared de yeso.',
      tradeCode: 'CARPINTERIA',
      tradeName: 'Carpintería',
      serviceLocation: 'Almagro',
      distanceKm: 1.8,
      status: 'IN_QUOTATION',
      createdAt: '2026-01-30T12:00:00Z',
      availability: 'Jueves por la tarde',
      photos: [],
    },
    {
      id: 21,
      clientId: 121,
      title: 'Reparación de pérdida en baño',
      description: 'Pérdida de agua en la conexión del inodoro.',
      tradeCode: 'PLOMERIA',
      tradeName: 'Plomería',
      serviceLocation: 'San Telmo',
      distanceKm: 5.4,
      status: 'OPEN',
      createdAt: '2026-10-12T12:00:00Z',
      availability: 'Lunes a viernes, mañana',
      photos: [],
    },
    {
      id: 22,
      clientId: 122,
      title: 'Instalación de disyuntor',
      description: 'Agregar un disyuntor diferencial al tablero principal.',
      tradeCode: 'ELECTRICIDAD',
      tradeName: 'Electricidad',
      serviceLocation: 'Villa del Parque',
      distanceKm: 10.2,
      status: 'OPEN',
      createdAt: '2026-09-21T12:00:00Z',
      availability: 'Miércoles por la mañana',
      photos: [],
    },
    {
      id: 23,
      clientId: 123,
      title: 'Pintura de cocina',
      description: 'Pintar la cocina y el lavadero con pintura lavable.',
      tradeCode: 'PINTURA',
      tradeName: 'Pintura',
      serviceLocation: 'Liniers',
      distanceKm: 11.6,
      status: 'IN_QUOTATION',
      createdAt: '2026-08-14T12:00:00Z',
      availability: 'Sábados',
      photos: [],
    },
    {
      id: 24,
      clientId: 124,
      title: 'Conexión de calefactor',
      description: 'Conectar un calefactor de tiro balanceado en el living.',
      tradeCode: 'GAS',
      tradeName: 'Gas',
      serviceLocation: 'Nuñez',
      distanceKm: 8.7,
      status: 'OPEN',
      createdAt: '2026-07-27T12:00:00Z',
      availability: 'Viernes por la tarde',
      photos: [],
    },
    {
      id: 25,
      clientId: 125,
      title: 'Reparación de placard',
      description: 'Cambiar los rieles de dos puertas corredizas.',
      tradeCode: 'CARPINTERIA',
      tradeName: 'Carpintería',
      serviceLocation: 'Barracas',
      distanceKm: 4.3,
      status: 'IN_QUOTATION',
      createdAt: '2026-06-06T12:00:00Z',
      availability: 'Lunes por la mañana',
      photos: [],
    },
  ];
}

let requests: ProfessionalServiceRequestDetail[] = createSeed();

function clonePhoto(
  photo: ProfessionalServiceRequestPhoto,
): ProfessionalServiceRequestPhoto {
  return { ...photo };
}

function cloneDetail(
  request: ProfessionalServiceRequestDetail,
): ProfessionalServiceRequestDetail {
  return {
    ...request,
    photos: request.photos.map(clonePhoto),
  };
}

function toSummary(
  request: ProfessionalServiceRequestDetail,
): ProfessionalServiceRequestSummary {
  return {
    id: request.id,
    title: request.title,
    description: request.description,
    tradeCode: request.tradeCode,
    tradeName: request.tradeName,
    serviceLocation: request.serviceLocation,
    distanceKm: request.distanceKm,
    status: request.status,
    createdAt: request.createdAt,
  };
}

function createValidationError(message: string): ProfessionalSolicitudApiError {
  return new ProfessionalSolicitudApiError(
    message,
    'VALIDATION_ERROR',
    400,
  );
}

function validatePagination(page: number, size: number): void {
  if (!Number.isInteger(page) || page < 0) {
    throw createValidationError("El parámetro 'page' no puede ser negativo.");
  }

  if (!Number.isInteger(size) || size < 1 || size > MOCK_MAX_SIZE) {
    throw createValidationError(
      "El parámetro 'size' debe estar entre 1 y 50.",
    );
  }
}

function validateRequestId(id: number): void {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createValidationError(
      "El parámetro 'id' debe ser un entero positivo.",
    );
  }
}

function throwExpiredSession(): never {
  // Reset diferido: React.StrictMode ejecuta los efectos dos veces y ambas
  // llamadas del mismo instante deben ver el escenario activo.
  setTimeout(() => {
    setProfessionalSolicitudMockScenario('multi-page');
  }, 0);

  throw new ProfessionalSolicitudApiError(
    EXPIRED_SESSION_MESSAGE,
    'UNAUTHORIZED',
    401,
  );
}

function throwNetworkError(): never {
  throw new ProfessionalSolicitudApiError(
    PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.NETWORK_ERROR,
    'NETWORK_ERROR',
    undefined,
    true,
  );
}

function throwForbidden(): never {
  throw new ProfessionalSolicitudApiError(
    'La cuenta profesional no está habilitada para recibir solicitudes.',
    'FORBIDDEN',
    403,
  );
}

function throwCoverageNotConfigured(): never {
  throw new ProfessionalSolicitudApiError(
    'Todavía no configuraste tu zona y radio de cobertura. Completalos en tu perfil para ver las solicitudes cerca tuyo.',
    'COVERAGE_NOT_CONFIGURED',
    409,
  );
}

function throwDetailNotFound(): never {
  throw new ProfessionalSolicitudApiError(
    DETAIL_NOT_FOUND_MESSAGE,
    'NOT_FOUND',
    404,
  );
}

function createEmptyPage(size: number): ProfessionalServiceRequestPage {
  return {
    content: [],
    page: 0,
    size,
    totalElements: 0,
    totalPages: 0,
    hasNext: false,
  };
}

function createOutOfRangePage(size: number): ProfessionalServiceRequestPage {
  return {
    content: [],
    page: 1,
    size,
    totalElements: 25,
    totalPages: 2,
    hasNext: false,
  };
}

function createPage(
  requestList: readonly ProfessionalServiceRequestDetail[],
  page: number,
  size: number,
): ProfessionalServiceRequestPage {
  const totalElements = requestList.length;
  const totalPages = Math.ceil(totalElements / size);
  const start = page * size;
  const content =
    page >= totalPages
      ? []
      : requestList.slice(start, start + size).map(toSummary);

  return {
    content,
    page,
    size,
    totalElements,
    totalPages,
    hasNext: page + 1 < totalPages,
  };
}

function findRequest(id: number): ProfessionalServiceRequestDetail {
  const request = requests.find((candidate) => candidate.id === id);
  if (!request) {
    throw new ProfessionalSolicitudApiError(
      REQUEST_NOT_FOUND_MESSAGE,
      'NOT_FOUND',
      404,
    );
  }
  return request;
}

export const professionalSolicitudMockService: IProfessionalSolicitudMockService =
  {
    async list(
      page: number,
      size: number,
      filters?: ProfessionalRequestFilters,
    ): Promise<ProfessionalServiceRequestPage> {
      validatePagination(page, size);
      const source =
        filters?.urgentOnly === true
          ? requests.filter((request) => request.isUrgent === true)
          : requests;

      const scenario = getProfessionalSolicitudMockScenario();

      switch (scenario) {
        case 'empty':
          return createEmptyPage(size);
        case 'network-error':
          return throwNetworkError();
        case 'forbidden':
          return throwForbidden();
        case 'coverage':
          return throwCoverageNotConfigured();
        case 'expired-session':
          return throwExpiredSession();
        case 'out-of-range':
          return page >= 1
            ? createOutOfRangePage(size)
            : createPage(source, page, size);
        case 'multi-page':
        case 'detail-not-found':
        default:
          return createPage(source, page, size);
      }
    },

    async listDirectOffers(
      _page: number,
      size: number,
    ): Promise<ProfessionalServiceRequestPage> {
      return createEmptyPage(size);
    },

    async getById(id: number): Promise<ProfessionalServiceRequestDetail> {
      validateRequestId(id);

      const scenario = getProfessionalSolicitudMockScenario();

      switch (scenario) {
        case 'network-error':
          return throwNetworkError();
        case 'forbidden':
          return throwForbidden();
        case 'coverage':
          return throwCoverageNotConfigured();
        case 'expired-session':
          return throwExpiredSession();
        case 'detail-not-found':
          return throwDetailNotFound();
        case 'empty':
        case 'out-of-range':
        case 'multi-page':
        default:
          return cloneDetail(findRequest(id));
      }
    },

    async complete(
      id: number,
      confirmationCode: string,
    ): Promise<ServiceCompletionResponse> {
      validateRequestId(id);

      const normalizedCode = confirmationCode.trim();
      if (!/^\d{6}$/.test(normalizedCode)) {
        throw createValidationError(
          'El código de confirmación debe tener exactamente 6 dígitos.',
        );
      }

      if (normalizedCode !== MOCK_CONFIRMATION_CODE) {
        throw new ProfessionalSolicitudApiError(
          PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.INVALID_CONFIRMATION_CODE,
          'INVALID_CONFIRMATION_CODE',
          400,
        );
      }

      return { serviceRequestId: id, status: 'COMPLETED' };
    },

    reset(): void {
      requests = createSeed();
      clearProfessionalSolicitudMockScenario();
    },
  };

import type { IProfessionalSolicitudService } from './professionalSolicitudService';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalServiceRequestPage,
} from '../types/professionalSolicitud';
import { PROFESSIONAL_SOLICITUD_ERROR_MESSAGES, ProfessionalSolicitudApiError } from '../types/professionalSolicitud';

export interface IProfessionalSolicitudMockService
  extends IProfessionalSolicitudService {
  /** Restaura los datos sembrados y limpia el escenario de sessionStorage. */
  reset(): void;
}

/**
 * Esqueleto mínimo del mock. T004 reemplaza esta implementación por el mock
 * completo con datos y escenarios; existe solo para que el selector compile.
 */
export const professionalSolicitudMockService: IProfessionalSolicitudMockService =
  {
    async list(): Promise<ProfessionalServiceRequestPage> {
      throw new ProfessionalSolicitudApiError(
        PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
        'UNKNOWN',
      );
    },

    async getById(): Promise<ProfessionalServiceRequestDetail> {
      throw new ProfessionalSolicitudApiError(
        PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
        'UNKNOWN',
      );
    },

    reset(): void {
      // T004 implementa el reset del seed y del escenario.
    },
  };
